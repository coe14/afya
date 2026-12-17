import type { RequestHandler, Response } from 'express';
import { isProduction } from '../../config/env';
import type { LoginInput, RegisterInput } from './auth.schema';
import { loginUser, registerUser, renewSession, revokeSession, type LoginResult } from './auth.service';

const cookie = 'afya_refresh';
const options = { httpOnly: true, secure: isProduction, sameSite: 'lax', path: '/api/v1/auth' } as const;

function sendSession(res: Response, { user, accessToken, refreshToken, expiresAt }: LoginResult) {
  res.cookie(cookie, refreshToken, { ...options, expires: expiresAt });
  res.set('Cache-Control', 'no-store').json({ data: { user, accessToken } });
}

export const refresh: RequestHandler = async (req, res) => {
  const token = req.cookies?.[cookie];
  const session = typeof token === 'string' ? await renewSession(token) : null;
  if (session) return sendSession(res, session);
  res.set('Cache-Control', 'no-store').json({ data: null });
};

export const logout: RequestHandler = async (req, res) => {
  const token = req.cookies?.[cookie];
  res.clearCookie(cookie, options);
  if (typeof token === 'string') await revokeSession(token);
  res.json({ data: { message: 'Signed out' } });
};

// POST /api/v1/auth/register
export const register: RequestHandler = async (req, res) => {
  // validateBody(registerSchema) already checked and cleaned this data.
  const input: RegisterInput = req.body;

  const user = await registerUser(input);

  res.status(201).json({ data: { user } });
};

// POST /api/v1/auth/login
export const login: RequestHandler = async (req, res) => {
  // validateBody(loginSchema) already checked and cleaned this data.
  const input: LoginInput = req.body;

  sendSession(res, await loginUser(input));
};
