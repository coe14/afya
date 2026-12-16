import { Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { PageMessage } from '../components/ui/PageMessage';
import { DashboardPage } from '../pages/DashboardPage';
import { LandingPage } from '../pages/LandingPage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { ServicesPage } from '../pages/ServicesPage';
import { ProvidersPage } from '../pages/ProvidersPage';
import { ProfilePage } from '../pages/ProfilePage';
import { paths } from './paths';
import { RequireAuth } from './RequireAuth';

const comingSoon = (title: string) => (
  <PageMessage eyebrow="Coming soon" title={title} message={`The ${title} page will be built in a later step.`} />
);

export function AppRouter() {
  return (
    <Routes>
      <Route path={paths.landing} element={<LandingPage />} />
      <Route path={paths.login} element={<LoginPage />} />
      <Route path={paths.register} element={<RegisterPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route path={paths.dashboard} element={<DashboardPage />} />
          <Route path={paths.services} element={<ServicesPage />} />
          <Route path={paths.providers} element={<ProvidersPage />} />
          <Route path={paths.profile} element={<ProfilePage />} />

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
