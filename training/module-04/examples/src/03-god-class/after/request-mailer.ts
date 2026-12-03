// E-mail wording and delivery. Changing a subject line never touches the workflow.
import type { Email, User } from '../types';
import { formatRequestCode } from './request-rules';
import type { StoredRequest } from './request-store';

export class RequestMailer {
  private readonly outbox: Email[] = [];

  requestSubmitted(request: StoredRequest, admins: User[]): void {
    for (const admin of admins) {
      this.outbox.push({ to: admin.email, subject: `New request ${formatRequestCode(request.id)}: ${request.title}` });
    }
  }

  requestReviewed(request: StoredRequest, owner: User | undefined): void {
    if (owner) {
      this.outbox.push({ to: owner.email, subject: `${formatRequestCode(request.id)} was ${request.status.toLowerCase()}` });
    }
  }

  sent(): Email[] {
    return [...this.outbox];
  }
}
