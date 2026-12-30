import type { Request, RequestHandler } from 'express';
import { z } from 'zod';
import { ApiError } from '../../utils/ApiError';
import { logger } from '../../utils/logger';
import { getCurrentUser } from '../users/user.service';
import { objectIdSchema } from '../providers/provider.schema';
import { actionSchema, feedbackSchema, createSchema, listSchema, optionsSchema } from './booking.schema';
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
  const user = await actor(req);
  const id = objectIdSchema.parse(req.params.id);
  const booking = await bookings.getOne(user, id);
  const reviewed = user.role === 'patient' && booking.status === 'completed'
    ? await bookings.hasFeedback(user.id, id) : undefined;
  res.set('Cache-Control', 'private, no-store').json({ data: { booking, reviewed } });
};
export const feedback: RequestHandler = async (req, res) => {
  const patient = await actor(req);
  await bookings.submitFeedback(patient.id, objectIdSchema.parse(req.params.id), feedbackSchema.parse(req.body));
  res.status(201).json({ data: { reviewed: true } });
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
  const filter = optionsSchema.parse(req.query);
  const started = Date.now();
  let stage = 'account';
  try {
    await actor(req);
    stage = 'offers';
    const offers = await bookings.choices(filter);
    res.json({ data: { options: offers } });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const name = error instanceof Error ? error.name : 'UnknownError';
    const temporary = [
      'MongooseServerSelectionError', 'MongoServerSelectionError', 'MongoNetworkError',
      'MongoNetworkTimeoutError', 'MongoOperationTimeoutError', 'MongoWaitQueueTimeoutError',
    ].includes(name) || (error instanceof Error && /buffering timed out/i.test(error.message));
    // Never log the request, database URI, or raw exception message.
    logger.error('Booking options failed', {
      stage, name, temporary, elapsedMs: Date.now() - started,
      selection: filter.service ? 'service' : 'provider',
      source: error instanceof Error ? error.stack?.match(/booking\.(?:controller|service|rules)\.[jt]s:\d+:\d+/)?.[0] : undefined,
    });
    if (temporary) {
      throw new ApiError(503, 'BOOKING_OPTIONS_UNAVAILABLE', 'Cannot check availability right now. Please try again shortly.');
    }
    throw new ApiError(500, 'BOOKING_OPTIONS_FAILED', 'Unable to load booking options.');
  }
};
export const setOfferings: RequestHandler = async (req, res) => {
  const ids = z.array(objectIdSchema).max(30).parse(req.body.serviceIds);
  await bookings.saveOfferings(await actor(req), ids);
  res.json({ data: { serviceIds: ids } });
};
