import { api } from './apiClient';
import type { Service } from '../types/service';

// The API paginates by category but has no text search. Search the complete catalog.
export async function loadCatalog(signal: AbortSignal) {
  const services: Service[] = [];
  let page = 1;
  let pages = 1;
  do {
    const result = await api.get<{ services: Service[] }>('/services', {
      auth: false, signal, query: { page, limit: 100 },
    });
    services.push(...result.data.services);
    pages = result.meta?.totalPages ?? 1;
    page++;
  } while (page <= pages);
  return services;
}
