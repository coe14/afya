import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { Booking, Provider, Review, Service, User, ACTIVE_BOOKING_STATUSES, type UserRole } from '../../models';
import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta } from '../../utils/pagination';
import { checkSchedule, quote, transition } from './booking.rules';
import type { RequestInput, Decision } from './booking.schema';

import { currentDocuments, serviceCity } from '../providers/provider.schema';
type Actor = { id: string; role: UserRole };
const available = () => ({ ...currentDocuments(), 'serviceArea.city': { $in: serviceCity.options }, 'verification.status': 'approved', isAcceptingBookings: true } as const);
const active = [...ACTIVE_BOOKING_STATUSES];

export async function choices(filter: { provider?: string; service?: string }) {
  const providers = await Provider.find({
    ...available(), ...(filter.provider && { _id: filter.provider }),
    ...(filter.service && { "services.service": filter.service }),
  }).populate<{ user: { firstName: string; lastName: string } | null }>({
    path: 'user', match: { status: 'active', role: 'provider' }, select: 'firstName lastName',
  }).lean();
  if (!providers.length) return [];
  const services = await Service.find({ isActive: true, _id: filter.service ?? {
    $in: providers.flatMap(p => (p.services ?? []).map(s => s.service)),
  } }).lean();
  return providers.flatMap(p => {
    const owner = p.user;
    if (!owner || !p.services?.length || !p.license || !p.serviceArea?.location ||
        (p.license.expiresAt && p.license.expiresAt <= new Date())) return [];
    return services.flatMap(s => {
      const price = quote(p, s);
      return price ? [{
        provider: p._id, name: owner.firstName + ' ' + owner.lastName, service: s._id, title: s.name,
        city: p.serviceArea.city, radius: p.serviceArea.radiusKm, prescription: s.requiresPrescription,
        // Lean reads skip the model defaults on older profiles.
        timezone: p.availability?.timezone ?? 'UTC', weekly: p.availability?.weekly ?? [], ...price,
      }] : [];
    });
  });
}

export async function saveOfferings(actor: Actor, ids: string[]) {
  const provider = await Provider.findOne({ user: actor.id });
  if (!provider) throw ApiError.notFound('Create a provider profile first.');
  const services = await Service.find({ _id: { $in: ids }, isActive: true });
  if (services.length !== ids.length || services.some(s => s.allowedProfessions.length &&
      !s.allowedProfessions.includes(provider.profession))) throw ApiError.badRequest('Choose eligible active services.');
  for (const offer of provider.services) offer.isActive = ids.includes(String(offer.service));
  for (const service of services) {
    if (!provider.services.some(o => o.service.equals(service._id))) {
      provider.services.push({ service: service._id, isActive: true });
    }
  }
  await provider.save();
}

function currentVisits(now: Date) {
  return [
    { status: { $in: active.filter(status => status !== 'pending') } },
    { status: 'pending' as const, scheduledStart: { $gt: now } },
  ];
}

export function overlap(input: RequestInput, patient: string, end: Date) {
  return {
    $or: [{ provider: input.provider }, { patient }],
    $and: [{ $or: currentVisits(new Date()) }], scheduledStart: { $lt: end }, scheduledEnd: { $gt: input.scheduledStart },
  };
}

export async function reserve(patient: string, input: RequestInput) {
  return mongoose.connection.transaction(async session => {
    // Write both calendars before reading overlaps. Concurrent requests on either
    // document trigger a transaction retry with a fresh snapshot.
    const user = await User.findOneAndUpdate({ _id: patient, status: 'active', role: 'patient' },
      { $inc: { __v: 1 } }, { session, timestamps: false });
    if (!user) throw ApiError.forbidden();
    const provider = await Provider.findOneAndUpdate({ _id: input.provider, ...available() },
      { $inc: { __v: 1 } }, { session, timestamps: false });
    if (!provider || !await User.exists({ _id: provider.user, status: 'active', role: 'provider' }).session(session)) {
      throw ApiError.conflict('Provider unavailable.');
    }
    const service = await Service.findById(input.service).session(session);
    const price = service && quote(provider, service);
    if (!service || !price || price.total !== input.expectedTotal || price.duration !== input.duration) {
      throw ApiError.conflict('The offer changed. Reopen the booking form.');
    }
    const start = input.scheduledStart;
    const end = new Date(start.getTime() + price.duration * 60000);
    checkSchedule(provider, start, end);
    const { longitude, latitude, city, line1 } = input.address;
    if (city !== provider.serviceArea.city) throw ApiError.badRequest('Choose a provider in the visit city.');
    const coordinates = [longitude, latitude];
    const withinArea = await Provider.exists({ _id: provider._id, 'serviceArea.location': {
      $geoWithin: { $centerSphere: [coordinates, provider.serviceArea.radiusKm / 6371] },
    } }).session(session);
    if (!withinArea) throw ApiError.badRequest('Address outside the provider service area.');
    if (await Booking.exists(overlap(input, patient, end)).session(session)) {
      throw ApiError.conflict('You or the provider already have a visit at this time.');
    }
    const booking = new Booking({
      patient, provider: provider._id, service: service._id, bookingNumber: 'AF-' + randomUUID().toUpperCase(),
      scheduledStart: start, scheduledEnd: end, patientNotes: input.patientNotes,
      address: { line1, city, country: 'ET', location: { type: 'Point', coordinates } },
      serviceSnapshot: { name: service.name, category: service.category, durationMinutes: price.duration },
      pricing: { subtotal: price.total, total: price.total, currency: 'ETB' },
      statusHistory: [{ status: 'pending', changedBy: patient }],
    });
    return booking.save({ session });
  });
}

