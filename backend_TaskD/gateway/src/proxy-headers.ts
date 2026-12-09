// En-têtes de requête transmis (ou non) au service cible.
// Extrait de server.ts : un fichier qui démarre un serveur ne peut pas être
// importé dans un test sans ouvrir un port, on teste donc ce module seul.

import type { IncomingMessage } from 'node:http';

// En-têtes de requête non transmis : ils décrivent la connexion avec la
// passerelle, pas avec le service cible. Node régénère le reste.
// `expect` (100-continue) est négocié entre le client ET la passerelle :
// fetch refuse carrément cet en-tête, on ne le transmet donc jamais
// (sinon tout POST envoyé par PowerShell/curl échoue en 502).
export const DROPPED_REQUEST_HEADERS = new Set([
  'host',
  'connection',
  'keep-alive',
  'transfer-encoding',
  'upgrade',
  'proxy-authorization',
  'proxy-authenticate',
  'te',
  'trailer',
  'expect',
]);

/** Construit les en-têtes de la requête vers le service cible. */
export function forwardRequestHeaders(req: IncomingMessage): Headers {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined || DROPPED_REQUEST_HEADERS.has(name)) continue;
    // Plusieurs cookies arrivent fusionnés dans un seul tableau.
    headers.set(name, Array.isArray(value) ? value.join(', ') : value);
  }
  return headers;
}
