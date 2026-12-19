import { useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { BannerStack } from '../components/ui/BannerStack';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Chip } from '../components/ui/Chip';
import { FullScreenLoader } from '../components/ui/FullScreenLoader';
import { TextField } from '../components/ui/TextField';
import {
  AdminIcon,
  CheckCircleIcon,
  ClockIcon,
  ProvidersIcon,
  ServicesIcon,
} from '../components/ui/icons';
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

const ROLE_CONTEXT_POINTS = {
  patient: [
    {
      title: 'Verified home clinicians',
      description: 'Every nurse, doctor, and therapist completes license verification before accepting visits.',
      Icon: AdminIcon,
    },
    {
      title: 'Upfront pricing & durations',
      description: 'Review clear service fees and time windows before you confirm a booking.',
      Icon: ClockIcon,
    },
    {
      title: 'Care updates in one workspace',
      description: 'Manage upcoming home visits and care history from your patient dashboard.',
      Icon: ServicesIcon,
    },
  ],
  provider: [
    {
      title: 'Streamlined credential review',
      description: 'Enter your specialty and license details in Profile after sign-up.',
      Icon: AdminIcon,
    },
    {
      title: 'Flexible home-visit schedule',
      description: 'Set your service radius and choose which visits to offer.',
      Icon: ClockIcon,
    },
    {
      title: 'Independent clinical practice',
      description: 'Connect directly with families seeking licensed care at home.',
      Icon: ProvidersIcon,
    },
  ],
} as const;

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
  const searchedService = searchParams.get('service')?.trim() ?? '';
  const searchedLocation = searchParams.get('location')?.trim() ?? '';

  const [role, setRole] = useState<RegisterableRole>(initialRole);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  if (status === 'loading') return <FullScreenLoader />;
  if (user) {
    const destination = user.role === 'patient' && (searchedService || searchedLocation)
      ? paths.services + '?' + new URLSearchParams({ service: searchedService, location: searchedLocation })
      : paths.dashboard;
    return <Navigate to={destination} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearBanners();

    const localErrors = validateForm({
      firstName,
      lastName,
      email,
      phone,
      password,
    });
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
            ? 'Welcome to AfyaHome Care. Complete your verification details in Profile.'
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

  const contextPoints = ROLE_CONTEXT_POINTS[role];

  return (
    <div className="min-h-screen bg-cream px-5 py-10 md:px-8 lg:py-14">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link to={paths.landing} className="inline-flex items-center rounded-xl focus-visible:outline-offset-4">
            <BrandLogo size="sm" />
          </Link>
          <Link to={paths.landing} className="text-sm font-medium text-forest underline-offset-4 hover:underline">
            &larr; Back to home
          </Link>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[0.88fr_1.12fr] lg:gap-12">
          {/* Left Context & Reassurance Column */}
          <aside className="rounded-[22px] border border-line bg-paper p-7 shadow-[0_2px_10px_rgba(23,35,28,0.04)] lg:sticky lg:top-8 lg:p-8">
            <Chip tone={role === 'provider' ? 'green' : 'gold'}>
              {role === 'provider' ? 'Provider onboarding' : 'Patient & family registration'}
            </Chip>
            <h2 className="mt-4 text-[28px] leading-tight text-ink">
              {role === 'provider'
                ? 'Bring licensed care directly to patients at home'
                : 'Trusted medical care delivered at your doorstep'}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">
              {role === 'provider'
                ? 'Create your AfyaHomeCare account to set up your clinical profile, submit license details, and manage home-visit bookings.'
                : 'Sign up in under a minute to explore verified doctors, nurses, and physiotherapists near you.'}
            </p>

            {(searchedService || searchedLocation) && (
              <div className="mt-5 rounded-xl border border-gold-line bg-gold-tint/50 px-4 py-3 text-sm text-ink">
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-gold-dark">Your care search</p>
                <p className="mt-1 font-medium text-forest">
                  {[searchedService || 'Home healthcare', searchedLocation].filter(Boolean).join(' • ')}
                </p>
              </div>
            )}

            <ul className="mt-7 space-y-5 border-t border-line pt-6">
              {contextPoints.map(({ title, description, Icon }) => (
                <li key={title} className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-xl border border-green-line bg-green-tint text-green-ink">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted">{description}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-7 flex items-center gap-2.5 rounded-xl border border-line bg-cream/70 px-4 py-3 text-xs font-medium text-muted">
              <CheckCircleIcon className="h-4 w-4 flex-none text-green-ink" />
              <span>Protected sign-up with role-based access and credential oversight.</span>
            </div>
          </aside>

          {/* Right Registration Form Column */}
          <div>
            <BannerStack />

            <Card className="p-7 sm:p-8">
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

                {role === 'provider' && <p className="text-sm text-muted">After sign-up, submit your credentials in Profile for review.</p>}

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
                    <p className="mt-1 text-xs text-muted">
                      At least 8 characters, with at least one letter and one number.
                    </p>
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
          </div>
        </div>
      </div>
    </div>
  );
}
