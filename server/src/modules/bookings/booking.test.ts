import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { Booking, Provider, Service, User } from '../../models';
import { createSchema } from './booking.schema';
import { change, overlap, reserve } from './booking.service';
import { checkSchedule, transition } from './booking.rules';

const id = () => new mongoose.Types.ObjectId().toString();
const patient = id();
const start = new Date('2099-01-01T12:00:00Z');
const end = new Date('2099-01-01T12:30:00Z');
const body = {
  provider: id(), service: id(), scheduledStart: start.toISOString(),
  expectedTotal: 25000, duration: 30,
  address: { latitude: 9, longitude: 38, line1: 'Example', city: 'Addis Ababa' },
};
const input = createSchema.parse(body);
const provider = new Provider({
  _id: body.provider, user: id(), profession: 'nurse', license: { number: 'A' },
  services: [{ service: body.service, isActive: true }], serviceArea: { radiusKm: 10 },
});
const service = new Service({
  _id: body.service, name: 'Visit', category: 'nursing', pricingModel: 'hourly',
  basePrice: { currency: 'ETB', amount: 50000 }, defaultDurationMinutes: 30,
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
