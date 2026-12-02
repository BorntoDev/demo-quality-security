import { apiRequest } from '@/lib/http';
import type { SessionUser } from './session';

export interface LoginInput {
  email: string;
  password: string;
}

export const authApi = {
  /** Calls the BFF, which stores the JWT in an httpOnly cookie and returns the user. */
  login(input: LoginInput): Promise<{ user: SessionUser }> {
    return apiRequest('auth/login', { method: 'POST', body: input, redirectOnUnauthorized: false });
  },

  logout(): Promise<void> {
    return apiRequest('auth/logout', { method: 'POST', redirectOnUnauthorized: false });
  },
};

export type AuthApi = typeof authApi;
