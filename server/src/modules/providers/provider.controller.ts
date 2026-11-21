import type { RequestHandler } from "express";
import { ApiError } from "../../utils/ApiError";
import type { CreateProviderProfileInput } from "./provider.schema";
import {
  createProviderProfile,
  getMyProviderProfile,
} from "./provider.service";

// POST /api/v1/providers/me
export const createMyProfile: RequestHandler = async (req, res) => {
  // `authenticate` sets req.user; this guard also protects us if a route forgets to use it.
  if (!req.user) {
    throw ApiError.unauthorized("Authentication required");
  }

  // validateBody(createProviderProfileSchema) already checked and cleaned this data.
  const input: CreateProviderProfileInput = req.body;

  const provider = await createProviderProfile(req.user.id, input);

  res.status(201).json({ data: { provider } });
};

// GET /api/v1/providers/me
export const getMyProfile: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw ApiError.unauthorized("Authentication required");
  }

  const provider = await getMyProviderProfile(req.user.id);

  res.status(200).json({ data: { provider } });
};
