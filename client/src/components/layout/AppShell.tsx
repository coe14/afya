import { Outlet } from 'react-router-dom';
import { BannerStack } from '../ui/BannerStack';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

/** The frame around every signed-in page: sidebar, top bar, banners, then the page itself. */
export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar />
      <div className="min-w-0 flex-1">
        <Topbar />
        <main className="mx-auto max-w-[1120px] px-5 py-8 md:px-10 md:py-10">
          <BannerStack />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
