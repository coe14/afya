import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useBanner } from '../../hooks/useBanner';
import { updateBooking } from '../../lib/bookingApi';
import type { UserRole } from '../../types/auth';
import type { Booking, BookingAction } from '../../types/booking';
import { formatDuration, formatMoney, humanize } from '../../utils/format';
import { ErrorCard, LoadingCard } from '../dashboard/CardState';

function VisitDetails({ id }: { id: string }) {
  const { state, reload } = useApiQuery<{ booking: Booking }>('/bookings/' + id);
  if (state.status === 'loading') return <LoadingCard label="Loading visit details" />;
  if (state.status === 'error') return <ErrorCard title="Could not load visit" error={state.error} onRetry={reload} />;
  const { address, patientNotes, statusHistory, bookingNumber } = state.data.booking;
  return (
    <div className="space-y-2 rounded-xl bg-cream p-4 text-sm wrap-anywhere">
      <p className="font-semibold">{bookingNumber}</p>
      {address && <p>{address.line1}, {address.city} · {address.location.coordinates.slice().reverse().join(', ')}</p>}
      {patientNotes && <p className="whitespace-pre-line">Visit notes · {patientNotes}</p>}
      <ol className="space-y-1 border-t border-line pt-2">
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
  const actions: BookingAction[] = [];
  if (role === 'provider' && status === 'pending') {
    if (start.getTime() > Date.now()) actions.push('accept');
    actions.push('reject');
  }
  if (role === 'provider' && ['confirmed', 'in_progress'].includes(status) && end.getTime() <= Date.now()) {
    actions.push('complete');
  }
  if (status === 'confirmed' || (status === 'pending' && role !== 'provider')) actions.push('cancel');

  return (
    <Card className="space-y-4 wrap-anywhere">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl">{serviceSnapshot.name}</h3>
        <Chip tone={status === 'pending' ? 'gold' : ['rejected', 'cancelled', 'no_show'].includes(status) ? 'burgundy' : 'green'}>
          {humanize(status)}
        </Chip>
      </div>
      <p className="font-semibold text-forest">
        {start.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })} · {formatDuration(serviceSnapshot.durationMinutes)} · {formatMoney(pricing.total, pricing.currency)}
      </p>
      <div className="text-sm text-muted">
        {role !== 'patient' && patient && <p>Patient · {patient.firstName} {patient.lastName}</p>}
        {role !== 'provider' && provider?.user && <p>Provider · {provider.user.firstName} {provider.user.lastName}</p>}
        {status === 'pending' && start.getTime() <= Date.now() && <p>The requested start time has passed.</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button className="py-2 font-semibold text-forest underline" aria-expanded={details} onClick={() => expand(!details)}>
          {details ? 'Hide details' : 'View details'}
        </button>
        {!action && actions.map(key => <Button key={key} variant={key === 'cancel' || key === 'reject' ? 'ghost' : 'primary'}
          onClick={() => choose(key)}>{labels[key]}</Button>)}
      </div>
      {details && <VisitDetails id={booking._id} />}
      {action && <form className="space-y-3 rounded-xl bg-gold-tint p-4" onSubmit={async e => {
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
  const [version, refresh] = useState(0);
  return (
    <section id="bookings" className="mb-8 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-2xl">Bookings</h2>
        {(['active', 'history'] as const).map(key => <Button key={key} aria-pressed={view === key}
          variant={view === key ? 'primary' : 'ghost'} onClick={() => { setPage(1); setView(key); }}>{humanize(key)}</Button>)}
        <button className="p-2 text-sm font-semibold text-forest underline" onClick={() => refresh(version + 1)}>Refresh</button>
      </div>
      <Visits key={[view, page, version].join('-')} role={role} view={view} page={page} change={setPage} />
    </section>
  );
}
