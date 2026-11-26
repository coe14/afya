export type UserRole = 'patient' | 'provider' | 'admin';
export type UserStatus = 'active' | 'suspended' | 'deactivated';

/** The user object returned by the API (secrets are never included). */
export interface User {
  _id: string;
  email: string;
  phone?: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  status: UserStatus;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

/** What /auth/login and /auth/refresh return inside `data`. */
export interface SessionPayload {
  user: User;
  accessToken: string;
}
