export interface FieldIssue {
  path: string;
  message: string;
}

/** Reads the `details` list of a 400 VALIDATION_ERROR: [{ path, message }, ...]. */
function parseFieldIssues(details: unknown): FieldIssue[] {
  if (!Array.isArray(details)) return [];

  return details.flatMap((item): FieldIssue[] => {
    if (typeof item === 'object' && item !== null && typeof item.message === 'string') {
      return [{ path: typeof item.path === 'string' ? item.path : '', message: item.message }];
    }
    return [];
  });
}

/** Every failed API call becomes one of these, whatever went wrong. */
export class ApiRequestError extends Error {
  readonly status: number; // HTTP status, or 0 when the server could not be reached
  readonly code: string; // e.g. VALIDATION_ERROR, TOKEN_EXPIRED, FORBIDDEN
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isNetworkError(): boolean {
    return this.status === 0;
  }

  get isValidationError(): boolean {
    return this.status === 400 && this.code === 'VALIDATION_ERROR';
  }

  get isUnauthenticated(): boolean {
    return this.status === 401;
  }

  get isSessionExpired(): boolean {
    return this.status === 401 && this.code === 'TOKEN_EXPIRED';
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get fieldIssues(): FieldIssue[] {
    return parseFieldIssues(this.details);
  }
}

/** For forms: { email: "Please provide a valid email address", ... } (first message per field). */
export function getFieldErrors(error: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  if (error instanceof ApiRequestError) {
    for (const issue of error.fieldIssues) {
      if (issue.path && !(issue.path in result)) result[issue.path] = issue.message;
    }
  }
  return result;
}

export interface ErrorDescription {
  title: string;
  message: string;
  details: string[];
}

/** Turns any error into text that is safe and friendly to show in a banner. */
export function describeApiError(error: unknown, fallbackTitle = 'Something went wrong'): ErrorDescription {
  if (!(error instanceof ApiRequestError)) {
    return { title: fallbackTitle, message: 'An unexpected error occurred. Please try again.', details: [] };
  }

  if (error.isNetworkError) {
    return { title: 'Cannot reach the server', message: error.message, details: [] };
  }

  if (error.isValidationError) {
    const details = error.fieldIssues.map((issue) => (issue.path ? `${issue.path}: ${issue.message}` : issue.message));
    return { title: 'Please check the details you entered', message: '', details };
  }

  if (error.status === 401) {
    // Wrong email or password has its own friendly server message; everything else means "sign in again".
    if (error.code === 'INVALID_CREDENTIALS') {
      return { title: fallbackTitle, message: error.message, details: [] };
    }
    return {
      title: error.isSessionExpired ? 'Your session has expired' : 'Authentication required',
      message: 'Please sign in to continue.',
      details: [],
    };
  }

  if (error.status === 403) {
    return {
      title: 'Access denied',
      message: error.code === 'ACCOUNT_SUSPENDED' ? error.message : 'You do not have permission to do this.',
      details: [],
    };
  }

  if (error.status === 404) {
    return { title: 'Not found', message: error.message, details: [] };
  }

  if (error.status === 409) {
    return { title: 'This conflicts with existing data', message: error.message, details: [] };
  }

  if (error.status === 429) {
    return { title: 'Too many requests', message: 'Please wait a moment and try again.', details: [] };
  }

  if (error.code === 'BOOKING_OPTIONS_UNAVAILABLE' || error.code === 'BOOKING_OPTIONS_FAILED') {
    return { title: 'Could not check availability', message: error.message, details: [] };
  }

  if (error.status >= 500) {
    return { title: 'Server error', message: 'Something went wrong on our side. Please try again later.', details: [] };
  }

  return { title: fallbackTitle, message: error.message, details: [] };
}
