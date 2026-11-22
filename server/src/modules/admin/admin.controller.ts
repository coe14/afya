import type { RequestHandler } from "express";
import { ApiError } from "../../utils/ApiError";
import {
  listProvidersQuerySchema,
  providerIdParamsSchema,
  type VerifyProviderInput,
} from "./admin.schema";
import { listProviders, verifyProvider } from "./admin.service";

// GET /api/v1/admin/providers
export const getProviders: RequestHandler = async (req, res) => {
  // Parse the query string here; a bad value throws a ZodError (becomes a 400).
  const query = listProvidersQuerySchema.parse(req.query);

  const { providers, meta } = await listProviders(query);

  res.status(200).json({ data: { providers }, meta });
};

// PATCH /api/v1/admin/providers/:id/verify
export const reviewProvider: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw ApiError.unauthorized("Authentication required");
  }

  // The :id from the URL is also untrusted input, so validate it too.
  const { id } = providerIdParamsSchema.parse(req.params);

  // validateBody(verifyProviderSchema) already checked and cleaned this data.
  const input: VerifyProviderInput = req.body;

  const provider = await verifyProvider(id, req.user.id, input);

  res.status(200).json({ data: { provider } });
};
