export type ServiceCategory =
  | 'nursing'
  | 'elderly_care'
  | 'physiotherapy'
  | 'maternal_newborn'
  | 'chronic_care'
  | 'lab_sampling'
  | 'palliative'
  | 'other';

export type PricingModel = 'fixed' | 'hourly';

export type Profession = 'nurse' | 'caregiver' | 'physiotherapist' | 'doctor' | 'midwife' | 'lab_technician' | 'other';

/** A catalog service as returned by GET /services. */
export interface Service {
  _id: string;
  name: string;
  slug: string;
  category: ServiceCategory;
  description: string;
  imageUrl?: string;
  pricingModel: PricingModel;
  basePrice: {
    amount: number; // minor units (e.g. 2500 = 25.00)
    currency: string;
  };
  defaultDurationMinutes: number;
  allowedProfessions: Profession[];
  requiresPrescription: boolean;
  isActive: boolean;
}
