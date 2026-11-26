import { Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { PageMessage } from '../components/ui/PageMessage';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { paths } from './paths';
import { RequireAuth } from './RequireAuth';

const comingSoon = (title: string) => (
  <PageMessage eyebrow="Coming soon" title={title} message={`The ${title} page will be built in a later step.`} />
);

export function AppRouter() {
  return (
    <Routes>
      <Route path={paths.login} element={<LoginPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path={paths.services} element={comingSoon('Services')} />
          <Route path={paths.providers} element={comingSoon('Providers')} />
          <Route path={paths.profile} element={comingSoon('Profile')} />

          <Route element={<RequireAuth roles={['admin']} />}>
            <Route path={paths.admin} element={comingSoon('Admin')} />
          </Route>

          <Route
            path="*"
            element={<PageMessage eyebrow="Error 404" title="Page not found" message="The page you are looking for does not exist." />}
          />
        </Route>
      </Route>
    </Routes>
  );
}
