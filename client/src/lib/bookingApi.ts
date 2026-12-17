import { api } from './apiClient';
import type { BookingAction, Offer, VisitRequest } from '../types/booking';

export function requestVisit(offer: Offer, visit: VisitRequest) {
  return api.post<{ booking: { bookingNumber: string } }>('/bookings', {
    ...visit, service: offer.service, provider: offer.provider,
    duration: offer.duration, expectedTotal: offer.total,
  });
}

export function updateBooking(id: string, action: BookingAction, reason?: string) {
  return api.patch('/bookings/' + id, { action, reason });
}
