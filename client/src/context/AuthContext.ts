import { createContext } from 'react';
import type { LoginInput, User } from '../types/auth';

/** loading = checking for an existing session on first load. */
export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  /** Throws an ApiRequestError if the credentials are wrong. */
  login(input: LoginInput): Promise<void>;
  /** Always signs out locally, even if the server cannot be reached. */
  logout(): Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
