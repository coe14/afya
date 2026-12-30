import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { ChevronDownIcon, MapPinIcon } from '../../components/ui/icons';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useBanner } from '../../hooks/useBanner';
import { api } from '../../lib/apiClient';
import { describeApiError } from '../../lib/apiError';
import { updateBooking } from '../../lib/bookingApi';
import type { UserRole } from '../../types/auth';
import type { Booking, BookingAction } from '../../types/booking';
import { formatDuration, formatMoney, humanize } from '../../utils/format';
import { ErrorCard, LoadingCard } from '../dashboard/CardState';

const actionStyle = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#DCCFBC] bg-[#FAF7F2] px-4 text-sm font-semibold text-[#1F3A2B] transition-colors hover:border-[#BBA98E] hover:bg-[#F6F0E6]';

function Feedback({ id, submitted }: { id: string; submitted: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <form className="space-y-3 rounded-xl bg-paper p-4" onSubmit={async event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      setBusy(true);
      setError('');
      try {
        await api.post('/bookings/' + id + '/feedback', {
          rating: Number(data.get('rating')), comment: data.get('comment'),
        });
        submitted();
      } catch (cause) {
        setError(describeApiError(cause, 'Could not save feedback').message);
      } finally {
        setBusy(false);
      }
    }}>
      <h3 className="font-semibold">How was your visit?</h3>
      <p>Private feedback, once per visit. Leave out names and health details.</p>
      <label>Rating out of 5
        <select required name="rating" defaultValue="" className="ml-2 rounded border p-2">
          <option disabled value="">Choose</option>
          {[1, 2, 3, 4, 5].map(value => <option key={value}>{value}</option>)}
        </select>
      </label>
      <label className="block">Comments (optional)
        <textarea name="comment" maxLength={1000} className="block w-full rounded border p-2" />
      </label>
      {error && <p role="alert">{error}</p>}
      <Button type="submit" disabled={busy}>Send feedback</Button>
    </form>
  );
}

