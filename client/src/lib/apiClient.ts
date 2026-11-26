import type { ApiErrorBody, ApiSuccess } from '../types/api';
import type { SessionPayload } from '../types/auth';
import { ApiRequestError } from './apiError';
import { API_BASE_URL } from './config';
import { getAccessToken, notifySessionExpired, setAccessToken } from './tokenStore';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** Set to false for public calls (login, register, refresh): no token, no auto-refresh. */
  auth?: boolean;
  signal?: AbortSignal;
}

/* ────────────────────────────────────────────────────────────
 * Low-level helpers
 * ──────────────────────────────────────────────────────────── */

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = `${API_BASE_URL}${path}`;
  if (!query) return url;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const queryString = params.toString();
  return queryString ? `${url}?${queryString}` : url;
}

function isErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null || !('error' in value)) return false;
  const error = (value as { error: unknown }).error;
  return (
    typeof error === 'object' &&
    error !== null &&
    typeof (error as { code?: unknown }).code === 'string' &&
    typeof (error as { message?: unknown }).message === 'string'
  );
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/** One HTTP call. Throws ApiRequestError for network problems and for any non-2xx response. */
async function send<T>(path: string, options: RequestOptions): Promise<ApiSuccess<T>> {
  const { method = 'GET', body, query, auth = true, signal } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const token = getAccessToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: 'include', // lets the browser send and receive the refresh cookie
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiRequestError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection and try again.');
  }

  const json = await readJson(response);

  if (!response.ok) {
    if (isErrorBody(json)) {
      throw new ApiRequestError(response.status, json.error.code, json.error.message, json.error.details);
    }
    throw new ApiRequestError(response.status, `HTTP_${response.status}`, `Request failed with status ${response.status}`);
  }

  return (json ?? { data: undefined }) as ApiSuccess<T>;
}

/* ────────────────────────────────────────────────────────────
 * Session refresh (single flight)
 * ──────────────────────────────────────────────────────────── */

let refreshInFlight: Promise<SessionPayload | null> | null = null;

/**
 * Uses the httpOnly refresh cookie to get a new access token (and the user).
 * Returns null if there is no valid session.
 *
 * "Single flight": if it is called again while a refresh is running, everyone gets
 * the SAME result. Refresh tokens work only once, so two parallel refreshes would
 * look like token theft to the server and end all sessions.
 */
export function refreshSession(): Promise<SessionPayload | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const response = await send<SessionPayload>('/auth/refresh', { method: 'POST', auth: false });
        setAccessToken(response.data.accessToken);
        return response.data;
      } catch {
        setAccessToken(null);
        return null;
      } finally {
        refreshInFlight = null;
      }
    })();
  }
  return refreshInFlight;
}

/* ────────────────────────────────────────────────────────────
 * The function the rest of the app uses
 * ──────────────────────────────────────────────────────────── */

/**
 * Sends a request. If the access token has expired, it refreshes the session once
 * and retries the request automatically.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<ApiSuccess<T>> {
  try {
    return await send<T>(path, options);
  } catch (error) {
    const shouldRefresh = options.auth !== false && error instanceof ApiRequestError && error.isSessionExpired;
    if (!shouldRefresh) throw error;

    const session = await refreshSession();
    if (!session) {
      notifySessionExpired();
      throw error;
    }
    return send<T>(path, options); // retry once with the new token
  }
}

type ShortcutOptions = Omit<RequestOptions, 'method' | 'body'>;

export const api = {
  get: <T>(path: string, options?: ShortcutOptions) => request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: ShortcutOptions) => request<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: ShortcutOptions) => request<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: ShortcutOptions) => request<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: ShortcutOptions) => request<T>(path, { ...options, method: 'DELETE' }),
};
