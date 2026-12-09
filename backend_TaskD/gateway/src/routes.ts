// Table de routage de la passerelle.
//
// Pourquoi un fichier dédié : le frontend n'appelle QU'UNE seule adresse
// (http://localhost:8080), alors que nos routes vivent dans deux services.
// Ce fichier dit, pour chaque chemin du contrat, le service qui l'implémente.
// Il est dérivé de docs/taskd-api-contract.openapi.yaml et de la section
// « Suivi des routes du contrat » de docs/ETAT_AVANCEMENT.md : rien n'est inventé.
//
// Cas particulier à retenir : « /me » appartient à auth-service, mais
// « /me/offers » et « /me/quiz-attempts » appartiennent à offer-service.
// C'est pourquoi les motifs spécifiques sont testés AVANT les motifs généraux.

export type ServiceName = 'auth' | 'offer';

// Chemins offerts par offer-service (offer-service/src/routes/*.ts).
const OFFER_PATTERNS: RegExp[] = [
  /^\/me\/(offers|quiz-attempts)(\/|$)/,
  /^\/offers(\/|$)/,
  /^\/tasks(\/|$)/,
  /^\/attachments(\/|$)/,
  /^\/open-tasks(\/|$)/,
  /^\/applications(\/|$)/,
  /^\/quiz-attempts(\/|$)/,
  /^\/health$/, // offer-service expose /health, auth-service non
];

// Chemins offerts par auth-service (auth-service/src/auth/*.controller.ts).
const AUTH_PATTERNS: RegExp[] = [
  /^\/auth(\/|$)/,
  /^\/me$/,
  /^\/me\/job-profiles(\/|$)/,
  /^\/me\/cv(\/|$)/,
  /^\/collaborators(\/|$)/,
  /^\/skills(\/|$)/,
];

/**
 * Retourne le service propriétaire d'un chemin déjà dépouillé du préfixe
 * « /api/v1 » (ex. "/me/offers"), ou null si aucun service ne le connaît.
 * null fait renvoyer 404 par la passerelle, au format d'erreur du contrat.
 */
export function resolveService(pathname: string): ServiceName | null {
  if (OFFER_PATTERNS.some((pattern) => pattern.test(pathname))) {
    return 'offer';
  }
  if (AUTH_PATTERNS.some((pattern) => pattern.test(pathname))) {
    return 'auth';
  }
  return null;
}
