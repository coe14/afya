/** Shapes of every response from the backend (see ARCHITECTURE.md, "Cross-Cutting Conventions"). */

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** Success: { data, meta? } */
export interface ApiSuccess<T> {
  data: T;
  meta?: PaginationMeta;
}

/** Error: { error: { code, message, details? } } */
export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
