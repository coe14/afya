import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import type { DirectoryProvider } from '../../types/provider';
import { humanize } from '../../utils/format';

export function ProviderCard({ provider, onView }: {
  provider: DirectoryProvider;
  onView: () => void;
}) {
  const { name, profession, city, status, specialties, yearsOfExperience: years } = provider;
  const initials = name.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return (
    <Card className="flex min-w-0 flex-col gap-4 wrap-anywhere">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span aria-hidden="true" className="grid size-14 place-items-center rounded-full bg-forest font-serif text-xl text-cream">
          {initials}
        </span>
        <Chip tone={status === 'approved' ? 'green' : status === 'rejected' ? 'burgundy' : 'gold'}>
          {status === 'approved' ? 'Verified' : humanize(status)}
        </Chip>
      </div>
      <div>
        <h2 className="text-2xl leading-tight">{name}</h2>
        <p className="mt-1 font-semibold text-gold-ink">{humanize(profession)}{city && ' · ' + city}</p>
      </div>
      {provider.headline && <p className="line-clamp-2 text-muted">{provider.headline}</p>}
      <div className="flex flex-wrap gap-2">
        {years != null && <Chip>{years} {years === 1 ? 'year' : 'years'} of experience</Chip>}
        {specialties.slice(0, 3).map((s) => <Chip key={s}>{humanize(s)}</Chip>)}
      </div>
      <div className="mt-auto border-t border-line pt-4">
        <Button className="w-full" onClick={onView} aria-label={'View details for ' + name}>View Details</Button>
      </div>
    </Card>
  );
}
