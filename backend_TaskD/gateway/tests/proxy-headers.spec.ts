import { describe, expect, it } from 'vitest';
import type { IncomingMessage } from 'node:http';
import { forwardRequestHeaders } from '../src/proxy-headers.js';

// Faux objet requête : seul le tableau des en-têtes compte pour ce test,
// on n'a pas besoin d'une vraie requête HTTP.
function fakeReq(
  headers: Record<string, string | string[] | undefined>,
): IncomingMessage {
  return { headers } as IncomingMessage;
}

describe('forwardRequestHeaders', () => {
  // Régression du bug du 2026-12-02 : PowerShell envoie
  // `Expect: 100-continue`, fetch refuse cet en-tête → 502 sur tout POST.
  it('retire expect, sinon fetch refuse la requête', () => {
    const headers = forwardRequestHeaders(
      fakeReq({
        expect: '100-continue',
        'content-type': 'application/json',
      }),
    );
    expect(headers.get('expect')).toBeNull();
    expect(headers.get('content-type')).toBe('application/json');
  });

  it('retire les en-têtes qui décrivent la connexion avec la passerelle', () => {
    const headers = forwardRequestHeaders(
      fakeReq({
        host: 'localhost:8080',
        connection: 'keep-alive',
        'keep-alive': 'timeout=5',
        'transfer-encoding': 'chunked',
        upgrade: 'h2c',
        te: 'trailers',
        trailer: 'content-length',
      }),
    );
    for (const name of [
      'host',
      'connection',
      'keep-alive',
      'transfer-encoding',
      'upgrade',
      'te',
      'trailer',
    ]) {
      expect(headers.get(name), name).toBeNull();
    }
  });

  it('conserve le cookie et les en-têtes utiles', () => {
    const headers = forwardRequestHeaders(
      fakeReq({
        cookie: 'taskd_session=abc',
        'content-type': 'application/json',
        'user-agent': 'vitest',
      }),
    );
    expect(headers.get('cookie')).toBe('taskd_session=abc');
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.get('user-agent')).toBe('vitest');
  });

  it('fusionne un en-tête arrivé en tableau (plusieurs cookies)', () => {
    const headers = forwardRequestHeaders(
      fakeReq({ cookie: ['a=1', 'b=2'] }),
    );
    expect(headers.get('cookie')).toBe('a=1, b=2');
  });
});
