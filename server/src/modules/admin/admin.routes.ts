import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { validateBody } from "../../middleware/validate";
import { getProviders, reviewProvider } from "./admin.controller";
import { verifyProviderSchema } from "./admin.schema";
import { getCatalog, updateService } from "../services/service.controller";

export const adminRouter = Router();

// The WHOLE admin area is admin-only, so protect everything below this line once.
adminRouter.use(authenticate, authorize("admin"));

adminRouter.get("/services", getCatalog);
adminRouter.patch("/services/:id", updateService);

// GET /api/v1/admin/providers
adminRouter.get("/providers", getProviders);

// PATCH /api/v1/admin/providers/:id/verify
adminRouter.patch(
  "/providers/:id/verify",
  validateBody(verifyProviderSchema),
  reviewProvider,
);
