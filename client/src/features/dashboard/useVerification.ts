import { useApiQuery } from '../../hooks/useApiQuery';
import { ApiRequestError } from '../../lib/apiError';
import type { UserRole } from '../../types/auth';
import type { AdminProviderListItem, ProviderProfile } from '../../types/provider';

export function useVerification(role?: UserRole) {
  const pending = useApiQuery<{ providers: AdminProviderListItem[] }>(
    role === 'admin' ? '/admin/providers' : null, { status: 'pending', limit: 5 }
  );
  const profile = useApiQuery<{ provider: ProviderProfile }>(role === 'provider' ? '/providers/me' : null);
  const state = role === 'admin' ? pending.state : profile.state;
  let message = 'No pending verification alerts.';
  let attention = false;
  if (role === 'admin' || role === 'provider') {
    if (state.status === 'loading') message = 'Checking verification…';
    else if (state.status === 'error') {
      message = role === 'provider' && state.error instanceof ApiRequestError && state.error.status === 404
        ? 'Verification not started.' : 'Could not load verification alerts.';
    } else if ('providers' in state.data) {
      const count = state.meta?.total ?? state.data.providers.length;
      attention = count > 0;
      message = count ? `${count} pending verification request${count === 1 ? '' : 's'}` : 'All requests reviewed.';
    } else {
      const status = state.data.provider.verification.status;
      attention = status !== 'approved';
      message = {
        pending: 'Your verification is pending.',
        needs_info: 'More information requested.',
        approved: 'Your profile is approved.',
        rejected: 'Your profile was not approved.',
      }[status];
    }
  }
  return { profile, pending, message, attention };
}

export type Verification = ReturnType<typeof useVerification>;
