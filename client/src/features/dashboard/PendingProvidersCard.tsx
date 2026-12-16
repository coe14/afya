import { Card } from '../../components/ui/Card';
import { ErrorCard, LoadingCard } from './CardState';
import { Chip } from '../../components/ui/Chip';
import { formatDate, getInitials, humanize } from '../../utils/format';
import type { Verification } from './useVerification';

export function PendingProvidersCard({ pending, query }: { pending: Verification['pending']; query: string }) {
  const { state, reload } = pending;
  if (state.status === 'loading') return <LoadingCard label="Loading pending providers" />;
  if (state.status === 'error') return <ErrorCard error={state.error} title="Could not load pending providers" onRetry={reload} />;

  const providers = state.data.providers.filter(({ user, profession, license }) =>
    [user?.firstName, user?.lastName, humanize(profession), license.number].join(" ").toLowerCase().includes(query)
  );
  const total = state.meta?.total ?? state.data.providers.length;

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-sans text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">Provider verification</h2>
        <Chip tone={total > 0 ? 'gold' : 'green'} className="ml-auto">
          {total > 0 ? `${total} pending` : 'All caught up'}
        </Chip>
      </div>

      {total === 0 ? (
        <p className="mt-6 text-[15px] leading-relaxed text-muted">No providers are waiting for verification.</p>
      ) : !providers.length ? (
        <p className="mt-6 text-muted">No matching providers in this preview.</p>
      ) : (
        <>
          <p className="mt-6 rounded-xl border border-gold-line bg-gold-tint px-4 py-3 text-sm text-gold-dark">
            Providers are waiting for verification. The oldest requests are listed first.
          </p>

          <ul className="mt-2 divide-y divide-line">
            {providers.map((provider) => {
              const name = provider.user ? `${provider.user.firstName} ${provider.user.lastName}` : 'Unknown user';
              return (
                <li key={provider._id} className="flex items-center gap-4 py-4">
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 flex-none items-center justify-center rounded-full border border-gold-line bg-gold-tint font-serif text-base font-semibold text-gold-ink"
                  >
                    {provider.user ? getInitials(provider.user.firstName, provider.user.lastName) : '?'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">{name}</p>
                    <p className="truncate text-sm text-muted">
                      {humanize(provider.profession)} · License {provider.license.number}
                    </p>
                  </div>
                  <p className="flex-none text-right text-sm text-muted">{formatDate(provider.createdAt)}</p>
                </li>
              );
            })}
          </ul>

          {total > providers.length && (
            <p className="mt-2 text-sm text-muted">
              Showing {providers.length} of {total}.
            </p>
          )}
        </>
      )}
    </Card>
  );
}
