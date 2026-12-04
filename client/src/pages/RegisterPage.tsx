import { useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { BannerStack } from '../components/ui/BannerStack';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FullScreenLoader } from '../components/ui/FullScreenLoader';
import { TextField } from '../components/ui/TextField';
import { useAuth } from '../hooks/useAuth';
import { useBanner } from '../hooks/useBanner';
import { ApiRequestError, getFieldErrors } from '../lib/apiError';
import { cn } from '../lib/cn';
import { paths } from '../routes/paths';
import type { RegisterableRole } from '../types/auth';

const ROLE_OPTIONS: Array<{
  value: RegisterableRole;
  title: string;
  description: string;
}> = [
  {
    value: 'patient',
    title: 'Patient or family',
    description: 'Browse verified clinicians and book care visits at home.',
  },
  {
    value: 'provider',
    title: 'Healthcare provider',
    description: 'Offer home visits and submit credentials for verification.',
  },
];

function validateForm(values: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!values.firstName.trim()) {
    errors.firstName = 'First name is required';
  } else if (values.firstName.trim().length > 50) {
    errors.firstName = 'Maximum 50 characters';
  }

  if (!values.lastName.trim()) {
    errors.lastName = 'Last name is required';
  } else if (values.lastName.trim().length > 50) {
    errors.lastName = 'Maximum 50 characters';
  }

  const trimmedEmail = values.email.trim();
  if (!trimmedEmail) {
    errors.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Please provide a valid email address';
  }

  const trimmedPhone = values.phone.trim();
  if (trimmedPhone && !/^\+[1-9]\d{6,14}$/.test(trimmedPhone)) {
    errors.phone = 'Use international format, e.g. +251911234567';
  }

  if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  } else if (new TextEncoder().encode(values.password).length > 72) {
    errors.password = 'Password is too long (maximum 72 bytes)';
  } else if (!/\p{L}/u.test(values.password)) {
    errors.password = 'Password must contain at least one letter';
  } else if (!/\d/.test(values.password)) {
    errors.password = 'Password must contain at least one number';
  }

  return errors;
}

export function RegisterPage() {
  const { user, status, register } = useAuth();
  const { showBanner, showError, clearBanners } = useBanner();
  const [searchParams] = useSearchParams();

  const initialRole: RegisterableRole = searchParams.get('role') === 'provider' ? 'provider' : 'patient';

  const [role, setRole] = useState<RegisterableRole>(initialRole);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  if (status === 'loading') return <FullScreenLoader />;
  if (user) return <Navigate to={paths.dashboard} replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearBanners();

    const localErrors = validateForm({ firstName, lastName, email, phone, password });
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});

    try {
      const trimmedPhone = phone.trim();
      await register({
        role,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
      });

      showBanner({
        variant: 'success',
        title: 'Account created',
        message:
          role === 'provider'
            ? 'Welcome to AfyaHome Care. Complete your verification profile from the dashboard.'
            : 'Welcome to AfyaHome Care. Your account is ready.',
      });
    } catch (error) {
      const serverErrors = getFieldErrors(error);
      if (
        error instanceof ApiRequestError &&
        error.status === 409 &&
        typeof error.details === 'object' &&
        error.details !== null &&
        'field' in error.details &&
        typeof (error.details as { field?: unknown }).field === 'string'
      ) {
        const conflictField = (error.details as { field: string }).field;
        serverErrors[conflictField] = error.message;
      }
      setFieldErrors(serverErrors);
      showError(error, 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-8 flex justify-center">
          <Link to={paths.landing} className="inline-flex items-center rounded-xl focus-visible:outline-offset-4">
            <BrandLogo />
          </Link>
        </div>

        <BannerStack />

        <Card>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-gold-ink">Get started</p>
          <h1 className="mt-1.5 text-[28px] leading-tight">Create your account</h1>
          <p className="mt-2 text-[15px] text-muted">
            Choose how you will use AfyaHome Care. Administrators sign in through the{' '}
            <Link to={paths.login} className="font-medium text-forest underline-offset-4 hover:underline">
              sign-in page
            </Link>
            .
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-5">
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-ink">Account type</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {ROLE_OPTIONS.map((option) => {
                  const selected = role === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setRole(option.value)}
                      className={cn(
                        'rounded-xl border p-3.5 text-left transition-colors',
                        selected
                          ? 'border-forest bg-green-tint/70 text-ink ring-1 ring-forest'
                          : 'border-line bg-paper text-ink hover:border-gold',
                      )}
                    >
                      <span className="block text-sm font-semibold text-forest">{option.title}</span>
                      <span className="mt-1 block text-xs leading-relaxed text-muted">{option.description}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="First name"
                name="firstName"
                autoComplete="given-name"
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                error={fieldErrors.firstName}
              />
              <TextField
                label="Last name"
                name="lastName"
                autoComplete="family-name"
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                error={fieldErrors.lastName}
              />
            </div>

            <TextField
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={fieldErrors.email}
            />

            <div>
              <TextField
                label="Phone number (optional)"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+251911234567"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                error={fieldErrors.phone}
              />
              {!fieldErrors.phone && (
                <p className="mt-1 text-xs text-muted">International format, e.g. +251911234567.</p>
              )}
            </div>

            <div>
              <TextField
                label="Password"
                name="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                error={fieldErrors.password}
              />
              {!fieldErrors.password && (
                <p className="mt-1 text-xs text-muted">At least 8 characters, with at least one letter and one number.</p>
              )}
            </div>

            <Button type="submit" disabled={submitting} className="mt-1 w-full">
              {submitting
                ? 'Creating account...'
                : role === 'provider'
                  ? 'Create provider account'
                  : 'Create patient account'}
            </Button>
          </form>

          <div className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">
            Already have an account?{' '}
            <Link to={paths.login} className="font-semibold text-forest underline-offset-4 hover:underline">
              Sign in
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
