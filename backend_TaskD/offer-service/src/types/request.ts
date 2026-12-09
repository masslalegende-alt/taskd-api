import type { Request } from 'express';

export type UserRole = 'delegator' | 'collaborator';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  profileCompleted: boolean;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}
