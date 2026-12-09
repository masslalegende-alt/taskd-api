import { createHash } from 'node:crypto';

// Une seule fonction de hachage : mot de passe et jeton de session utilisaient
// deux copies de la même opération, ce qui pouvait faire diverger les règles.
export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
