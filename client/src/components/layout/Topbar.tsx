import { Link } from 'react-router-dom';
import { paths } from '../../routes/paths';
import type { Verification } from '../../features/dashboard/useVerification';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../ui/Button';
import { BellIcon, SearchIcon } from '../ui/icons';
import { RoleBadge } from '../ui/RoleBadge';

export function Topbar({ search, verification }: {
  search?: { query: string; setQuery: (value: string) => void };
  verification: Verification;
}) {
  const { user, logout } = useAuth();

  if (!user) return null;

  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();

  return (
    <header className="flex flex-wrap py-3 items-center gap-3 border-b border-line px-5 md:gap-5 md:px-10">
      {search && <div className="relative order-last w-full sm:order-first sm:max-w-[480px] sm:flex-1">
        <SearchIcon className="pointer-events-none absolute left-3.5 top-3 h-5 w-5 text-muted" />
        <input
          type="search"
          aria-label="Search"
          value={search.query}
          onChange={(event) => search.setQuery(event.target.value)}
          placeholder="Filter dashboard preview"
          className="h-11 w-full rounded-xl border border-line bg-paper pl-11 pr-4 text-[15px] text-ink placeholder:text-muted"
        />
      </div>}

      <div className="ml-auto flex items-center gap-3 md:gap-4">
        <RoleBadge role={user.role} />
        <button
          type="button"
          popoverTarget="verification-alerts"
          aria-label={verification.attention ? 'Notifications, verification pending' : 'Notifications'}
          className="relative flex h-11 w-11 items-center justify-center rounded-full border border-line bg-paper text-ink hover:bg-cream"
        >
          <BellIcon className="h-[21px] w-[21px]" />
          {verification.attention && <span className="absolute right-1 top-1 size-2.5 rounded-full bg-gold" />}
        </button>
        <section id="verification-alerts" popover="auto" aria-label="Verification alerts"
          className="fixed inset-auto right-4 top-20 m-0 w-80 max-w-[92vw] rounded-2xl border border-line bg-paper p-5 text-ink shadow-xl md:right-10">
          <h2 className="text-xl">Notifications</h2>
          <p className="mt-2 text-sm text-muted">{verification.message}</p>
          {verification.attention && (
            <Link className="mt-3 block text-sm font-semibold text-forest underline"
              to={paths.dashboard + '#verification'}
              onClick={(event: React.MouseEvent<HTMLAnchorElement>) => {
                event.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover();
                search?.setQuery('');
                requestAnimationFrame(() => document.getElementById('verification')?.scrollIntoView());
              }}>
              View verification details
            </Link>
          )}
        </section>
        <span
          aria-hidden="true"
          className="hidden h-10 w-10 items-center justify-center rounded-full bg-forest text-sm font-semibold text-cream sm:flex"
        >
          {initials}
        </span>
        <Button variant="ghost" className="min-h-10 px-4" onClick={() => void logout()}>
          Sign out
        </Button>
      </div>
    </header>
  );
}
