import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { validateBody } from "../../middleware/validate";
import { createMyProfile, getMyProfile, updateMyProfile } from "./provider.controller";
import { createProviderProfileSchema } from "./provider.schema";
import { listProviders } from "./provider.directory";

export const providerRouter = Router();

// Logged in AND role "provider". Applied per route so future public routes stay public.
const providerOnly = [authenticate, authorize("provider")];

providerRouter.get("/", authenticate, listProviders);

// POST /api/v1/providers/me
providerRouter.post(
  "/me",
  providerOnly,
  validateBody(createProviderProfileSchema),
  createMyProfile,
);

// GET /api/v1/providers/me
providerRouter.get("/me", providerOnly, getMyProfile);
providerRouter.patch("/me", providerOnly, updateMyProfile);
