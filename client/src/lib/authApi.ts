import type { LoginInput, SessionPayload } from '../types/auth';
import { api } from './apiClient';

/** Calls for the auth endpoints. Public endpoints use { auth: false }. */
export const authApi = {
  login: (input: LoginInput) => api.post<SessionPayload>('/auth/login', input, { auth: false }),
  logout: () => api.post<{ message: string }>('/auth/logout', undefined, { auth: false }),
};
