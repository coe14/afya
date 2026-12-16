import type { RequestHandler } from "express";
import { ApiError } from "../../utils/ApiError";
import { getCurrentUser } from "./user.service";
import { registerSchema } from "../auth/auth.schema";

const accountChanges = registerSchema.pick({ firstName: true, lastName: true })
  .partial().extend({ phone: registerSchema.shape.phone.nullable() }).strict();

export const updateMe: RequestHandler = async (req, res) => {
  if (!req.user) throw ApiError.unauthorized("Authentication required");
  const changes = accountChanges.parse(req.body);
  const user = await getCurrentUser(req.user.id);
  if (changes.firstName !== undefined) user.firstName = changes.firstName;
  if (changes.lastName !== undefined) user.lastName = changes.lastName;
  if (changes.phone !== undefined && changes.phone !== user.phone) {
    user.phone = changes.phone ?? undefined;
    user.isPhoneVerified = false;
  }
  await user.save();
  res.json({ data: { user } });
};

// GET /api/v1/users/me
export const getMe: RequestHandler = async (req, res) => {
  // `authenticate` sets req.user; this guard also protects us if a route forgets to use it.
  if (!req.user) {
    throw ApiError.unauthorized("Authentication required");
  }

  const user = await getCurrentUser(req.user.id);

  res.status(200).json({ data: { user } });
};
