import { Card } from '../../components/ui/Card';
import { ErrorCard, LoadingCard } from './CardState';
import { Chip, type ChipTone } from '../../components/ui/Chip';
import { Detail } from '../../components/ui/Detail';
import { CheckIcon, ClockIcon, CloseIcon } from '../../components/ui/icons';
import type { Verification } from './useVerification';
import { useAuth } from '../../hooks/useAuth';
import { ApiRequestError } from '../../lib/apiError';
import { cn } from '../../lib/cn';
import { formatDate, getInitials, humanize } from '../../utils/format';
import type { ProviderProfile, VerificationStatus } from '../../types/provider';

const STATUS_LABEL: Record<VerificationStatus, string> = {
  pending: 'Pending review',
  approved: 'Approved',
  rejected: 'Rejected',
  needs_info: 'More information needed',
};

const STATUS_TONE: Record<VerificationStatus, ChipTone> = {
  pending: 'gold',
  approved: 'green',
  rejected: 'burgundy',
  needs_info: 'gold',
};

/* ── The progress timeline ───────────────────────────────── */

type StepState = 'done' | 'current' | 'upcoming' | 'failed';

interface Step {
  label: string;
  description: string;
  state: StepState;
}

function buildSteps(provider: ProviderProfile): Step[] {
  const { status, reviewedAt, rejectionReason } = provider.verification;

  const submitted: Step = { label: 'Profile submitted', description: `License ${provider.license.number} provided`, state: 'done' };
  const decisionPending: Step = { label: 'Decision', description: 'The result will appear here', state: 'upcoming' };
  const reviewed: Step = { label: 'Documents reviewed', description: 'Checked by an administrator', state: 'done' };

  switch (status) {
    case 'pending':
      return [submitted, { label: 'Documents under review', description: 'An administrator will review your documents', state: 'current' }, decisionPending];
    case 'needs_info':
      return [submitted, { label: 'More information requested', description: 'Please update your documents', state: 'current' }, decisionPending];
    case 'approved':
      return [submitted, reviewed, { label: 'Approved', description: reviewedAt ? `Reviewed on ${formatDate(reviewedAt)}` : 'Your profile is approved', state: 'done' }];
    case 'rejected':
      return [submitted, reviewed, { label: 'Not approved', description: rejectionReason ?? 'Your profile was not approved', state: 'failed' }];
  }
}

const DOT_STYLES: Record<StepState, string> = {
  done: 'bg-forest text-white',
  current: 'border-2 border-gold bg-paper text-gold-ink',
  upcoming: 'border border-line bg-paper',
  failed: 'bg-burgundy text-white',
};

function StepDot({ state }: { state: StepState }) {
  return (
    <span aria-hidden="true" className={cn('absolute left-0 top-0 flex h-7 w-7 items-center justify-center rounded-full', DOT_STYLES[state])}>
      {state === 'done' && <CheckIcon className="h-4 w-4" />}
      {state === 'current' && <ClockIcon className="h-4 w-4" />}
      {state === 'failed' && <CloseIcon className="h-4 w-4" />}
    </span>
  );
}

/* ── The card ────────────────────────────────────────────── */

/** Verification status of the signed-in provider (GET /providers/me). */
export function ProviderVerificationCard({ profile, query }: { profile: Verification['profile']; query: string }) {
  const { user } = useAuth();
  const { state, reload } = profile;

  if (state.status === 'loading') return <LoadingCard label="Loading verification status" />;

  if (state.status === 'error') {
    // 404 only means "no profile yet": that is a normal situation, not a failure.
    if (state.error instanceof ApiRequestError && state.error.status === 404) {
      return (
        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-sans text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">Provider verification</h2>
            <Chip className="ml-auto">Not started</Chip>
          </div>
          <p className="mt-6 text-[15px] leading-relaxed text-muted">
            You have not created a provider profile yet. Create one to start the verification process.
          </p>
        </Card>
      );
    }
    return <ErrorCard error={state.error} title="Could not load verification status" onRetry={reload} />;
  }

  const { provider } = state.data;
  const { status } = provider.verification;
  const steps = buildSteps(provider);
  const fullName = user ? `${user.firstName} ${user.lastName}` : 'Provider';
  if (![fullName, humanize(provider.profession), provider.license.number].join(' ').toLowerCase().includes(query)) {
    return <Card>No matching provider profile.</Card>;
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-sans text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">Provider verification</h2>
        <Chip tone={STATUS_TONE[status]} className="ml-auto px-3.5 py-1.5 text-sm">
          {status === 'approved' && <CheckIcon className="h-4 w-4" />}
          {STATUS_LABEL[status]}
        </Chip>
      </div>

      <div className="mt-6 flex items-center gap-4">
        <span
          aria-hidden="true"
          className="flex h-14 w-14 flex-none items-center justify-center rounded-full border border-gold-line bg-gold-tint font-serif text-[19px] font-semibold text-gold-ink"
        >
          {user ? getInitials(user.firstName, user.lastName) : ''}
        </span>
        <div className="min-w-0">
          <p className="truncate font-serif text-[22px] font-semibold leading-tight">{fullName}</p>
          <p className="mt-1 text-[15px] text-muted">{humanize(provider.profession)}</p>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-line py-5">
        <Detail label="License number" value={provider.license.number} />
        <Detail label="Issuing body" value={provider.license.issuingBody} />
      </dl>

      <ol aria-label="Verification progress" className="mt-6">
        {steps.map((step) => (
          <li
            key={step.label}
            className="relative pb-[22px] pl-11 before:absolute before:bottom-0.5 before:left-[13px] before:top-[30px] before:w-0.5 before:bg-gold last:pb-0 last:before:hidden"
          >
            <StepDot state={step.state} />
            <p className="text-[15px] font-semibold">{step.label}</p>
            <p className={cn('mt-0.5 text-sm', step.state === 'failed' ? 'text-burgundy' : 'text-muted')}>{step.description}</p>
          </li>
        ))}
      </ol>
    </Card>
  );
}
