import { CareNotice } from '../../components/ui/CareNotice';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { useApiQuery } from '../../hooks/useApiQuery';
import { requestVisit } from '../../lib/bookingApi';
import { ApiRequestError } from '../../lib/apiError';
import type { Offer } from '../../types/booking';
import { formatDuration, formatMoney } from '../../utils/format';
import { ErrorCard, LoadingCard } from '../dashboard/CardState';

export function BookingDialog({ service, provider, close }: {
  service?: string; provider?: string; close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { state, reload } = useApiQuery<{ options: Offer[] }>('/bookings/options', { service, provider });
  const [index, select] = useState(0);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState('');
  const [error, setError] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [locating, setLocating] = useState(false);
  useEffect(() => { ref.current?.showModal(); }, []);
  const options = state.status === 'success' ? state.data.options : [];
  const offer = options[index];
  const latest = 18 * 60 - (offer?.duration ?? 0);
  const latestTime = [Math.floor(latest / 60), latest % 60].map(n => String(n).padStart(2, '0')).join(':');

  function locate() {
    setError('');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setLat(String(coords.latitude));
      setLng(String(coords.longitude));
      setLocating(false);
    }, () => {
      setLocating(false);
      setError('Location unavailable. Enter your visit coordinates manually.');
    }, { timeout: 10000 });
  }

  return (
    <dialog ref={ref} onClose={close} onCancel={e => { if (busy) e.preventDefault(); }}
      aria-labelledby="visit-title" className="m-auto max-h-[92dvh] w-[min(94vw,36rem)] space-y-4 rounded-2xl bg-paper p-6 text-ink backdrop:bg-forest/60">
      <div className="flex items-center justify-between gap-2">
        <h2 id="visit-title" className="text-2xl">{receipt ? 'Visit requested' : 'Book a home visit'}</h2>
        <Button disabled={busy} variant="ghost" onClick={() => ref.current?.close()}>Close</Button>
      </div>
      <CareNotice />
      {state.status === 'loading' && <LoadingCard label="Finding bookable visits" />}
      {state.status === 'error' && <ErrorCard title="Could not load offers" error={state.error} onRetry={reload} />}
      {state.status === 'success' && !offer && (
        <div role="status" className="space-y-3 rounded-xl bg-cream p-5">
          <p className="font-semibold text-forest">
            {service ? 'No provider is available for this service yet.' : 'This provider has no bookable services right now.'}
          </p>
          <p className="text-sm text-muted">A verified provider must offer the service in ETB and be accepting bookings.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Button variant="ghost" onClick={() => { select(0); reload(); }}>Check again</Button>
            <Link className="font-semibold text-forest underline" to={service ? '/providers' : '/services'}>
              {service ? 'Browse providers' : 'Browse services'}
            </Link>
          </div>
        </div>
      )}
      {receipt && <div role="status" className="space-y-3 rounded-xl bg-green-tint p-5">
        <p>Waiting for provider confirmation.</p><p className="text-sm wrap-anywhere">{receipt}</p>
        <Link to="/dashboard" className="font-semibold underline">View bookings</Link>
      </div>}
      {offer && !receipt && <form onSubmit={async event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const text = (key: string) => String(data.get(key)).trim();
        const start = new Date(text('date') + 'T' + text('time') + '+03:00');
        if (!(start.getTime() > Date.now())) return setError('Choose a future date and time.');
        setBusy(true);
        setError('');
        try {
          const result = await requestVisit(offer, {
            scheduledStart: start.toISOString(), patientNotes: text('notes'),
            address: { line1: text('address'), city: text('city'), latitude: Number(lat), longitude: Number(lng) },
          });
          setReceipt(result.data.booking.bookingNumber);
          ref.current?.scrollTo(0, 0);
        } catch (cause) {
          setError(cause instanceof ApiRequestError ? cause.message : 'Unable to request this visit.');
        } finally { setBusy(false); }
      }}>
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <p className="font-serif text-xl">{service ? offer.title : offer.name}</p>
          <label className="block text-sm font-semibold">{service ? 'Provider' : 'Service'}
            <select value={index} onChange={e => { select(Number(e.target.value)); setError(''); }}
              className="mt-1 block w-full rounded-xl border border-line bg-paper p-3">
              {options.map((o, i) => <option key={o.provider + o.service} value={i}>
                {service ? [o.name, o.city].filter(Boolean).join(' · ') : o.title}
              </option>)}
            </select>
          </label>
          <div className="space-y-1 rounded-xl bg-forest p-4 text-sm text-cream">
            <p className="text-lg font-semibold">{formatMoney(offer.total, 'ETB')} · {formatDuration(offer.duration)}</p>
            <p>{offer.city} · {offer.radius} km service radius{offer.prescription && ' · Prescription required'}</p>
            {offer.weekly.length > 0 && <details><summary>Hours ({offer.timezone})</summary>
              {offer.weekly.map(day => <p key={day.dayOfWeek}>{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][day.dayOfWeek]} {day.slots.map(s => s.start + '–' + s.end).join(', ')}</p>)}
            </details>}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <p className="col-span-full text-sm">Visits must start and finish between 8:00 AM and 6:00 PM in Ethiopia. Latest start for this visit is {latestTime} EAT.</p>
            <TextField required type="date" name="date" label="Visit date" />
            <TextField required type="time" name="time" min="08:00" max={latestTime} label="Time (Ethiopia)" />
            <TextField required name="address" label="Street and house number" maxLength={250} />
            <TextField required name="city" label="Visit city" readOnly value={offer.city} />
          </div>
          <p className="text-sm text-muted">Enter the visit coordinates to check coverage. Use your location only if you are at the visit address.</p>
          {navigator.geolocation && <Button variant="ghost" disabled={locating} onClick={locate}>{locating ? 'Locating…' : 'Use my location'}</Button>}
          <div className="grid grid-cols-2 gap-3">
            <TextField required type="number" step="any" min={-90} max={90} label="Latitude" value={lat} onChange={e => setLat(e.target.value)} />
            <TextField required type="number" step="any" min={-180} max={180} label="Longitude" value={lng} onChange={e => setLng(e.target.value)} />
          </div>
          <label className="block text-sm font-semibold">Notes for the provider (optional)
            <textarea name="notes" rows={3} maxLength={2000} className="mt-1 block w-full rounded-xl border border-line p-3 font-normal" />
          </label>
          {error && <p role="alert" className="text-burgundy">{error}</p>}
          <label className="flex items-start gap-2 text-sm">
            <input required type="checkbox" className="mt-1" />
            I consent to this use of the booking details or have the patient's permission to share them.
          </label>
          <Button className="w-full" disabled={locating} type="submit">{busy ? 'Sending…' : 'Request visit'}</Button>
        </fieldset>
      </form>}
    </dialog>
  );
}
