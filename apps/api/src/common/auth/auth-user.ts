import type { Request } from 'express';
import { Role } from '../../generated/prisma/enums.js';

export { Role };

/** The authenticated caller, as attached to the request by JwtAuthGuard. */
export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: Role;
}

/** Claims stored inside the JWT access token. `sub` is the user id. */
export interface JwtPayload {
  sub: number;
  email: string;
  name: string;
  role: Role;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

const ROLES: readonly string[] = Object.values(Role);

/**
 * Converts verified token claims into an AuthUser.
 * Returns null when the claims do not have the expected shape.
 */
export function toAuthUser(payload: Partial<JwtPayload>): AuthUser | null {
  const { sub, email, name, role } = payload;
  if (
    typeof sub !== 'number' ||
    !Number.isInteger(sub) ||
    typeof email !== 'string' ||
    typeof name !== 'string' ||
    typeof role !== 'string' ||
    !ROLES.includes(role)
  ) {
    return null;
  }
  return { id: sub, email, name, role };
}
