// Passerelle HTTP de TaskD : une seule adresse pour le frontend (8080),
// deux services derrière (auth-service 3001, offer-service 3002).
//
// Pourquoi : le frontend appelle /api/v1/... sur son propre domaine et
// next.config.ts redirige vers cette passerelle. Sans elle, une route comme
// GET /me/offers irait sur auth-service, qui ne la possède pas (voir étape 23).
//
// La passerelle ne contient AUCUNE règle métier : elle choisit un service
// avec resolveService(), transmet la requête telle quelle (cookie compris)
// et renvoie la réponse du service sans la modifier.

import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { resolveService } from './routes.js';
import { forwardRequestHeaders } from './proxy-headers.js';

const GATEWAY_PORT = Number(process.env.GATEWAY_PORT ?? 8080);
const AUTH_SERVICE_URL = (
  process.env.AUTH_SERVICE_URL ?? 'http://localhost:3001/api/v1'
).replace(/\/$/, '');
const OFFER_SERVICE_URL = (
  process.env.OFFER_SERVICE_URL ?? 'http://localhost:3002/api/v1'
).replace(/\/$/, '');
const API_PREFIX = '/api/v1';

// En-têtes de réponse conservés : le cookie de session (plusieurs possibles)
// et les en-têtes utiles au navigateur. Tout le reste est recalculé par Node.
const RESPONSE_HEADERS = [
  'content-type',
  'retry-after',
  'content-disposition',
  'cache-control',
  'etag',
  'location',
  'www-authenticate',
] as const;

// En-têtes de requête non transmis : voir proxy-headers.ts (extrait de ce
// fichier pour pouvoir être testé sans ouvrir de port).

/** Réponse d'erreur au format du contrat : jamais de phrase française. */
function sendError(res: ServerResponse, status: number, code: string): void {
  if (res.headersSent) {
    res.end();
    return;
  }
  const body = JSON.stringify({
    error: { code, details: [], correlation_id: randomUUID() },
  });
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
  });
  res.end(body);
}

// forwardRequestHeaders() est dans proxy-headers.ts (testable sans port).

function copyResponseHeaders(
  res: ServerResponse,
  upstream: Response,
): void {
  for (const name of RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value !== null) res.setHeader(name, value);
  }
  // getSetCookie() conserve chaque Set-Cookie distinct (le navigateur en a
  // besoin pour poser taskd_session) : les fusionner casserait le cookie.
  const setCookies =
    typeof upstream.headers.getSetCookie === 'function'
      ? upstream.headers.getSetCookie()
      : [];
  if (setCookies.length > 0) res.setHeader('set-cookie', setCookies);
}

async function handle(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://gateway.local');

  // Santé de la passerelle elle-même (à ne pas confondre avec /api/v1/health,
  // qui appartient à offer-service).
  if (req.method === 'GET' && url.pathname === '/health') {
    const body = JSON.stringify({ status: 'ok', service: 'gateway' });
    res.writeHead(200, {
      'content-type': 'application/json; charset=utf-8',
      'content-length': Buffer.byteLength(body),
    });
    res.end(body);
    return;
  }

  if (!url.pathname.startsWith(`${API_PREFIX}/`)) {
    sendError(res, 404, 'NOT_FOUND');
    return;
  }

  const service = resolveService(url.pathname.slice(API_PREFIX.length));
  if (service === null) {
    sendError(res, 404, 'NOT_FOUND');
    return;
  }

  const base = service === 'auth' ? AUTH_SERVICE_URL : OFFER_SERVICE_URL;
  const target =
    base + url.pathname.slice(API_PREFIX.length) + url.search;

  const method = req.method ?? 'GET';
  const init: RequestInit & { duplex?: 'half' } = {
    method,
    headers: forwardRequestHeaders(req),
    redirect: 'manual',
  };
  // GET et HEAD n'ont pas de corps ; pour les autres, on STREAM le corps
  // (un fichier joint peut faire 50 Mo, on ne le met pas en mémoire).
  if (method !== 'GET' && method !== 'HEAD') {
    init.body = Readable.toWeb(req) as RequestInit['body'];
    init.duplex = 'half';
  }

  const upstream = await fetch(target, init);
  copyResponseHeaders(res, upstream);
  res.writeHead(upstream.status);

  if (upstream.body === null || req.method === 'HEAD') {
    res.end();
    return;
  }
  // Readable.fromWeb transforme le flux de la réponse en flux Node :
  // le corps voyage sans être entièrement lu en mémoire. Le cast est
  // nécessaire : fetch expose un ReadableStream « navigateur », différent
  // du type ReadableStream de Node (même API, types incompatibles).
  await pipeline(
    Readable.fromWeb(
      upstream.body as unknown as import('node:stream/web').ReadableStream,
    ),
    res,
  );
}

createServer((req, res) => {
  void handle(req, res).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    // La cause (error.cause) donne la vraie raison réseau de l'échec
    // (ECONNREFUSED, timeout...) : sans elle, « fetch failed » ne dit rien.
    const cause =
      error instanceof Error && error.cause instanceof Error
        ? ` | cause: ${error.cause.message}`
        : '';
    console.error(`[gateway] échec : ${message}${cause}`);
    // Le service cible est injoignable : la passerelle répond elle-même,
    // toujours avec un code d'erreur stable.
    sendError(res, 502, 'UPSTREAM_UNAVAILABLE');
  });
}).listen(GATEWAY_PORT, () => {
  console.log(
    `gateway écoute sur le port ${GATEWAY_PORT} ` +
      `(auth=${AUTH_SERVICE_URL}, offer=${OFFER_SERVICE_URL})`,
  );
});
