import type { IProvider, IService, UserRole, BookingStatus } from '../../models';
import { ApiError } from '../../utils/ApiError';
import type { Decision } from './booking.schema';

export function quote(provider: Pick<IProvider, 'services' | 'profession'>, service: IService & { _id: unknown }) {
  const offer = provider.services.find(item => item.isActive && String(item.service) === String(service._id));
  if (!offer || !service.isActive || (service.allowedProfessions.length && !service.allowedProfessions.includes(provider.profession))) return;
  const duration = offer.customDurationMinutes ?? service.defaultDurationMinutes;
  const price = offer.customPrice ?? service.basePrice;
  const total = service.pricingModel === 'hourly' ? Math.round(price.amount * duration / 60) : price.amount;
  if (price.currency !== 'ETB' || duration > 600 || !Number.isSafeInteger(total)) return;
  return { duration, total };
}

export function checkSchedule(provider: IProvider, start: Date, end: Date) {
  if (start.getTime() <= Date.now() || end <= start) throw ApiError.badRequest('Choose a future visit.');
  // Ethiopia observes UTC+3 year-round. Both boundaries fall on the same UTC day.
  const opening = new Date(start);
  opening.setUTCHours(5, 0, 0, 0);
  const closing = new Date(start);
  closing.setUTCHours(15, 0, 0, 0);
  if (start < opening || end > closing) {
    throw ApiError.badRequest('Visits must fit between 8:00 AM and 6:00 PM Ethiopia time.');
  }
  if (provider.license.expiresAt && provider.license.expiresAt < end) throw ApiError.conflict('License expires before the visit ends.');
  if (provider.timeOff.some(t => t.from < end && t.to > start)) throw ApiError.conflict('Provider is away at that time.');
  const { weekly, timezone } = provider.availability;
  // No published hours means requests are subject to provider confirmation.
  if (!weekly.length) return;
  const clock = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const local = (date: Date) => {
    const parts = Object.fromEntries(clock.formatToParts(date).map(p => [p.type, p.value]));
    return { day: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(parts.weekday), time: parts.hour + ':' + parts.minute };
  };
  const a = local(start), b = local(end);
  if (a.day !== b.day || b.time <= a.time || !weekly.some(d => d.dayOfWeek === a.day &&
      d.slots.some(s => s.start <= a.time && s.end >= b.time))) {
    throw ApiError.conflict('Outside provider hours. Choose another time.');
  }
}

export function transition(role: UserRole, decision: Decision): { from: BookingStatus[]; to: BookingStatus } {
  switch (decision.action) {
    case 'cancel': return { from: ['pending', 'confirmed'], to: 'cancelled' };
    case 'accept':
    case 'reject':
      if (role !== 'provider') throw ApiError.forbidden();
      return { from: ['pending'], to: decision.action === 'accept' ? 'confirmed' : 'rejected' };
    case 'complete':
      if (role !== 'provider') throw ApiError.forbidden();
      return { from: ['confirmed', 'in_progress'], to: 'completed' };
  }
}
