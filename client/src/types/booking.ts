export interface Offer {
  provider: string;
  name: string;
  service: string;
  title: string;
  city?: string;
  radius: number;
  prescription: boolean;
  duration: number;
  total: number;
  timezone: string;
  weekly: { dayOfWeek: number; slots: { start: string; end: string }[] }[];
}

export interface VisitRequest {
  scheduledStart: string;
  address: { line1: string; city: string; latitude: number; longitude: number };
  patientNotes: string;
}

export type BookingAction = 'accept' | 'reject' | 'cancel' | 'complete';
type Person = { firstName: string; lastName: string };
export interface Booking {
  _id: string;
  bookingNumber: string;
  patient: (Person & { phone?: string; email?: string }) | null;
  provider: { user: Person | null } | null;
  status: 'pending' | 'confirmed' | 'in_progress' | 'rejected' | 'cancelled' | 'completed' | 'no_show';
  scheduledStart: string;
  scheduledEnd: string;
  pricing: { currency: string; total: number };
  serviceSnapshot: { name: string; durationMinutes: number };
  address?: {
    line1: string; line2?: string; city: string; region?: string; country?: string;
    location?: { coordinates: [number, number] };
  };
  patientNotes?: string;
  statusHistory: { at: string; status: string; reason?: string }[];
}
