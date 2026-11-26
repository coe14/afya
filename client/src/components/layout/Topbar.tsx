import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../ui/Button';
import { BellIcon, SearchIcon } from '../ui/icons';
import { RoleBadge } from '../ui/RoleBadge';

export function Topbar() {
  const { user, logout } = useAuth();
  const [query, setQuery] = useState('');

  if (!user) return null;

  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();

  return (
    <header className="flex h-18 items-center gap-3 border-b border-line px-5 md:gap-5 md:px-10">
      <div className="relative max-w-[480px] flex-1">
        <SearchIcon className="pointer-events-none absolute left-3.5 top-3 h-5 w-5 text-muted" />
        <input
          type="search"
          aria-label="Search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search services, providers or bookings"
          className="h-11 w-full rounded-xl border border-line bg-paper pl-11 pr-4 text-[15px] text-ink placeholder:text-muted"
        />
      </div>

      <div className="ml-auto flex items-center gap-3 md:gap-4">
        <RoleBadge role={user.role} />
        <button
          type="button"
          aria-label="Notifications"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-paper text-ink hover:bg-cream"
        >
          <BellIcon className="h-[21px] w-[21px]" />
        </button>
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
