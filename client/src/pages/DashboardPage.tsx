import { DevChecks } from '../components/dev/DevChecks';
<<<<<<< HEAD
import { PendingProvidersCard } from '../features/dashboard/PendingProvidersCard';
import { ProviderVerificationCard } from '../features/dashboard/ProviderVerificationCard';
import { ServiceHighlights } from '../features/dashboard/ServiceHighlights';
import { useAuth } from '../hooks/useAuth';
import type { UserRole } from '../types/auth';

const SUBTITLES: Record<UserRole, string> = {
  admin: 'Service catalog and provider verification at a glance.',
  provider: 'Your verification status and the services you can offer.',
  patient: 'Browse the services available for care at home.',
};
=======
import { useAuth } from '../hooks/useAuth';
>>>>>>> d4649dd (feat(client): add Login, Dashboard, routes, and app entry)

export function DashboardPage() {
  const { user } = useAuth();

<<<<<<< HEAD
  if (!user) return null;

=======
>>>>>>> d4649dd (feat(client): add Login, Dashboard, routes, and app entry)
  return (
    <div>
      <header className="mb-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-gold-ink">Overview</p>
        <h1 className="text-[38px] leading-[1.15]">Dashboard</h1>
<<<<<<< HEAD
        <p className="mt-2 text-base text-muted">
          Welcome back, {user.firstName}. {SUBTITLES[user.role]}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <ServiceHighlights count={user.role === 'patient' ? 2 : 1} />
        {user.role === 'provider' && <ProviderVerificationCard />}
        {user.role === 'admin' && <PendingProvidersCard />}
      </div>

      {/* Temporary test buttons: only in development builds. Delete when no longer needed. */}
      {import.meta.env.DEV && (
        <div className="mt-10">
          <DevChecks />
        </div>
      )}
=======
        <p className="mt-2 text-base text-muted">Welcome back{user ? `, ${user.firstName}` : ''}.</p>
      </header>

      <DevChecks />
>>>>>>> d4649dd (feat(client): add Login, Dashboard, routes, and app entry)
    </div>
  );
}
