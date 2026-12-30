import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { Booking, Provider, Review, Service, User } from '../../models';
import { createSchema, feedbackSchema } from './booking.schema';
import { change, choices, getOne, list, overlap, reserve, submitFeedback } from './booking.service';
import { options } from './booking.controller';
import { logger } from '../../utils/logger';
import type { Request, Response } from 'express';
import { checkSchedule, quote, transition } from './booking.rules';

const id = () => new mongoose.Types.ObjectId().toString();
const patient = id();

test('detail ownership, contact projections and private notes', async t => {
  const key = id();
  const assigned = id();
  const profileId = new mongoose.Types.ObjectId();
  const patientId = new mongoose.Types.ObjectId(patient);
  let status = 'pending';
  let scheduledStart = start;
  let contact = false;
  let notes = false;
  t.mock.method(Provider, 'findOne', (filter: { user: string }) => ({
    select: async () => ({ _id: filter.user === assigned ? profileId : new mongoose.Types.ObjectId() }),
  }));
  // Keep Mongoose field selection and population intact, replacing only database reads.
  type Projection = { projection: Record<string, number> };
  t.mock.method(Booking.collection, 'findOne', (filter: { patient?: string; provider?: string }, opts: Projection) => {
    if (filter.patient && String(filter.patient) !== patient) return null;
    if (filter.provider && String(filter.provider) !== String(profileId)) return null;
    notes = opts.projection.patientNotes === 1;
    return { _id: new mongoose.Types.ObjectId(key), patient: patientId, status,
      scheduledStart, patientNotes: 'private', address: { city: 'Example' } };
  });
  t.mock.method(User.collection, 'find', (_filter: unknown, opts: Projection) => {
    contact = opts.projection.email === 1 && opts.projection.phone === 1;
    assert.equal(opts.projection.email, opts.projection.phone);
    return { toArray: async () => [] };
  });
  const owner = { id: assigned, role: 'provider' as const };
  for (status of ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected']) {
    const detail = (await getOne(owner, key)).toJSON();
    const visible = ['pending', 'confirmed', 'in_progress'].includes(status);
    assert.equal(Boolean(detail.address), visible);
    assert.equal(Boolean(detail.patientNotes), visible);
    assert.equal(contact, ['pending', 'confirmed', 'in_progress'].includes(status));
    assert.equal(notes, true);
  }
  status = 'pending';
  scheduledStart = new Date(0);
  const expired = await getOne(owner, key);
  assert.equal(contact, false);
  assert.equal(expired.address, undefined);
  assert.equal(expired.patientNotes, undefined);
  await getOne({ role: 'admin', id: id() }, key);
  assert.equal(contact, true);
  assert.equal(notes, false);
  await getOne({ role: 'patient', id: patient }, key);
  assert.equal(contact, false);
  await assert.rejects(getOne({ role: 'provider', id: id() }, key), /not found/);
  await assert.rejects(getOne({ role: 'patient', id: id() }, key), /not found/);
  t.mock.method(Booking.collection, 'find', () => ({
    toArray: async () => [{ _id: new mongoose.Types.ObjectId(key), patient: patientId }],
  }));
  t.mock.method(Booking, 'countDocuments', async () => 1);
  contact = true;
  await list(owner, { page: 1, limit: 5, view: 'active' });
  assert.equal(contact, false);
});
const start = new Date('2099-01-01T12:00:00Z');
const end = new Date('2099-01-01T12:30:00Z');
const body = {
  provider: id(), service: id(), scheduledStart: start.toISOString(),
  expectedTotal: 25000, duration: 30,
  address: { latitude: 9, longitude: 38, line1: 'Example', city: 'Dessie' },
};
const input = createSchema.parse(body);
const provider = new Provider({
  _id: body.provider, user: id(), profession: 'nurse', license: { number: 'A' },
  services: [{ service: body.service, isActive: true }], serviceArea: { city: 'Dessie', radiusKm: 10 },
});
const service = new Service({
  _id: body.service, name: 'Visit', category: 'nursing', pricingModel: 'hourly',
  basePrice: { currency: 'ETB', amount: 50000 }, defaultDurationMinutes: 30,
});