async function scope(actor: Actor) {
  if (actor.role === 'admin') return {};
  if (actor.role === 'patient') return { patient: actor.id };
  const provider = await Provider.findOne({ user: actor.id }).select('_id');
  return { provider: provider?._id ?? { $in: [] } };
}

const fields = 'bookingNumber patient provider serviceSnapshot scheduledStart scheduledEnd status pricing statusHistory';
const names = [
  { path: 'patient', select: 'firstName lastName' },
  { path: 'provider', select: 'user', populate: { path: 'user', select: 'firstName lastName' } },
];

export async function list(actor: Actor, query: { page: number; limit: number; view: string }) {
  const { page, limit } = query;
  const upcoming = query.view === 'active';
  const current = currentVisits(new Date());
  const filter = { ...await scope(actor), ...(upcoming ? { $or: current } : { $nor: current }) };
  const bookings = await Booking.find(filter).select(fields).populate(names)
    .sort({ scheduledStart: upcoming ? 1 : -1, _id: 1 }).skip((page - 1) * limit).limit(limit);
  return { data: { bookings }, meta: buildPaginationMeta(page, limit, await Booking.countDocuments(filter)) };
}

export async function getOne(actor: Actor, id: string) {
  const result = await Booking.findOne({ ...await scope(actor), _id: id })
    .select(fields + (actor.role === 'admin' ? '' : ' address +patientNotes'));
  if (!result) throw ApiError.notFound('Booking not found.');
  // Only fetch contact fields after the ownership check, and never on list queries.
  const current = active.includes(result.status) &&
    (result.status !== 'pending' || result.scheduledStart > new Date());
  const contact = actor.role === 'admin' || (actor.role === 'provider' && current);
  if (actor.role === 'provider' && !current) {
    result.set('address', undefined);
    result.set('patientNotes', undefined);
  }
  return result.populate(contact ? [
    { path: 'patient', select: 'firstName lastName email phone' },
    names[1],
  ] : names);
}

export async function change(actor: Actor, id: string, decision: Decision) {
  const { from, to } = transition(actor.role, decision);
  const now = new Date();
  const reason = decision.reason;
  const booking = await Booking.findOneAndUpdate({
    ...await scope(actor), _id: id, status: { $in: from },
    $or: currentVisits(now),
    ...(to === 'completed' && { scheduledEnd: { $lte: now } }),
  }, {
    $set: { status: to, ...(to === 'completed' && { completedAt: now }),
      ...(to === 'cancelled' && { cancellation: { cancelledBy: actor.id, role: actor.role, at: now, reason } }) },
    $push: { statusHistory: { status: to, changedBy: actor.id, at: now, reason } },
  }, { new: true, runValidators: true }).select(fields);
  if (!booking) throw ApiError.conflict('This booking is unavailable for that action. Refresh and try again.');
  return booking;
}

export async function hasFeedback(patient: string, booking: string) {
  return Boolean(await Review.exists({ booking, patient }));
}

export async function submitFeedback(patient: string, id: string, input: { rating: number; comment?: string }) {
  const visit = await Booking.findOne({ _id: id, patient, status: 'completed' }).select('provider service');
  if (!visit) throw ApiError.notFound('Completed visit not found.');
  if (await hasFeedback(patient, id)) throw ApiError.conflict('Feedback already received.');
  // The unique booking index also protects against simultaneous submissions.
  await Review.create({
    booking: id, patient, provider: visit.provider, service: visit.service,
    rating: input.rating, comment: input.comment, moderation: { status: 'hidden' },
  });
}
