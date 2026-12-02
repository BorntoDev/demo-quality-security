import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import type { SessionUser } from '@/features/auth/session';
import { SessionProvider } from '@/features/auth/session-context';
import { userAccount } from './fixtures';

/** Renders a component as if `user` were logged in. */
export function renderWithSession(ui: ReactElement, user: SessionUser = userAccount): RenderResult {
  return render(<SessionProvider user={user}>{ui}</SessionProvider>);
}