test('empty directory, missing optional hours and inactive links', async t => {
  const row = {
    ...provider.toObject(), user: { firstName: 'Test', lastName: 'Provider' },
    availability: undefined, serviceArea: { city: 'Dessie', radiusKm: 10, location: { coordinates: [38, 9] } },
  };
  const rows: typeof row[] = [];
  t.mock.method(Provider, 'find', () => ({ populate: () => ({ lean: async () => rows }) }));
  t.mock.method(Service, 'find', () => ({ lean: async () => [service.toObject()] }));
  const filter = { service: body.service };
  assert.deepEqual(await choices(filter), []);
  rows.push(row);
  const [offer] = await choices(filter);
  assert.equal(offer.total, 25000);
  assert.equal(offer.timezone, 'UTC');
  assert.deepEqual(offer.weekly, []);
  row.services[0].isActive = false;
  assert.deepEqual(await choices(filter), []);
});

test('options distinguish transient database failures and omit private data from logs', async t => {
  const req = { user: { id: patient, role: 'patient' }, query: { service: body.service } } as unknown as Request;
  const log = t.mock.method(logger, 'error', () => {});
  const cause = new Error('private fixture text');
  t.mock.method(User, 'findById', async () => { throw cause; });
  for (const [name, statusCode] of [['MongooseServerSelectionError', 503], ['TypeError', 500]] as const) {
    cause.name = name;
    await assert.rejects(async () => options(req, {} as Response, () => {}), { statusCode });
  }
  const output = JSON.stringify(log.mock.calls.map(call => call.arguments));
  assert.match(output, /MongooseServerSelectionError/);
  for (const privateValue of [patient, body.service, cause.message]) assert.ok(!output.includes(privateValue));
});

test('only supported cities and full visits within Ethiopian hours are accepted', () => {
  const inCity = (city: string) => createSchema.safeParse({ ...body, address: { ...body.address, city } }).success;
  assert.ok(inCity('Kombolcha') && inCity('Dessie'));
  assert.equal(inCity('Addis Ababa'), false);
  const time = (hm: string) => new Date('2099-01-01T' + hm + ':00Z');
  checkSchedule(provider, time('05:00'), time('15:00'));
  assert.throws(() => checkSchedule(provider, time('04:59'), time('05:30')), /Ethiopia/);
  assert.throws(() => checkSchedule(provider, time('14:30'), time('15:01')), /Ethiopia/);
});

test('a two-hour caregiver visit costs 700 ETB and starts no later than 16:00 EAT', () => {
  const offer = quote(provider, {
    ...service.toObject(), pricingModel: 'fixed', defaultDurationMinutes: 120,
    basePrice: { amount: 70000, currency: 'ETB' },
  });
  assert.deepEqual(offer, { duration: 120, total: 70000 });
  const check = (minute: number) => {
    const at = new Date(Date.UTC(2099, 0, 1, 13, minute));
    checkSchedule(provider, at, new Date(at.getTime() + offer!.duration * 60000));
  };
  check(0);
  assert.throws(() => check(1), /Ethiopia/);
});

test('invalid dates, blocked hours and permissions', () => {
  for (const scheduledStart of ['2020-01-01T12:00:00Z', '2099-02-30T09:00:00Z']) {
    assert.equal(createSchema.safeParse({ ...body, scheduledStart }).success, false);
  }
  assert.throws(() => checkSchedule({ ...provider.toObject(), timeOff: [{ from: start, to: end }] }, start, end));
  assert.throws(() => checkSchedule({ ...provider.toObject(), availability: {
    timezone: 'UTC', weekly: [{ dayOfWeek: start.getUTCDay(), slots: [{ start: '11:00', end: '12:15' }] }],
  } }, start, end));
  assert.throws(() => transition('patient', { action: 'accept' }));
  assert.throws(() => transition('admin', { action: 'complete' }));
});

