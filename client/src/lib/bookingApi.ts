import { api } from './apiClient';
import type { Offer, VisitRequest } from '../types/booking';

export function requestVisit(offer: Offer, visit: VisitRequest) {
  return api.post<{ booking: { bookingNumber: string } }>('/bookings', {
    ...visit, service: offer.service, provider: offer.provider,
    duration: offer.duration, expectedTotal: offer.total,
  });
}