function VisitDetails({ id, role }: { id: string; role: UserRole }) {
  const { state, reload } = useApiQuery<{ booking: Booking; reviewed?: boolean }>('/bookings/' + id);
  if (state.status === 'loading') return <LoadingCard label="Loading visit details" />;
  if (state.status === 'error') return <ErrorCard title="Could not load visit" error={state.error} onRetry={reload} />;
  const { patient, address, patientNotes, statusHistory, bookingNumber } = state.data.booking;
  const [lng, lat] = address?.location?.coordinates ?? [];
  const mapped = typeof lat === 'number' && Math.abs(lat) <= 90 && typeof lng === 'number' && Math.abs(lng) <= 180;
  const heading = 'mb-1 text-xs font-semibold uppercase tracking-wider text-gold-ink';
  const link = 'inline-block font-semibold text-forest underline underline-offset-4';
  return (
    <div className="space-y-5 rounded-xl bg-cream p-5 text-sm wrap-anywhere">
      {role === 'patient' && state.data.booking.status === 'completed' && (
        state.data.reviewed ? <p role="status">Thank you for your feedback.</p> : <Feedback id={id} submitted={reload} />
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        {role !== 'patient' && <section className="space-y-1">
          <h4 className={heading}>Patient details</h4>
          {patient ? <>
            <p className="font-semibold">{patient.firstName} {patient.lastName}</p>
            {patient.phone && <a className={link} href={'tel:' + patient.phone}>{patient.phone}</a>}
            {patient.email && <p>{patient.email}</p>}
            {!patient.phone && patient.email && <p className="text-muted">No phone number provided.</p>}
          </> : <p>Patient account unavailable.</p>}
        </section>}
        {address && <section>
          <h4 className={heading}>Visit location</h4>
          <p>{[address.line1, address.line2, address.city, address.region, address.country].filter(Boolean).join(', ')}</p>
          {mapped && <>
            <p className="my-1 text-muted">{lat}, {lng}</p>
            <a className={actionStyle + ' mt-2'} href={`https://www.google.com/maps?q=${lat},${lng}`} target="_blank" rel="noopener noreferrer">
              <MapPinIcon className="size-4 shrink-0" />
              Open in Google Maps
            </a>
          </>}
        </section>}
      </div>
      {role !== 'admin' && address && <section className="rounded-xl border border-line bg-paper p-4">
        <h4 className={heading}>Notes for the provider</h4>
        <p className="whitespace-pre-wrap leading-relaxed">{patientNotes?.trim() || 'No notes provided.'}</p>
      </section>}
      <div className="border-t border-line pt-4">
        <h4 className={heading}>Booking reference</h4>
        <p>{bookingNumber}</p>
      </div>
      <h4 className={heading}>Status timeline</h4>
      <ol className="space-y-1">
        {statusHistory.map((event, index) => <li key={index}>
          {humanize(event.status)} · {new Date(event.at).toLocaleString()} {event.reason && '— ' + event.reason}
        </li>)}
      </ol>
    </div>
  );
}

const labels = { accept: 'Accept', reject: 'Reject', cancel: 'Cancel visit', complete: 'Mark complete' };

function Visit({ booking, role, refresh }: { booking: Booking; role: UserRole; refresh: () => void }) {
  const { showBanner, showError } = useBanner();
  const [details, expand] = useState(false);
  const [action, choose] = useState<BookingAction | null>(null);
  const [busy, setBusy] = useState(false);
  const { status, patient, provider, serviceSnapshot, pricing } = booking;
  const start = new Date(booking.scheduledStart);
  const end = new Date(booking.scheduledEnd);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);
  const expired = status === 'pending' && start.getTime() <= now;
  const actions: BookingAction[] = [];
  if (role === 'provider' && status === 'pending' && !expired) {
    actions.push('accept', 'reject');
  }
  if (role === 'provider' && ['confirmed', 'in_progress'].includes(status) && end.getTime() <= now) {
    actions.push('complete');
  }
  if (status === 'confirmed' || (status === 'pending' && !expired && role !== 'provider')) actions.push('cancel');

  return (
    <Card className="space-y-4 wrap-anywhere">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl">{serviceSnapshot.name}</h3>
        <Chip tone={status === 'pending' ? 'gold' : ['rejected', 'cancelled', 'no_show'].includes(status) ? 'burgundy' : 'green'}>
          {expired ? 'Expired' : humanize(status)}
        </Chip>
      </div>
      <p className="font-semibold text-forest">
        {start.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Addis_Ababa' })} EAT · {formatDuration(serviceSnapshot.durationMinutes)} · {formatMoney(pricing.total, pricing.currency)}
      </p>
      <div className="text-sm text-muted">
        {role !== 'patient' && patient && <p>Patient · {patient.firstName} {patient.lastName}</p>}
        {role !== 'provider' && provider?.user && <p>Provider · {provider.user.firstName} {provider.user.lastName}</p>}
        {expired && <p>The requested start time has passed.</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button className={actionStyle + ' group aria-expanded:bg-[#F6F0E6]'} aria-expanded={details} onClick={() => expand(!details)}>
          {details ? 'Hide details' : 'View details'}
          <ChevronDownIcon className="size-4 motion-safe:transition-transform group-aria-expanded:rotate-180" />
        </button>
        {!action && actions.map(key => <Button key={key} variant={key === 'cancel' || key === 'reject' ? 'ghost' : 'primary'}
          onClick={() => choose(key)}>{labels[key]}</Button>)}
      </div>
      {details && <VisitDetails key={String(expired)} id={booking._id} role={role} />}
      {action && actions.includes(action) && <form className="space-y-3 rounded-xl bg-gold-tint p-4" onSubmit={async e => {
        e.preventDefault();
        const reason = new FormData(e.currentTarget).get('reason');
        setBusy(true);
        try {
          await updateBooking(booking._id, action, reason?.toString());
          showBanner({ variant: 'success', title: 'Booking updated' });
          refresh();
        } catch (error) {
          showError(error, 'Could not update booking');
          setBusy(false);
        }
      }}>
        <p className="font-semibold">{labels[action]} · {serviceSnapshot.name}?</p>
        {(action === 'cancel' || action === 'reject') && <label className="block text-sm">
          Reason shared with everyone on this booking (optional)
          <textarea name="reason" maxLength={500} className="mt-2 w-full rounded-xl bg-paper p-3" />
        </label>}
        <div className="flex flex-wrap gap-3">
          <Button disabled={busy} type="submit">{busy ? 'Saving…' : 'Confirm'}</Button>
          <Button disabled={busy} variant="ghost" onClick={() => choose(null)}>Go back</Button>
        </div>
      </form>}
    </Card>
  );
}

type View = 'active' | 'history';

function Visits({ role, page, view, change }: {
  role: UserRole; page: number; view: View; change: (page: number) => void;
}) {
  const { state, reload } = useApiQuery<{ bookings: Booking[] }>('/bookings', { view, page, limit: 5 });
  if (state.status === 'loading') return <LoadingCard label="Loading bookings" />;
  if (state.status === 'error') return <ErrorCard title="Could not load bookings" error={state.error} onRetry={reload} />;
  const { bookings } = state.data;
  const pages = state.meta?.totalPages ?? 1;
  return (
    <>
      {!bookings.length && <Card>
        {view === 'active' ? 'No active visits.' : 'No past visits.'}
        {role === 'patient' && <Link className="ml-2 font-semibold text-forest underline" to="/services">Browse services</Link>}
      </Card>}
      {bookings.map(booking => <Visit key={booking._id} booking={booking} role={role}
        refresh={() => page > 1 && bookings.length === 1 ? change(page - 1) : reload()} />)}
      {(page > 1 || pages > 1) && <nav aria-label="Booking pages" className="flex justify-between">
        <Button variant="ghost" disabled={page === 1} onClick={() => change(page - 1)}>Previous</Button>
        <Button disabled={page >= pages} onClick={() => change(page + 1)}>Next</Button>
      </nav>}
    </>
  );
}

export function BookingsPanel({ role }: { role: UserRole }) {
  const [view, setView] = useState<View>('active');
  const [page, setPage] = useState(1);
  return (
    <section id="bookings" className="mb-8 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto basis-full text-2xl sm:basis-auto">Bookings</h2>
        {(['active', 'history'] as const).map(key => <Button key={key} aria-pressed={view === key}
          variant={view === key ? 'primary' : 'ghost'} onClick={() => { setPage(1); setView(key); }}>{humanize(key)}</Button>)}
      </div>
      <Visits key={view + '-' + page} role={role} view={view} page={page} change={setPage} />
    </section>
  );
}
