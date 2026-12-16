import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useBanner } from '../../hooks/useBanner';
import { api } from '../../lib/apiClient';
import type { Service } from '../../types/service';
import { formatDuration, formatMoney, humanize } from '../../utils/format';
import { ErrorCard, LoadingCard } from '../dashboard/CardState';
import { AdminDialog, Pager } from './AdminControls';
import { ServiceForm } from './ServiceForm';

export function ServiceManagement() {
  const [page, setPage] = useState(1);
  return <Catalog key={page} page={page} change={setPage} />;
}

function Catalog({ page, change }: { page: number; change: (page: number) => void }) {
  const { state, reload } = useApiQuery<{ services: Service[] }>('/admin/services', { page, limit: 8 });
  const [editing, edit] = useState<Service | 'new' | null>(null);
  const [target, toggle] = useState<Service | null>(null);
  const { showBanner } = useBanner();
  if (state.status === 'loading') return <LoadingCard label="Loading catalog" />;
  if (state.status === 'error') return <ErrorCard title="Could not load catalog" error={state.error} onRetry={reload} />;
  function saved(title: string) {
    toggle(null);
    edit(null);
    reload();
    showBanner({ variant: 'success', title });
  }
  const action = target?.isActive ? 'Deactivate' : 'Activate';
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">Service catalog · {state.meta?.total ?? state.data.services.length}</h2>
        <Button onClick={() => edit('new')}>New service</Button>
      </div>
      {!state.data.services.length && <Card>No services yet. Create a service to start your catalog.</Card>}
      {state.data.services.map((s) => (
        <Card key={s._id} className="flex flex-wrap items-center gap-5">
          <div className="min-w-0 flex-[1_1_16rem] space-y-2 wrap-anywhere">
            <Chip tone={s.isActive ? 'green' : 'gold'}>{s.isActive ? 'Active' : 'Inactive'}</Chip>
            <h3 className="text-xl">{s.name}</h3>
            <p className="text-sm text-muted">{humanize(s.category)} · {formatDuration(s.defaultDurationMinutes)}</p>
            <p className="font-semibold text-forest">{formatMoney(s.basePrice.amount, s.basePrice.currency)}
              {s.pricingModel === 'hourly' ? ' per hour' : ' per visit'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => edit(s)}>Edit</Button>
            <Button variant="ghost" onClick={() => toggle(s)}>{s.isActive ? 'Deactivate' : 'Activate'}</Button>
          </div>
        </Card>
      ))}
      <Pager page={page} pages={state.meta?.totalPages ?? 1} change={change} />
      {editing && <ServiceForm service={editing === 'new' ? undefined : editing} close={() => edit(null)}
        saved={() => saved(editing === 'new' ? 'Service created' : 'Service updated')} />}
      {target && <AdminDialog title={action + ' ' + target.name + '?'} action={action} close={() => toggle(null)}
        submit={async () => {
          await api.patch('/admin/services/' + target._id, { isActive: !target.isActive });
          saved(target.isActive ? 'Service deactivated' : 'Service activated');
        }}>
        <p>{target.isActive ? 'This service will be hidden from the public catalog.' : 'This service will appear in the public catalog.'}</p>
      </AdminDialog>}
    </section>
  );
}
