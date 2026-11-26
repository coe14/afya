import { DevChecks } from '../components/dev/DevChecks';
import { useAuth } from '../hooks/useAuth';

export function DashboardPage() {
  const { user } = useAuth();

  return (
    <div>
      <header className="mb-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-gold-ink">Overview</p>
        <h1 className="text-[38px] leading-[1.15]">Dashboard</h1>
        <p className="mt-2 text-base text-muted">Welcome back{user ? `, ${user.firstName}` : ''}.</p>
      </header>

      <DevChecks />
    </div>
  );
}
