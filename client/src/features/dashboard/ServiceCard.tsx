import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { Detail } from '../../components/ui/Detail';
import { cn } from '../../lib/cn';
import { formatDuration, formatMoney, humanize } from '../../utils/format';
import type { Service } from '../../types/service';

export function ServiceCard({ service }: { service: Service }) {
  const unit = service.pricingModel === 'hourly' ? 'per hour' : 'per visit';
  const professions = service.allowedProfessions.length > 0 ? service.allowedProfessions.map(humanize).join(', ') : 'Any';

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone="green">{humanize(service.category)}</Chip>
        <Chip>{humanize(service.pricingModel)}</Chip>
        <span className={cn('ml-auto inline-flex items-center gap-2 text-[13px] font-semibold', service.isActive ? 'text-green-ink' : 'text-muted')}>
          <span aria-hidden="true" className={cn('h-2 w-2 rounded-full', service.isActive ? 'bg-[#2e7d4f]' : 'bg-muted')} />
          {service.isActive ? 'Active' : 'Inactive'}
        </span>
      </div>

      <h2 className="mt-5 text-[28px] leading-tight">{service.name}</h2>
      <p className="mt-2.5 line-clamp-3 text-[15px] leading-[1.65] text-muted">{service.description}</p>

      <div className="mt-6 flex flex-wrap items-baseline gap-2.5 border-y border-line py-5">
        <span className="font-serif text-[34px] font-semibold">{formatMoney(service.basePrice.amount, service.basePrice.currency)}</span>
        <span className="text-[15px] text-muted">{unit}</span>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5">
        <Detail label="Category" value={humanize(service.category)} />
        <Detail label={service.pricingModel === 'hourly' ? 'Minimum duration' : 'Duration'} value={formatDuration(service.defaultDurationMinutes)} />
        <Detail label="Allowed professions" value={professions} />
        <Detail label="Prescription" value={service.requiresPrescription ? 'Required' : 'Not required'} />
      </dl>
    </Card>
  );
}
