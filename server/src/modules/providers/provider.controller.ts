import type { RequestHandler } from "express";
import { ApiError } from "../../utils/ApiError";
import type { CreateProviderProfileInput } from "./provider.schema";
import { createProviderProfileSchema } from "./provider.schema";
import { getCurrentUser } from "../users/user.service";
import { z } from "zod";

const fields = createProviderProfileSchema.shape;
const profileChanges = z.strictObject({
  headline: fields.headline.nullable(),
  bio: fields.bio.nullable(),
  yearsOfExperience: fields.yearsOfExperience.nullable(),
  specialties: fields.specialties.removeDefault().optional(),
  credentials: createProviderProfileSchema.pick({ license: true, identityDocumentUrl: true }).optional(),
  isAcceptingBookings: z.boolean().optional(),
});

export const updateMyProfile: RequestHandler = async (req, res) => {
  if (!req.user) throw ApiError.unauthorized("Authentication required");
  const { credentials, ...changes } = profileChanges.parse(req.body);
  await getCurrentUser(req.user.id);
  const provider = await getMyProviderProfile(req.user.id);
  if (credentials) {
    if (provider.verification.status === "pending") {
      throw ApiError.conflict("Wait for the current review before resubmitting.");
    }
    provider.set("license", credentials.license);
    provider.set("identityDocumentUrl", credentials.identityDocumentUrl);
    provider.set("verification", { status: "pending" });
  }
  for (const [field, value] of Object.entries(changes)) {
    provider.set(field, value ?? undefined);
  }
  await provider.save();
  res.json({ data: { provider } });
};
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
