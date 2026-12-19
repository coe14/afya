import { createContext } from 'react';
import type { LoginInput, RegisterInput, User } from '../types/auth';

/** loading = checking for an existing session on first load. */
export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export interface AuthContextValue {
  user: User | null;
  syncUser(user: User): void;
  status: AuthStatus;
  /** Throws an ApiRequestError if the credentials are wrong. */
  login(input: LoginInput): Promise<void>;
  /** Creates a patient or provider account, then signs the user in. */
  register(input: RegisterInput): Promise<void>;
  /** Reports a failed logout so the user can retry. */
  logout(): Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
