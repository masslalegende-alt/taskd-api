// Règle métier : 5 échecs sur une fenêtre glissante de 15 minutes bloquent l'identifiant.
export const LOGIN_FAILURE_LIMIT = 5;
export const LOGIN_LOCK_WINDOW_MS = 15 * 60 * 1000;
export const PASSWORD_RESET_TOKEN_MS = 60 * 60 * 1000;
export const EMAIL_VERIFICATION_TOKEN_MS = 24 * 60 * 60 * 1000;
export const MAX_JOB_PROFILES = 5;
export const MAX_CV_BIOGRAPHY = 2000;
export const SKILL_SEARCH_LIMIT = 50;
export const INTERNAL_REQUEST_TIMEOUT_MS = 3000;
