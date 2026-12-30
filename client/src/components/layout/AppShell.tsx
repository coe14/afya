import { CareNotice } from '../ui/CareNotice';
import { useState } from 'react';
import { useMatch } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useVerification } from '../../features/dashboard/useVerification';
import { paths } from '../../routes/paths';
import { Outlet } from 'react-router-dom';
import { BannerStack } from '../ui/BannerStack';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

/** The frame around every signed-in page: sidebar, top bar, banners, then the page itself. */
export function AppShell() {
  const { user } = useAuth();
  const dashboard = useMatch(paths.dashboard);
  const [query, setQuery] = useState('');
  const verification = useVerification(user?.role);

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar />
      <div className="min-w-0 flex-1">
        <Topbar search={dashboard ? { query, setQuery } : undefined} verification={verification} />
        <main className="mx-auto max-w-[1120px] px-5 py-8 md:px-10 md:py-10">
          <BannerStack />
          <CareNotice />
          <Outlet context={{ query: query.trim().toLowerCase(), verification, setQuery }} />
        </main>
      </div>
    </div>
  );
}
