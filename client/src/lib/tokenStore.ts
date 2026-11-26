/**
 * Holds the access token IN MEMORY only (never localStorage), so scripts injected
 * into the page cannot steal it. It is lost on reload; the httpOnly refresh cookie
 * is used to get a new one (see AuthProvider).
 *
 * A tiny standalone module so the API client and the React auth state can share
 * the token without importing each other.
 */

let accessToken: string | null = null;
let sessionExpiredHandler: (() => void) | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

/** AuthProvider registers a function to run when the session can no longer be renewed. */
export function setSessionExpiredHandler(handler: (() => void) | null): void {
  sessionExpiredHandler = handler;
}

export function notifySessionExpired(): void {
  sessionExpiredHandler?.();
}
