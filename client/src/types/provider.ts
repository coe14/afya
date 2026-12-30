import type { Profession } from './service';

export type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'needs_info';

export interface DirectoryProvider {
  _id: string;
  name: string;
  profession: Profession;
  specialties: string[];
  city?: string;
  headline?: string;
  bio?: string;
  yearsOfExperience?: number;
  status: VerificationStatus;
  isAcceptingBookings: boolean;
}

/** A provider profile as returned by GET /providers/me. */
export interface ProviderProfile {
  services?: { service: { _id: string } | null; isActive: boolean }[];
  bio?: string;
  yearsOfExperience?: number;
  specialties: string[];
  isAcceptingBookings: boolean;
  _id: string;
  profession: Profession;
  headline?: string;
  identityDocumentUrl?: string;
  license: {
    documentUrl?: string;
    number: string;
    issuingBody: string;
    expiresAt?: string;
  };
  verification: {
    status: VerificationStatus;
    reviewedAt?: string;
    rejectionReason?: string;
  };
  createdAt: string;
}

/** A provider profile as listed for admins (the owner's account is filled in). */
export interface AdminProviderListItem extends ProviderProfile {
  user: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
}
