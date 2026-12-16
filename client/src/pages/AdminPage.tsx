import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { ProviderReviewPanel } from '../features/admin/ProviderReviewPanel';
import { ServiceManagement } from '../features/admin/ServiceManagement';
import type { Verification } from '../features/dashboard/useVerification';

export function AdminPage() {
  const { verification } = useOutletContext<{ verification: Verification }>();
  const [services, setServices] = useState(false);
  const [queueVersion, setQueueVersion] = useState(0);
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-forest p-7 text-cream">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-gold-soft">Afya Homecare</p>
          <h1 className="text-[36px] leading-tight text-cream">Administration</h1>
        </div>
        <button className="rounded-xl bg-cream px-4 py-3 text-sm font-semibold text-forest"
          onClick={() => {
            setServices(false);
            setQueueVersion((version) => version + 1);
            verification.pending.reload();
          }}>
          {verification.message}
        </button>
      </header>
      <div className="flex flex-wrap gap-3" role="group" aria-label="Admin sections">
        <Button aria-pressed={!services} variant={services ? 'ghost' : 'primary'} onClick={() => setServices(false)}>Provider verification</Button>
        <Button aria-pressed={services} variant={services ? 'primary' : 'ghost'} onClick={() => setServices(true)}>Manage services</Button>
      </div>
      {services ? <ServiceManagement /> : <ProviderReviewPanel key={queueVersion} refreshCounts={verification.pending.reload} />}
    </div>
  );
}
