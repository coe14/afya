import bcrypt from 'bcryptjs';
import { createHmac, randomBytes } from 'node:crypto';
import { env } from '../../config/env';
import { User, type UserDocument } from '../../models';
import { ApiError } from '../../utils/ApiError';
import { signAccessToken } from '../../utils/tokens';
import type { LoginInput, RegisterInput } from './auth.schema';

/* ────────────────────────────────────────────────────────────
 * Registration
 * ──────────────────────────────────────────────────────────── */

/**
 * Creates a new user account.
 *
 * `input` must already be validated by registerSchema (the controller's job).
 * Returns the saved user; its toJSON() hides the password hash and other secrets.
 */
export async function registerUser(input: RegisterInput): Promise<UserDocument> {
  // Keep the plain password separate from the rest of the profile data.
  const { password, ...profile } = input;

  // 1. Friendly duplicate checks (the unique indexes are the final safety net).
  if (await User.exists({ email: profile.email })) {
    throw ApiError.conflict('An account with this email already exists', { field: 'email' });
  }
  if (profile.phone && (await User.exists({ phone: profile.phone }))) {
    throw ApiError.conflict('An account with this phone number already exists', { field: 'phone' });
  }

  // 2. Build the user in memory, hash the password, then save.
  const user = new User(profile);
  await user.setPassword(password);
  await user.save();

  return user;
}

/* ────────────────────────────────────────────────────────────
 * Login
 * ──────────────────────────────────────────────────────────── */

// A real bcrypt hash of a throwaway password, created once at startup.
// Used to spend the same time on "unknown email" as on "wrong password".
// (12 matches BCRYPT_ROUNDS in user.model.ts.)
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('not-a-real-password', 12);

export interface LoginResult {
  user: UserDocument;
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
}

function digest(token: string) {
  return createHmac('sha256', env.JWT_REFRESH_SECRET).update(token).digest('hex');
}

function newSession() {
  const units: Record<string, number> = { s: 1000, m: 60000, h: 3600000, d: 86400000, w: 604800000 };
  const ttl = /^([1-9]\d*)([smhdw])$/.exec(env.JWT_REFRESH_TTL);
  if (!ttl) throw new Error('JWT_REFRESH_TTL must be a duration such as 7d');
  const expiresAt = new Date(Date.now() + Number(ttl[1]) * units[ttl[2]]);
  const refreshToken = randomBytes(32).toString('base64url');
  return { refreshToken, record: { tokenHash: digest(refreshToken), expiresAt } };
}

function sessionResult(user: UserDocument, session: ReturnType<typeof newSession>): LoginResult {
  return {
    user,
    accessToken: signAccessToken({ id: user.id, role: user.role }),
    refreshToken: session.refreshToken,
    expiresAt: session.record.expiresAt,
  };
}

export async function renewSession(token: string) {
  const session = newSession();
  // Match and replace the same unexpired entry in one database operation.
  const user = await User.findOneAndUpdate({
    status: 'active',
    refreshTokens: { $elemMatch: { tokenHash: digest(token), expiresAt: { $gt: new Date() } } },
  }, { $set: { 'refreshTokens.$': session.record } }, { new: true });
  return user ? sessionResult(user, session) : null;
}

export async function revokeSession(token: string) {
  const tokenHash = digest(token);
  await User.updateOne({ 'refreshTokens.tokenHash': tokenHash }, { $pull: { refreshTokens: { tokenHash } } });
}

/**
 * Checks an email and password and, if correct, returns the user and an access token.
 *
 * `input` must already be validated by loginSchema (the controller's job).
 */
export async function loginUser(input: LoginInput): Promise<LoginResult> {
  const { email, password } = input;

  // passwordHash is hidden by default (select: false), so we ask for it explicitly.
  const user = await User.findOne({ email }).select('+passwordHash');

  // Always run one bcrypt comparison, even when the email is unknown,
  // so response time does not reveal which emails are registered.
  const passwordMatches = user
    ? await user.comparePassword(password)
    : await bcrypt.compare(password, DUMMY_PASSWORD_HASH);

  // One identical error for: unknown email, wrong password, and deactivated account.
  if (!user || !passwordMatches || user.status === 'deactivated') {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  // Only someone who proved they know the password is told their account is suspended.
  if (user.status === 'suspended') {
    throw new ApiError(403, 'ACCOUNT_SUSPENDED', 'Your account has been suspended. Please contact support.');
  }

  const session = newSession();
  const active = await User.findOneAndUpdate(
    { _id: user._id, status: 'active' },
    {
      $set: { lastLoginAt: new Date() },
      $push: { refreshTokens: { $each: [session.record], $slice: -10 } },
    },
    { new: true },
  );
  if (!active) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  return sessionResult(active, session);
}
