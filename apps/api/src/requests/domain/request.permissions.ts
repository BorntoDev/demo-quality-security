/**
 * Who may do what with a request. Used by RequestsService on every call —
 * the UI hiding a button is never enough on its own.
 */
import { Role } from '../../generated/prisma/enums.js';
import { RequestStatus } from './request.rules.js';

export interface Actor {
  id: number;
  role: Role;
}

export interface RequestOwnership {
  createdById: number;
  status: RequestStatus;
}

/** Only regular users submit requests; admins review them. */
export function canCreateRequest(actor: Actor): boolean {
  return actor.role === Role.USER;
}

/** Admins see every request; users only see their own. */
export function canViewRequest(actor: Actor, request: RequestOwnership): boolean {
  return actor.role === Role.ADMIN || request.createdById === actor.id;
}

/** Approve / Reject is allowed for admins, and only while the request is pending. */
export function canReviewRequest(actor: Actor, request: RequestOwnership): boolean {
  return actor.role === Role.ADMIN && request.status === RequestStatus.PENDING;
}

/** Filter applied to list/count queries so users never receive other users' data. */
export function requestScopeFor(actor: Actor): { createdById?: number } {
  return actor.role === Role.ADMIN ? {} : { createdById: actor.id };
}
