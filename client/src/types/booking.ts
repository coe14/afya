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
