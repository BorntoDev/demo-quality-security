// Composition root: wires the small pieces together behind the same public contract.
import type { RequestWorkflow, User } from '../types';
import { RequestMailer } from './request-mailer';
import { RequestService } from './request-service';
import { InMemoryRequestStore } from './request-store';

export function createRequestWorkflow(users: User[], now: () => Date): RequestWorkflow {
  return new RequestService(users, new InMemoryRequestStore(), new RequestMailer(), now);
}
