import { paths } from '../routes/paths';
import { Link, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ErrorCard, LoadingCard } from '../features/dashboard/CardState';
import { ServiceCard } from '../features/services/ServiceCard';
import { emptyFilters, filterServices } from '../features/services/filters';
import { ServiceFilters } from '../features/services/ServiceFilters';
import type { QueryState } from '../hooks/useApiQuery';
import { loadCatalog } from '../lib/loadCatalog';
import type { Service } from '../types/service';

const PAGE_SIZE = 6;

export function ServicesPage() {
  const [catalog, setCatalog] = useState<QueryState<Service[]>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [params] = useSearchParams();
  const location = params.get('location')?.trim();
  const [filters, setFilters] = useState({ ...emptyFilters, search: params.get('service') ?? '' });
  const [page, setPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    loadCatalog(controller.signal).then(
      (data) => { if (!controller.signal.aborted) setCatalog({ status: 'success', data }); },
      (error: unknown) => { if (!controller.signal.aborted) setCatalog({ status: 'error', error }); },
    );
    return () => controller.abort();
  }, [attempt]);

  const services = catalog.status === 'success' ? catalog.data : [];
  const categories = [...new Set(services.map((item) => item.category))].sort();
  const matches = filterServices(services, filters);
  const pages = Math.ceil(matches.length / PAGE_SIZE);
  const start = (page - 1) * PAGE_SIZE;

  return (
    <div className="space-y-6">
      <header>
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-gold-ink">Care at home</p>
        <h1 className="text-[38px] leading-tight">Services</h1>
        <p className="mt-2 text-muted">Compare visit lengths and rates, then plan a time for care.</p>
      </header>
      {catalog.status === 'loading' && <LoadingCard label="Loading services" />}
      {catalog.status === 'error' && <ErrorCard title="Could not load services" error={catalog.error}
        onRetry={() => { setCatalog({ status: 'loading' }); setAttempt(attempt + 1); }} />}
      {catalog.status === 'success' && <>
        {location && <p className="text-sm text-muted wrap-anywhere">Services are listed for all areas. <Link className="underline" to={paths.providers + '?city=' + encodeURIComponent(location)}>Search providers in {location}</Link></p>}
        <ServiceFilters categories={categories} value={filters}
          onChange={(next) => { setFilters(next); setPage(1); }} />
        <p role="status" className="text-sm font-medium text-muted">
          {matches.length} {matches.length === 1 ? 'service' : 'services'} · Page {page} of {pages || 1}
        </p>
        {!matches.length && <Card>{services.length ? 'No matches. Try another search or reset your filters.' : 'No services are available yet.'}</Card>}
        <div className={matches.length === 1 ? '' : 'grid gap-5 lg:grid-cols-2'}>
          {matches.slice(start, start + PAGE_SIZE).map((service) =>
            <ServiceCard service={service} key={service._id} wide={matches.length === 1} />)}
        </div>
        {pages > 1 && <nav aria-label="Service pages" className="flex justify-between">
          <Button variant="ghost" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button disabled={page === pages} onClick={() => setPage(page + 1)}>Next</Button>
        </nav>}
      </>}
    </div>
  );
}
