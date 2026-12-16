import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { RoleBadge } from '../components/ui/RoleBadge';
import { ErrorCard, LoadingCard } from '../features/dashboard/CardState';
import type { Verification } from '../features/dashboard/useVerification';
import { ProfileForm } from '../features/profile/ProfileForm';
import { ProviderProfileForm } from '../features/profile/ProviderProfileForm';
import { useApiQuery } from '../hooks/useApiQuery';
import type { User } from '../types/auth';
import { getInitials } from '../utils/format';

export function ProfilePage() {
  const { verification } = useOutletContext<{ verification: Verification }>();
  const { state, reload } = useApiQuery<{ user: User }>('/users/me');
  const [saved, setSaved] = useState<User | null>(null);
  if (state.status === 'loading') return <LoadingCard label="Loading your profile" />;
  if (state.status === 'error') return <ErrorCard title="Could not load your profile" error={state.error} onRetry={reload} />;
  const user = saved ?? state.data.user;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-[38px] leading-tight">My profile</h1>
      <header className="flex flex-wrap items-center gap-5 rounded-2xl bg-forest p-7 text-cream">
        <span aria-hidden="true" className="grid size-16 place-items-center rounded-full bg-gold-tint font-serif text-2xl text-forest">
          {getInitials(user.firstName, user.lastName)}
        </span>
        <div className="min-w-0 flex-1 wrap-anywhere">
          <p className="font-serif text-2xl">{user.firstName} {user.lastName}</p>
          <p className="text-sm text-cream/80">{user.isEmailVerified ? 'Email verified' : 'Email unverified'}
            {user.phone && (user.isPhoneVerified ? ' · Phone verified' : ' · Phone unverified')}</p>
        </div>
        <RoleBadge role={user.role} />
      </header>
      <ProfileForm user={user} onSaved={setSaved} />
      {user.role === 'provider' && <ProviderProfileForm verification={verification} />}
    </div>
  );
}
