import type { Profession } from './service';

export type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'needs_info';

/** A provider profile as returned by GET /providers/me. */
export interface ProviderProfile {
  _id: string;
  profession: Profession;
  headline?: string;
  license: {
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