test('reserve, overlap, stale quote and lifecycle without a database', async t => {
  const query = (value: unknown) => ({ session: async () => value });
  t.mock.method(mongoose.connection, 'transaction', async (run: () => Promise<unknown>) => run());
  t.mock.method(User, 'findOneAndUpdate', async () => ({}));
  t.mock.method(User, 'exists', () => query(true));
  t.mock.method(Provider, 'findOneAndUpdate', async () => provider);
  t.mock.method(Provider, 'exists', () => query(true));
  t.mock.method(Service, 'findById', () => query(service));
  let occupied = false;
  t.mock.method(Booking, 'exists', (filter: ReturnType<typeof overlap>) => {
    assert.deepEqual(filter.$or, [{ provider: body.provider }, { patient }]);
    assert.deepEqual(filter.scheduledStart.$lt, end);
    assert.deepEqual(filter.scheduledEnd.$gt, start);
    return query(occupied);
  });
  t.mock.method(Booking.prototype, 'save', async function (this: InstanceType<typeof Booking>) {
    await this.validate();
    return this;
  });
  await assert.rejects(reserve(patient, { ...input, address: { ...input.address, city: 'Kombolcha' } }), /visit city/);
  const booking = await reserve(patient, input);
  assert.equal(booking.status, 'pending');
  assert.equal(booking.pricing.total, 25000);
  occupied = true;
  await assert.rejects(reserve(patient, input), /already have/);
  await assert.rejects(reserve(patient, { ...input, expectedTotal: 1 }), /offer changed/);
  t.mock.method(Provider, 'findOne', () => ({ select: async () => provider }));
  t.mock.method(Booking, 'findOneAndUpdate', (filter: { provider?: mongoose.Types.ObjectId; patient?: string; status: { $in: string[] }; scheduledEnd: { $lte: Date } }, update: { $set: { status: string } }) => ({
    select: async () => {
      assert.ok(filter.provider?.equals(provider._id) || filter.patient === patient);
      if (!filter.status.$in.includes(booking.status)) return null;
      if (update.$set.status === 'completed') assert.ok(filter.scheduledEnd.$lte instanceof Date);
      return Object.assign(booking, update.$set);
    },
  }));
  const owner = { role: 'provider' as const, id: String(provider.user) };
  const key = String(booking._id);
  await change(owner, key, { action: 'accept' });
  assert.equal(booking.status, 'confirmed');
  await assert.rejects(change(owner, key, { action: 'reject' }));
  await change(owner, key, { action: 'complete' });
  assert.equal(booking.status, 'completed');
  booking.status = 'pending';
  await change(owner, key, { action: 'reject' });
  assert.equal(booking.status, 'rejected');
  booking.status = 'pending';
  await change({ role: 'patient', id: patient }, key, { action: 'cancel' });
  assert.equal(booking.status, 'cancelled');
});

test('private feedback requires an owned completed visit and accepts one rating', async t => {
  const key = id();
  const visit = { patient, provider: id(), service: id(), status: 'completed' };
  const input = feedbackSchema.parse({ rating: 5, comment: '  Helpful  ' });
  assert.equal(input.comment, 'Helpful');
  for (const rating of [0, 1.5, 6]) assert.ok(!feedbackSchema.safeParse({ rating }).success);
  assert.ok(!feedbackSchema.safeParse({ rating: 4, patient }).success);
  t.mock.method(Booking.collection, 'findOne', (filter: { patient?: unknown; status?: string }) => {
    if (filter.patient && (String(filter.patient) !== patient || filter.status !== visit.status)) return null;
    return visit;
  });
  let saved = false;
  t.mock.method(Review, 'exists', async () => saved);
  t.mock.method(Review.collection, 'insertOne', async (doc: InstanceType<typeof Review>) => {
    assert.equal(doc.moderation.status, 'hidden');
    assert.equal(String(doc.provider), visit.provider);
    saved = true;
    return { acknowledged: true, insertedId: doc._id };
  });
  await assert.rejects(submitFeedback(id(), key, input), /not found/);
  visit.status = 'pending';
  await assert.rejects(submitFeedback(patient, key, input), /not found/);
  visit.status = 'completed';
  await submitFeedback(patient, key, input);
  await assert.rejects(submitFeedback(patient, key, input), /already received/);
});
