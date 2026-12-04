import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { BannerStack } from '../components/ui/BannerStack';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FullScreenLoader } from '../components/ui/FullScreenLoader';
import { TextField } from '../components/ui/TextField';
import { useAuth } from '../hooks/useAuth';
import { useBanner } from '../hooks/useBanner';
import { getFieldErrors } from '../lib/apiError';
import { paths } from '../routes/paths';

export function LoginPage() {
  const { user, status, login } = useAuth();
  const { showError, clearBanners } = useBanner();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  // Where the user wanted to go before being sent here.
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? paths.dashboard;

  if (status === 'loading') return <FullScreenLoader />;
  if (user) return <Navigate to={from} replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    clearBanners();

    try {
      await login({ email, password });
    } catch (error) {
      setFieldErrors(getFieldErrors(error));
      showError(error, 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Link to={paths.landing} className="inline-flex items-center rounded-xl focus-visible:outline-offset-4">
            <BrandLogo />
          </Link>
        </div>

        <BannerStack />

        <Card>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-gold-ink">Welcome back</p>
          <h1 className="mt-1.5 text-[28px] leading-tight">Sign in</h1>
          <p className="mt-2 text-[15px] text-muted">
            Access your patient, provider, or administrator account.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-5">
            <TextField
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={fieldErrors.email}
            />
            <TextField
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={fieldErrors.password}
            />
            <Button type="submit" disabled={submitting} className="mt-1 w-full">
              {submitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <div className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">
            New to AfyaHome Care?{' '}
            <Link to={paths.register} className="font-semibold text-forest underline-offset-4 hover:underline">
              Create an account
            </Link>
          </div>
        </Card>

        <p className="mt-6 text-center text-sm text-muted">
          <Link to={paths.landing} className="font-medium text-forest underline-offset-4 hover:underline">
            &larr; Back to home
          </Link>
        </p>
      </div>
    </div>
  );
}
