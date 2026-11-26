import type { UserRole } from '../../types/auth';

const LABELS: Record<UserRole, string> = {
  patient: 'Patient',
  provider: 'Provider',
  admin: 'Admin',
};

export function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span className="inline-flex items-center rounded-full border border-gold-line bg-gold-tint px-3 py-1 text-xs font-semibold uppercase tracking-[0.06em] text-gold-ink">
      {LABELS[role]}
    </span>
  );
}
