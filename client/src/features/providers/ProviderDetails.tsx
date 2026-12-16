import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { paths } from '../../routes/paths';
import type { DirectoryProvider } from '../../types/provider';
import { humanize } from '../../utils/format';

export function ProviderDetails({ provider, onClose }: { provider: DirectoryProvider; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const accepting = provider.status === 'approved' && provider.isAcceptingBookings;
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="provider-name"
      className="m-auto w-[min(92vw,32rem)] space-y-4 rounded-2xl bg-paper p-7 wrap-anywhere text-ink backdrop:bg-forest/60">
      <p className="text-sm font-semibold text-gold-ink">{humanize(provider.profession)} · {provider.city || 'Location unavailable'}</p>
      <h2 id="provider-name" className="text-3xl">{provider.name}</h2>
      {provider.headline && <p className="font-semibold">{provider.headline}</p>}
      {provider.bio && <p className="whitespace-pre-line text-muted">{provider.bio}</p>}
      {provider.specialties.length > 0 && <p>Specialties: {provider.specialties.map(humanize).join(', ')}</p>}
      <p className="rounded-xl bg-cream p-4">{accepting
        ? 'Accepting bookings. You can preview a visit in Services. Provider selection is unavailable.'
        : 'Currently unavailable for booking.'}</p>
      <div className="flex flex-wrap items-center gap-4">
        {accepting && <Link className="font-semibold text-forest underline" to={paths.services}>Browse services</Link>}
        <Button variant="ghost" className="ml-auto" onClick={() => ref.current?.close()}>Close</Button>
      </div>
    </dialog>
  );
}
