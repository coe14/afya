import { useRef, useState } from 'react';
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
  const dialog = useRef<HTMLDialogElement>(null);
  const [review, setReview] = useState('');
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
          <Button onClick={() => dialog.current?.showModal()}>Book Service</Button>
        </div>
      </div>
      <dialog ref={dialog} aria-labelledby={service._id} onClose={() => setReview('')}
        className="m-auto w-[min(92vw,30rem)] rounded-2xl bg-paper p-7 text-ink backdrop:bg-forest/60">
        <h2 id={service._id} className="text-2xl">{service.name}</h2>
        <p className="my-3 text-muted wrap-anywhere">{service.description}</p>
        <p className="font-semibold">{price} {unit} · {duration}</p>
        {service.requiresPrescription && <p>Prescription required</p>}
        <p className="my-5 rounded-xl bg-gold-tint p-3 text-sm text-gold-dark">
          Preview only. Online booking is unavailable. No visit will be scheduled.
        </p>
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          const input = event.currentTarget.elements.namedItem('visit') as HTMLInputElement;
          const date = new Date(input.value);
          if (date.getTime() <= Date.now()) {
            input.setCustomValidity('Choose a future date and time.');
            input.reportValidity();
            return;
          }
          setReview(date.toLocaleString());
        }}>
          <label className={review ? 'hidden' : 'block'}>Preferred visit time (local)
            <input type="datetime-local" name="visit" required disabled={!!review}
              onChange={(e) => e.target.setCustomValidity('')}
              className="mt-2 block w-full min-w-0 rounded-lg border border-line p-3" />
          </label>
          <p role="status">{review && 'Preferred visit: ' + review}</p>
          <div className="flex flex-wrap gap-3">
            {review ? <Button key="edit" onClick={() => setReview('')}>Edit time</Button>
              : <Button key="review" type="submit">Review visit</Button>}
            <Button variant="ghost" onClick={() => dialog.current?.close()}>Close</Button>
          </div>
        </form>
      </dialog>
    </article>
  );
}
