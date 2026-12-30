import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useBanner } from '../../hooks/useBanner';
import { api } from '../../lib/apiClient';
import type { AdminProviderListItem, VerificationStatus } from '../../types/provider';
import { formatDate, humanize } from '../../utils/format';
import { ErrorCard, LoadingCard } from '../dashboard/CardState';
import { AdminDialog, Pager } from './AdminControls';

interface Applicant extends AdminProviderListItem {
  qualifications?: { title: string; institution?: string; year?: number }[];
}

const labels = { pending: 'Pending', approved: 'Verified', rejected: 'Rejected', needs_info: 'Needs information' };
const nameOf = ({ user }: Applicant) => user ? user.firstName + ' ' + user.lastName : 'Unavailable account';

function ready(p: Applicant) {
  return p.license.expiresAt && Date.parse(p.license.expiresAt) > Date.now() &&
    [p.license.documentUrl, p.identityDocumentUrl].every(url => url?.toLowerCase().startsWith('https://'));
}

function DocumentLink({ url, label }: { url?: string; label: string }) {
  if (!url || !/^https:\/\//i.test(url)) return <span>{label} unavailable</span>;
  return <a className="font-semibold text-forest underline" href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>;
}

export function ProviderReviewPanel({ refreshCounts }: { refreshCounts: () => void }) {
  const [status, setStatus] = useState<VerificationStatus>('pending');
  const [page, setPage] = useState(1);
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {(Object.keys(labels) as VerificationStatus[]).map((key) => (
          <button key={key} aria-pressed={key === status} onClick={() => { setPage(1); setStatus(key); }}
            className="rounded-full border border-line bg-paper px-4 py-2 text-sm font-semibold aria-pressed:border-gold aria-pressed:bg-gold-tint aria-pressed:text-gold-dark">
            {labels[key]}
          </button>
        ))}
      </div>
      <Queue key={status + page} status={status} page={page} change={setPage} refreshCounts={refreshCounts} />
    </section>
  );
}

function Queue({ status, page, change, refreshCounts }: {
  status: VerificationStatus; page: number; change: (page: number) => void; refreshCounts: () => void;
}) {
  const { state, reload } = useApiQuery<{ providers: Applicant[] }>('/admin/providers', { status, page, limit: 6 });
  const [decision, decide] = useState<{ person: Applicant; approve: boolean } | null>(null);
  const { showBanner } = useBanner();
  if (state.status === 'loading') return <LoadingCard label="Loading providers" />;
  if (state.status === 'error') return <ErrorCard title="Could not load providers" error={state.error} onRetry={reload} />;
  const { providers } = state.data;
  return (
    <>
      <p role="status" className="text-sm text-muted">{labels[status]} · {state.meta?.total ?? providers.length} profiles</p>
      {!providers.length && <Card>No profiles in this review queue.</Card>}
      {providers.map((p) => (
        <Card key={p._id} className="space-y-4 wrap-anywhere">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl">{nameOf(p)}</h2>
            <Chip tone={status === 'approved' ? 'green' : status === 'rejected' ? 'burgundy' : 'gold'}>{labels[status]}</Chip>
          </div>
          <p className="text-sm text-muted">{humanize(p.profession)} · {p.user?.email} · Submitted {formatDate(p.createdAt)}</p>
          <div className="space-y-2 rounded-xl bg-cream p-4 text-sm">
            <p className="font-semibold">License {p.license.number} · {p.license.issuingBody}</p>
            {p.license.expiresAt && <p>Expires {formatDate(p.license.expiresAt)}</p>}
            {p.qualifications?.map((q, i) => <p key={i}>{[q.title, q.institution, q.year].filter(Boolean).join(' · ')}</p>)}
            <div className="flex flex-wrap gap-4">
              <DocumentLink label="License document" url={p.license.documentUrl} />
              <DocumentLink label="Identity document" url={p.identityDocumentUrl} />
            </div>
          </div>
          {p.headline && <p>{p.headline}</p>}
          {p.specialties?.length > 0 && <p>{p.specialties.map(humanize).join(', ')}</p>}
          {p.verification.rejectionReason && <p className="text-burgundy">{p.verification.rejectionReason}</p>}
          {status === 'pending' && !ready(p) && <p className="text-burgundy">A current license and both HTTPS documents are required. Reject with instructions to resubmit.</p>}
          {status === 'pending' && <div className="flex gap-3">
            <Button disabled={!p.user || !ready(p)} onClick={() => decide({ person: p, approve: true })}>Approve</Button>
            <Button variant="ghost" onClick={() => decide({ person: p, approve: false })}>Reject</Button>
          </div>}
        </Card>
      ))}
      <Pager page={page} pages={state.meta?.totalPages ?? 1} change={change} />
      {decision && <AdminDialog title={(decision.approve ? 'Approve ' : 'Reject ') + nameOf(decision.person) + '?'}
        action={decision.approve ? 'Confirm approval' : 'Confirm rejection'} close={() => decide(null)}
        submit={async (data) => {
          await api.patch('/admin/providers/' + decision.person._id + '/verify', decision.approve
            ? { status: 'approved' } : { status: 'rejected', rejectionReason: data.get('reason') });
          decide(null);
          refreshCounts();
          if (page > 1 && providers.length === 1) change(page - 1);
          else reload();
          showBanner({ variant: 'success', title: decision.approve ? 'Provider verified' : 'Application rejected' });
        }}>
        <p>Confirm your review of license {decision.person.license.number}. This decision removes the profile from the pending queue.</p>
        {decision.approve && <label><input required type="checkbox" /> I checked the license, expiry and identity against this applicant.</label>}
        {!decision.approve && <label className="block font-semibold">Reason shared with the provider
          <textarea required name="reason" maxLength={500} rows={4} className="mt-2 block w-full rounded-xl border border-line p-3 font-normal" />
        </label>}
      </AdminDialog>}
    </>
  );
}
