import { z } from "zod";

/** Reusable ?page=1&limit=20 rules for list endpoints. */
export const paginationQuerySchema = z.object({
  // Query-string values are always text ("2"), so z.coerce.number() converts them first.
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function buildPaginationMeta(
  page: number,
  limit: number,
  total: number,
): PaginationMeta {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}
