import { BookingDialog } from '../bookings/BookingDialog';
import { useAuth } from '../../hooks/useAuth';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { ImageWithFallback } from '../../components/ui/ImageWithFallback';
import type { Service } from '../../types/service';
import { formatDuration, formatMoney, humanize } from '../../utils/format';

function CareIllustration() {
  return (
    <div aria-hidden="true" className="absolute inset-0 grid place-items-center bg-forest">
      <svg viewBox="0 0 260 160" className="h-40 w-full" fill="none">
        <circle cx="130" cy="80" r="68" fill="#f7f2e7" opacity=".08" />
        <circle cx="130" cy="80" r="55" stroke="#e3c77e" opacity=".45" />
        <g stroke="#f7f2e7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M86 77l44-37 44 37M96 72v43h68V72" />
          <path fill="#e3c77e" stroke="none" d="M130 101l-15-15c-10-12 5-25 15-13 10-12 25 1 15 13z" />
        </g>
      </svg>
    </div>
  );
}

export function ServiceCard({ service, wide }: { service: Service; wide: boolean }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const price = formatMoney(service.basePrice.amount, service.basePrice.currency);
  const unit = service.pricingModel === 'hourly' ? 'per hour' : 'per visit';
  const duration = formatDuration(service.defaultDurationMinutes);

  return (
    <article className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-sm ${wide ? 'lg:flex-row' : ''}`}>
      <div className={`relative min-h-44 ${wide ? 'lg:w-1/3' : ''}`}>
        {service.imageUrl ? <ImageWithFallback src={service.imageUrl} alt=""
          className="absolute inset-0 size-full object-cover" fallback={<CareIllustration />} /> : <CareIllustration />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-4 p-6 wrap-anywhere">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone="green">{humanize(service.category)}</Chip>
          <Chip>{duration}</Chip>
          {service.requiresPrescription && <Chip tone="gold">Prescription required</Chip>}
        </div>
        <h2 className="text-[28px] leading-tight">{service.name}</h2>
        <p className="line-clamp-3 leading-relaxed text-muted">{service.description}</p>
        <div className="mt-auto flex w-full flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
          <p><strong className="block font-serif text-2xl text-forest">{price}</strong>
            <span className="text-sm text-muted">{unit}</span></p>
          {user?.role === 'patient' && <Button onClick={() => setOpen(true)}>Book Service</Button>}
        </div>
      </div>
      {open && <BookingDialog service={service._id} close={() => setOpen(false)} />}
    </article>
  );
}
