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
