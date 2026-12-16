import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { humanize } from '../../utils/format';

export const defaults = { search: '', specialty: '', status: '' };
export type Filters = typeof defaults;

export function ProviderFilters({ admin, specialties, onApply }: {
  admin: boolean;
  specialties: string[];
  onApply: (filters: Filters) => void;
}) {
  const [filters, setFilters] = useState(defaults);
  const field = 'h-11 min-w-0 rounded-xl border border-line bg-paper px-3';
  function apply(next: Filters) {
    setFilters(next);
    onApply(next);
  }

  return (
    <form role="search" className="flex flex-wrap items-center gap-3"
      onSubmit={(event) => { event.preventDefault(); apply(filters); }}>
      <input type="search" aria-label="Search providers" maxLength={100}
        className={field + ' w-full sm:flex-[2_1_16rem]'} placeholder="Name, profession or city"
        value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
      <select aria-label="Specialty" className={field + ' flex-[1_1_11rem]'}
        value={filters.specialty} onChange={(e) => apply({ ...filters, specialty: e.target.value })}>
        <option value="">All specialties</option>
        {specialties.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
      </select>
      {admin ? (
        <select aria-label="Verification status" className={field + ' flex-[1_1_11rem]'}
          value={filters.status} onChange={(e) => apply({ ...filters, status: e.target.value, specialty: '' })}>
          <option value="">All review statuses</option>
          <option value="approved">Verified</option>
          <option value="pending">Pending</option>
          <option value="needs_info">Needs information</option>
          <option value="rejected">Rejected</option>
        </select>
      ) : <span className="text-sm font-semibold text-green-ink">Verified only</span>}
      <Button type="submit">Search</Button>
      <button type="button" className="p-2 font-semibold text-forest underline" onClick={() => apply(defaults)}>Reset</button>
    </form>
  );
}
