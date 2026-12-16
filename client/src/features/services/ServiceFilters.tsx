import { SearchIcon } from '../../components/ui/icons';
import { humanize } from '../../utils/format';
import type { Service } from '../../types/service';

export type Filters = { search: string; category: string };
export const emptyFilters = { search: '', category: '' };

export function filterServices(services: Service[], { search, category }: Filters) {
  const terms = search.trim().toLowerCase().split(/\s+/);
  return services.filter((item) => {
    if (category && item.category !== category) return false;
    const text = [item.name, item.description, humanize(item.category), ...item.allowedProfessions.map(humanize)]
      .join(' ').toLowerCase();
    return terms.every((term) => text.includes(term));
  });
}

export function ServiceFilters({ categories, value, onChange }: {
  categories: string[];
  value: Filters;
  onChange: (filters: Filters) => void;
}) {
  return (
    <div role="search" className="flex flex-wrap items-center gap-3">
      <label className="relative min-w-0 basis-full sm:flex-1">
        <SearchIcon className="pointer-events-none absolute left-4 top-3.5 size-5 text-muted" />
        <input type="search" aria-label="Search services" placeholder="Search services or professions"
          className="h-12 w-full rounded-xl border border-line bg-paper pl-12 pr-4"
          value={value.search} onChange={(e) => onChange({ ...value, search: e.target.value })} />
      </label>
      <select aria-label="Service category" className="h-12 max-w-full rounded-xl border border-line bg-paper px-4"
        value={value.category} onChange={(e) => onChange({ ...value, category: e.target.value })}>
        <option value="">All categories</option>
        {categories.map((key) => <option key={key} value={key}>{humanize(key)}</option>)}
      </select>
      <button disabled={!value.search && !value.category} onClick={() => onChange(emptyFilters)}
        className="px-2 py-3 font-semibold text-forest underline disabled:opacity-50">Reset</button>
    </div>
  );
}
