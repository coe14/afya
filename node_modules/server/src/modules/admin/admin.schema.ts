import { z } from "zod";
import { VERIFICATION_STATUSES } from "../../models";
import { paginationQuerySchema } from "../../utils/pagination";
import { objectIdSchema } from "../providers/provider.schema";

/* ────────────────────────────────────────────────────────────
 * 1. List providers (?status=pending&page=1&limit=20)
 * ──────────────────────────────────────────────────────────── */

// Starts from the shared page/limit rules and adds an optional status filter.
export const listProvidersQuerySchema = paginationQuerySchema.extend({
  status: z.enum(VERIFICATION_STATUSES).optional(),
});

/* ────────────────────────────────────────────────────────────
 * 2. The :id in /providers/:id/verify
 * ──────────────────────────────────────────────────────────── */

export const providerIdParamsSchema = z.object({
  id: objectIdSchema,
});

/* ────────────────────────────────────────────────────────────
 * 3. Approve or reject a provider
 *    { "status": "approved" }
 *    { "status": "rejected", "rejectionReason": "License photo is unreadable" }
 * ──────────────────────────────────────────────────────────── */

export const verifyProviderSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("approved"),
  }),
  z.object({
    status: z.literal("rejected"),
    rejectionReason: z
      .string()
      .trim()
      .min(1, "A reason is required when rejecting a provider")
      .max(500, "Maximum 500 characters"),
  }),
]);

/* ────────────────────────────────────────────────────────────
 * 4. TypeScript types derived from the schemas
 * ──────────────────────────────────────────────────────────── */

export type ListProvidersQuery = z.infer<typeof listProvidersQuerySchema>;
export type VerifyProviderInput = z.infer<typeof verifyProviderSchema>;
