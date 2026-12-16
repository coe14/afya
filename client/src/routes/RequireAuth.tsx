import { Navigate, Outlet, useLocation, useOutletContext } from 'react-router-dom';
import { FullScreenLoader } from '../components/ui/FullScreenLoader';
import { PageMessage } from '../components/ui/PageMessage';
import { useAuth } from '../hooks/useAuth';
import type { UserRole } from '../types/auth';
import { paths } from './paths';

/**
 * Route guard.
 *  - Not signed in  -> redirect to the login page (and remember where they wanted to go).
 *  - Wrong role     -> show an "Access denied" page.
 * The server enforces permissions too; this only gives a better experience.
 */
export function RequireAuth({ roles }: { roles?: UserRole[] }) {
  const { user, status } = useAuth();
  const location = useLocation();
  const context = useOutletContext();

  if (status === 'loading') return <FullScreenLoader />;

  if (!user) return <Navigate to={paths.login} replace state={{ from: location }} />;

  if (roles && !roles.includes(user.role)) {
    return (
      <PageMessage
        eyebrow="Error 403"
        title="Access denied"
        message="You do not have permission to view this page."
      />
    );
  }

  return <Outlet context={context} />;
}
