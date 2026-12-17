import type { Request, RequestHandler } from 'express';
import { z } from 'zod';
import { ApiError } from '../../utils/ApiError';
import { getCurrentUser } from '../users/user.service';
import { objectIdSchema } from '../providers/provider.schema';
import { actionSchema, createSchema, listSchema, optionsSchema } from './booking.schema';
import * as bookings from './booking.service';

async function actor(req: Request) {
  if (!req.user) throw ApiError.unauthorized();
  const account = await getCurrentUser(req.user.id);
  if (account.role !== req.user.role) throw ApiError.forbidden();
  return req.user;
}

export const browse: RequestHandler = async (req, res) => {
  res.json(await bookings.list(await actor(req), listSchema.parse(req.query)));
};
export const details: RequestHandler = async (req, res) => {
  const booking = await bookings.getOne(await actor(req), objectIdSchema.parse(req.params.id));
  res.json({ data: { booking } });
};
export const create: RequestHandler = async (req, res) => {
  const patient = await actor(req);
  const booking = await bookings.reserve(patient.id, createSchema.parse(req.body));
  res.status(201).json({ data: { booking } });
};
export const decide: RequestHandler = async (req, res) => {
  const booking = await bookings.change(await actor(req), objectIdSchema.parse(req.params.id), actionSchema.parse(req.body));
  res.json({ data: { booking } });
};
export const options: RequestHandler = async (req, res) => {
  await actor(req);
  res.json({ data: { options: await bookings.choices(optionsSchema.parse(req.query)) } });
};
export const setOfferings: RequestHandler = async (req, res) => {
  const ids = z.array(objectIdSchema).max(30).parse(req.body.serviceIds);
  await bookings.saveOfferings(await actor(req), ids);
  res.json({ data: { serviceIds: ids } });
};
