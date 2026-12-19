import { useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ErrorCard, LoadingCard } from '../features/dashboard/CardState';
import { ProviderCard } from '../features/providers/ProviderCard';
import { ProviderDetails } from '../features/providers/ProviderDetails';
import { defaults } from '../features/providers/filters';
import { ProviderFilters } from '../features/providers/ProviderFilters';
import type { QueryState } from '../hooks/useApiQuery';
import { useAuth } from '../hooks/useAuth';
import { api } from '../lib/apiClient';
import type { DirectoryProvider } from '../types/provider';

type Directory = { providers: DirectoryProvider[]; specialties: string[] };

export function ProvidersPage() {
  const { user } = useAuth();
  const admin = user?.role === 'admin';
  const [params] = useSearchParams();
  const search = (params.get('city') ?? '').slice(0, 100);
  const [query, setQuery] = useState({ ...defaults, search, page: 1 });
  const [state, setState] = useState<QueryState<Directory>>({ status: 'loading' });
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [selected, setSelected] = useState<DirectoryProvider | null>(null);

  function load(next: typeof query) {
    setState({ status: 'loading' });
    setQuery({ ...next });
  }

  useEffect(() => {
    const controller = new AbortController();
    api.get<Directory>('/providers', { query, signal: controller.signal })
      .then(({ data, meta }) => {
        if (controller.signal.aborted) return;
        setSpecialties(data.specialties);
        setState({ status: 'success', data, meta });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setState({ status: 'error', error });
      });
    return () => controller.abort();
  }, [query]);

  const meta = state.status === 'success' ? state.meta : undefined;
  return (
    <div className="space-y-6">
      <header>
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-gold-ink">Care at home</p>
        <h1 className="text-[38px] leading-tight">Providers</h1>
        <p className="mt-2 text-muted">{admin
          ? 'Browse provider profiles by specialty and verification status.'
          : 'Find verified professionals accepting home visits in your area.'}</p>
      </header>
      <ProviderFilters initialSearch={search} admin={admin} specialties={specialties}
        onApply={(filters) => load({ ...filters, page: 1 })} />
      {state.status === 'loading' && <LoadingCard label="Loading providers" />}
      {state.status === 'error' && <ErrorCard title="Could not load providers" error={state.error} onRetry={() => load(query)} />}
      {state.status === 'success' && <>
        <p role="status" className="text-sm text-muted">
          {meta?.total ?? state.data.providers.length} {meta?.total === 1 ? 'provider' : 'providers'}
          {meta && meta.totalPages > 1 && ` · Page ${query.page} of ${meta.totalPages}`}
        </p>
        {!state.data.providers.length && <Card>
          {query.search || query.specialty || query.status
            ? 'No matching providers. Try a different search or reset the filters.'
            : 'No providers are available right now. Please check back later.'}
        </Card>}
        <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
          {state.data.providers.map((provider) => (
            <ProviderCard key={provider._id} provider={provider} onView={() => setSelected(provider)} />
          ))}
        </div>
        {meta && (meta.totalPages > 1 || query.page > 1) && (
          <nav aria-label="Provider pages" className="flex justify-between">
            <Button variant="ghost" disabled={query.page <= 1}
              onClick={() => load({ ...query, page: query.page - 1 })}>Previous</Button>
            <Button disabled={query.page >= meta.totalPages}
              onClick={() => load({ ...query, page: query.page + 1 })}>Next</Button>
          </nav>
        )}
      </>}
      {selected && <ProviderDetails provider={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
