import { useState } from 'react';
import type { ProviderProfile } from '../../types/provider';
import { Offerings } from '../bookings/Offerings';
import { TextField } from '../../components/ui/TextField';
import { api } from '../../lib/apiClient';
import { ApiRequestError } from '../../lib/apiError';
import { humanize } from '../../utils/format';
import { ErrorCard, LoadingCard } from '../dashboard/CardState';
import type { Verification } from '../dashboard/useVerification';
import { Editor } from './ProfileForm';

const professions = ['nurse', 'caregiver', 'physiotherapist', 'doctor', 'midwife', 'lab_technician', 'other'];

function Credentials({ profile }: { profile?: ProviderProfile }) {
  return <>
    <p className="sm:col-span-2 text-sm">Use sample documents only. Provide private HTTPS links accessible to the administrator. Submitting starts a new review.</p>
    <TextField required label="License number" name="number" maxLength={60} defaultValue={profile?.license.number} />
    <TextField required label="Issuing body" name="issuer" maxLength={120} defaultValue={profile?.license.issuingBody} />
    <TextField required type="date" label="License valid through (Ethiopia)" name="expiry" />
    <TextField required type="url" pattern="https://.+" label="License document link" name="licenseLink" maxLength={2048} />
    <TextField required type="url" pattern="https://.+" label="Identity document link" name="idLink" maxLength={2048} />
  </>;
}

function credentials(data: FormData) {
  return {
    license: {
      number: data.get('number'), issuingBody: data.get('issuer'),
      expiresAt: data.get('expiry') + 'T23:59:59.999+03:00', documentUrl: data.get('licenseLink'),
    },
    identityDocumentUrl: data.get('idLink'),
  };
}

function EnrollmentFields() {
  return (
    <div className="grid gap-4 rounded-xl bg-cream p-4 sm:grid-cols-2">
      <p className="text-sm text-muted sm:col-span-2">
        Create your professional profile for administrator review. Use your service area's center for the coordinates.
      </p>
      <label className="text-sm font-semibold">Profession
        <select required name="profession" defaultValue="" className="mt-1.5 block h-11 w-full rounded-xl border border-line bg-paper px-3">
          <option value="" disabled>Choose profession</option>
          {professions.map((item) => <option key={item} value={item}>{humanize(item)}</option>)}
        </select>
      </label>
      <Credentials />
      <label>Service city
        <select required name="city" defaultValue="" className="block w-full rounded-xl border border-line p-3">
          <option value="" disabled>Choose a city</option>
          <option>Kombolcha</option>
          <option>Dessie</option>
        </select>
      </label>
      <TextField required type="number" label="Latitude" name="latitude" step="any" min={-90} max={90} />
      <TextField required type="number" label="Longitude" name="longitude" step="any" min={-180} max={180} />
      <TextField required type="number" label="Travel radius (km)" name="radius" defaultValue={10} min={1} max={200} />
    </div>
  );
}

export function ProviderProfileForm({ verification }: { verification: Verification }) {
  const [openedAt] = useState(Date.now);
  const { state, reload } = verification.profile;
  if (state.status === 'loading') return <LoadingCard label="Loading professional details" />;
  if (state.status === 'error' && !(state.error instanceof ApiRequestError && state.error.status === 404)) {
    return <ErrorCard title="Could not load professional details" error={state.error} onRetry={reload} />;
  }
  const profile = state.status === 'success' ? state.data.provider : undefined;

  const needsRenewal = profile && (!profile.license.expiresAt || Date.parse(profile.license.expiresAt) <= openedAt ||
    ![profile.license.documentUrl, profile.identityDocumentUrl].every(url => url?.toLowerCase().startsWith('https://')));

  async function save(data: FormData) {
    const text = (key: string) => String(data.get(key) ?? '').trim();
    const details = {
      headline: text('headline') || (profile ? null : undefined),
      bio: text('bio') || (profile ? null : undefined),
      yearsOfExperience: text('years') ? Number(text('years')) : (profile ? null : undefined),
      specialties: [...new Set(text('specialties').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean))],
    };
    if (profile) {
      const result = await api.patch<{ provider: ProviderProfile }>('/providers/me', { ...details, isAcceptingBookings: data.has('accepting') });
      verification.profile.replaceData(result.data);
    } else {
      await api.post('/providers/me', {
        ...details, profession: text('profession'),
        ...credentials(data),
        serviceArea: {
          city: text('city'), radiusKm: Number(text('radius')),
          location: { latitude: Number(text('latitude')), longitude: Number(text('longitude')) },
        },
      });
      reload();
    }
  }

  return (
    <>
    <Editor title="Professional details" create={!profile} save={save}>
      {profile ? (
        <div className="space-y-1 rounded-xl bg-cream p-4 text-sm wrap-anywhere">
          <p className="font-semibold text-forest">{humanize(profile.profession)} · {verification.message}</p>
          <p>License {profile.license.number} · {profile.license.issuingBody}</p>
          {needsRenewal && <p className="text-burgundy">Missing or expired evidence blocks new bookings. {profile.verification.status === 'pending' ? 'Wait for the review decision.' : 'Renew your documents below.'}</p>}
          {profile.verification.rejectionReason && <p>{profile.verification.rejectionReason}</p>}
        </div>
      ) : <EnrollmentFields />}
      <TextField label="Professional headline" name="headline" maxLength={120} defaultValue={profile?.headline} />
      <label className="block text-sm font-semibold">About your practice
        <textarea name="bio" rows={4} maxLength={1500} defaultValue={profile?.bio}
          className="mt-1.5 block w-full rounded-xl border border-line bg-paper p-4 font-normal" />
      </label>
      <TextField type="number" min={0} max={60} label="Years of experience" name="years" defaultValue={profile?.yearsOfExperience} />
      <TextField label="Specialties (up to 15, separated by commas)" name="specialties"
        defaultValue={profile?.specialties?.join(', ')} />
      {profile && <label className="flex items-center gap-3">
        <input type="checkbox" name="accepting" className="size-5 accent-forest" defaultChecked={profile.isAcceptingBookings} />
        Accept bookings when verified
      </label>}
    </Editor>
    {profile && profile.verification.status !== 'pending' && (
      <details className="my-4" open={profile.verification.status !== 'approved' || needsRenewal}>
        <summary className="cursor-pointer">Renew or correct verification documents</summary>
        <Editor title="License and identity review" create save={async data => {
          await api.patch('/providers/me', { credentials: credentials(data) });
          reload();
        }}>
          <p>New requests pause until an administrator approves the updated documents.</p>
          <Credentials profile={profile} />
        </Editor>
      </details>
    )}
    {profile && <Offerings profile={profile} onSaved={ids => verification.profile.replaceData({
      provider: { ...profile, services: ids.map(_id => ({ service: { _id }, isActive: true })) },
    })} />}
    </>
  );
}
