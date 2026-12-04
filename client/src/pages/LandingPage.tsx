import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Chip } from '../components/ui/Chip';
import { ImageWithFallback } from '../components/ui/ImageWithFallback';
import { RoleBadge } from '../components/ui/RoleBadge';
import {
  AdminIcon,
  CheckCircleIcon,
  ClockIcon,
  ProvidersIcon,
  SearchIcon,
  ServicesIcon,
} from '../components/ui/icons';
import { useAuth } from '../hooks/useAuth';
import { paths } from '../routes/paths';

const TRUST_HIGHLIGHTS = [
  { label: 'Admin-verified clinicians', Icon: AdminIcon },
  { label: 'Scheduled home visits', Icon: ClockIcon },
  { label: 'Transparent service pricing', Icon: CheckCircleIcon },
] as const;

const CARE_SERVICES = [
  {
    title: 'Post-Surgery & Wound Care',
    category: 'Nursing',
    summary: 'Sterile dressing changes, recovery monitoring, and medication support delivered safely at home.',
    Icon: ServicesIcon,
  },
  {
    title: 'In-Home Physiotherapy',
    category: 'Rehabilitation',
    summary: 'Guided mobility exercises and recovery plans tailored for orthopedic, stroke, or injury rehabilitation.',
    Icon: ClockIcon,
  },
  {
    title: 'Elderly & Chronic Support',
    category: 'Ongoing Care',
    summary: 'Regular vitals checks, diabetes and blood pressure follow-ups, and compassionate daily assistance.',
    Icon: ProvidersIcon,
  },
  {
    title: 'Maternal, Newborn & Doctor Visits',
    category: 'Family Care',
    summary: 'Licensed physicians and nurses supporting mothers, newborns, and families without clinic travel.',
    Icon: CheckCircleIcon,
  },
] as const;

const WHY_CHOOSE_PILLARS = [
  {
    title: 'Vetted Medical Professionals',
    description:
      'Every provider submits license and identity documents for administrator approval before appearing to patients.',
    Icon: AdminIcon,
  },
  {
    title: 'Care in Familiar Surroundings',
    description:
      'Receive unhurried clinical attention at home, reducing travel strain and exposure to crowded waiting rooms.',
    Icon: CheckCircleIcon,
  },
  {
    title: 'Clear Booking & Pricing Snapshots',
    description:
      'Compare services, durations, and visit fees upfront before confirming a date and time slot.',
    Icon: ClockIcon,
  },
  {
    title: 'Dedicated Role Workspaces',
    description:
      'Patients, healthcare providers, and administrators each sign in to tools tailored to their workflow.',
    Icon: ProvidersIcon,
  },
] as const;

const ROLE_JOURNEYS = [
  {
    role: 'patient' as const,
    eyebrow: 'For patients & families',
    title: 'Book trusted care at home',
    description:
      'Browse verified homecare services, pick a convenient time slot, and follow your bookings from one dashboard.',
    ctaLabel: 'Register as a patient',
    ctaTo: `${paths.register}?role=patient`,
    Icon: ServicesIcon,
  },
  {
    role: 'provider' as const,
    eyebrow: 'For doctors, nurses & therapists',
    title: 'Practice independently with confidence',
    description:
      'Create your clinical profile, submit credentials for verification, manage availability, and accept home visits.',
    ctaLabel: 'Join as a provider',
    ctaTo: `${paths.register}?role=provider`,
    Icon: ProvidersIcon,
  },
  {
    role: 'admin' as const,
    eyebrow: 'Platform safety & governance',
    title: 'Oversight built into every visit',
    description:
      'AfyaHome Care administrators verify practitioner licenses and manage the service catalog to protect care quality.',
    ctaLabel: 'Admin sign in',
    ctaTo: paths.login,
    Icon: AdminIcon,
  },
] as const;

export function LandingPage() {
  const { user, status } = useAuth();
  const navigate = useNavigate();
  const isAuthenticated = status === 'authenticated' && user !== null;

  const [serviceQuery, setServiceQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (serviceQuery.trim()) params.set('service', serviceQuery.trim());
    if (locationQuery.trim()) params.set('location', locationQuery.trim());

    if (isAuthenticated) {
      const qs = params.toString();
      navigate(qs ? `${paths.services}?${qs}` : paths.services);
      return;
    }

    params.set('role', 'patient');
    navigate(`${paths.register}?${params.toString()}`);
  }

  return (
    <div className="min-h-screen bg-cream text-ink">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 md:px-8">
          <Link to={paths.landing} className="inline-flex items-center rounded-xl focus-visible:outline-offset-4">
            <BrandLogo size="sm" />
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-7 text-sm font-medium text-muted md:flex">
            <a href="#hero" className="transition-colors hover:text-forest">
              Home
            </a>
            <a href="#services" className="transition-colors hover:text-forest">
              Our Services
            </a>
            <a href="#why-choose" className="transition-colors hover:text-forest">
              Why AfyaHomeCare
            </a>
            <a href="#roles" className="transition-colors hover:text-forest">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {isAuthenticated ? (
              <>
                <span className="hidden sm:inline-flex">
                  <RoleBadge role={user.role} />
                </span>
                <Link
                  to={paths.dashboard}
                  className="inline-flex min-h-10 items-center justify-center rounded-[10px] border border-forest bg-forest px-4 text-sm font-semibold text-cream transition-colors hover:bg-forest/90"
                >
                  Dashboard
                </Link>
              </>
            ) : (
              <>
                <Link
                  to={paths.login}
                  className="inline-flex min-h-10 items-center justify-center rounded-[10px] border border-line bg-paper px-4 text-sm font-semibold text-forest transition-colors hover:border-forest/40 hover:bg-cream"
                >
                  Sign In
                </Link>
                <Link
                  to={paths.register}
                  className="inline-flex min-h-10 items-center justify-center rounded-[10px] border border-forest bg-forest px-4 text-sm font-semibold text-cream transition-colors hover:bg-forest/90"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section id="hero" className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr]">
            <div>
              <Chip tone="gold" className="mb-5">
                AfyaHomeCare • Licensed Home Healthcare
              </Chip>
              <h1 className="text-[40px] leading-[1.08] tracking-tight text-ink sm:text-[50px]">
                Your Health, Our Priority
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-[17px]">
                Connect with verified doctors, nurses, and physiotherapists for compassionate care delivered directly in
                your home—safe, personal, and transparently scheduled.
              </p>

              {/* Service & Location Search Bar */}
              <form
                onSubmit={handleSearchSubmit}
                className="mt-7 rounded-2xl border border-line bg-paper p-2 shadow-[0_4px_16px_rgba(23,35,28,0.05)]"
              >
                <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <label className="relative flex items-center">
                    <span className="sr-only">Service needed</span>
                    <SearchIcon className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted" />
                    <input
                      type="text"
                      value={serviceQuery}
                      onChange={(event) => setServiceQuery(event.target.value)}
                      placeholder="Service (e.g. nursing, physio)"
                      className="h-11 w-full rounded-xl bg-transparent pl-10 pr-3 text-sm text-ink placeholder:text-muted focus:bg-cream/60 focus:outline-none"
                    />
                  </label>

                  <label className="relative flex items-center border-t border-line pt-2 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0">
                    <span className="sr-only">Location</span>
                    <input
                      type="text"
                      value={locationQuery}
                      onChange={(event) => setLocationQuery(event.target.value)}
                      placeholder="Your area or neighborhood"
                      className="h-11 w-full rounded-xl bg-transparent px-3 text-sm text-ink placeholder:text-muted focus:bg-cream/60 focus:outline-none"
                    />
                  </label>

                  <Button type="submit" className="w-full sm:w-auto">
                    {isAuthenticated ? 'Browse Care' : 'Find Care'}
                  </Button>
                </div>
              </form>

              {/* Role Action Buttons */}
              <div className="mt-5 flex flex-wrap items-center gap-3.5">
                {isAuthenticated ? (
                  <>
                    <Link
                      to={paths.dashboard}
                      className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-forest bg-forest px-[22px] text-[15px] font-semibold text-cream transition-colors hover:bg-forest/90"
                    >
                      Go to Dashboard
                    </Link>
                    <Link
                      to={paths.services}
                      className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-forest bg-transparent px-[22px] text-[15px] font-semibold text-forest transition-colors hover:bg-forest/5"
                    >
                      View Services
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to={`${paths.register}?role=patient`}
                      className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-forest bg-forest px-[22px] text-[15px] font-semibold text-cream transition-colors hover:bg-forest/90"
                    >
                      Book Home Care
                    </Link>
                    <Link
                      to={`${paths.register}?role=provider`}
                      className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-forest bg-transparent px-[22px] text-[15px] font-semibold text-forest transition-colors hover:bg-forest/5"
                    >
                      Join as a Provider
                    </Link>
                  </>
                )}
              </div>

              {/* Trust Highlights */}
              <ul className="mt-8 grid gap-3 border-t border-line pt-6 sm:grid-cols-3">
                {TRUST_HIGHLIGHTS.map(({ label, Icon }) => (
                  <li key={label} className="flex items-center gap-2.5 text-sm font-medium text-ink">
                    <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg border border-green-line bg-green-tint text-green-ink">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Real Hero Photo (/images/hero-bg.jpg) */}
            <div className="overflow-hidden rounded-[24px] border border-line bg-paper p-2.5 shadow-[0_10px_28px_rgba(23,35,28,0.08)]">
              <div className="relative overflow-hidden rounded-[18px] bg-forest">
                <ImageWithFallback
                  src="/images/hero-bg.jpg"
                  alt="A smiling AfyaHomeCare clinician caring for a mother and newborn"
                  className="aspect-[4/3] w-full object-cover object-top"
                  fallback={
                    <div className="flex aspect-[4/3] flex-col justify-between bg-gradient-to-br from-forest via-forest to-[#294f3d] p-7 text-cream">
                      <BrandLogo variant="dark" size="sm" />
                      <p className="font-serif text-2xl leading-snug text-cream">
                        Trusted doctors, nurses, and physiotherapists at your doorstep.
                      </p>
                    </div>
                  }
                />
                <div className="flex items-center justify-between gap-3 border-t border-line bg-paper px-4 py-3 text-xs">
                  <span className="font-semibold text-forest">Verified clinical care at home</span>
                  <span className="rounded-full bg-green-tint px-2.5 py-0.5 font-semibold text-green-ink">
                    Patients • Providers
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Our Services Section */}
        <section id="services" className="border-y border-line bg-paper/75 py-14">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-gold-ink">Care catalog</p>
                <h2 className="mt-2 text-3xl leading-tight sm:text-[36px]">Our Services</h2>
                <p className="mt-2.5 text-[15px] leading-relaxed text-muted">
                  Practical, licensed medical support tailored for recovery, ongoing conditions, and family health.
                </p>
              </div>
              <Link
                to={isAuthenticated ? paths.services : `${paths.register}?role=patient`}
                className="text-sm font-semibold text-forest underline-offset-4 hover:underline"
              >
                {isAuthenticated ? 'Explore live catalog' : 'Create patient account to book'} &rarr;
              </Link>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {CARE_SERVICES.map(({ title, category, summary, Icon }) => (
                <Card key={title} className="flex flex-col p-6">
                  <div className="flex items-center justify-between gap-2">
                    <Chip tone="gold">{category}</Chip>
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-cream text-forest">
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <h3 className="mt-4 text-xl leading-snug">{title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{summary}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Why Choose AfyaHomeCare Section */}
        <section id="why-choose" className="mx-auto max-w-6xl px-5 py-14 md:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-gold-ink">Trust & quality</p>
              <h2 className="mt-2 text-3xl leading-tight sm:text-[36px]">Why Choose AfyaHomeCare</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-muted">
                Home healthcare demands both clinical rigor and human warmth. AfyaHomeCare combines credential
                verification, clear scheduling, and dedicated workflows so families and clinicians can focus on care.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to={isAuthenticated ? paths.dashboard : `${paths.register}?role=patient`}
                  className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-forest bg-forest px-5 text-sm font-semibold text-cream transition-colors hover:bg-forest/90"
                >
                  {isAuthenticated ? 'Open Dashboard' : 'Get Started as Patient'}
                </Link>
                <Link
                  to={isAuthenticated ? paths.profile : paths.login}
                  className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-line bg-paper px-5 text-sm font-semibold text-forest transition-colors hover:border-forest/40"
                >
                  {isAuthenticated ? 'View Profile' : 'Sign In'}
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {WHY_CHOOSE_PILLARS.map(({ title, description, Icon }) => (
                <Card key={title} className="p-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-green-line bg-green-tint text-green-ink">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-lg leading-snug">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Role-Based Flow */}
        <section id="roles" className="border-t border-line bg-paper/75 py-14">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-gold-ink">Role-based flow</p>
              <h2 className="mt-2 text-3xl leading-tight sm:text-[34px]">
                Built for patients, providers, and clinical oversight
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">
                Every user enters a dedicated workspace tailored to their role on AfyaHomeCare.
              </p>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {ROLE_JOURNEYS.map(({ role, eyebrow, title, description, ctaLabel, ctaTo, Icon }) => (
                <Card key={role} className="flex flex-col">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold-line bg-gold-tint text-gold-dark">
                      <Icon className="h-5 w-5" />
                    </span>
                    <RoleBadge role={role} />
                  </div>
                  <p className="mt-5 text-xs font-semibold uppercase tracking-[0.08em] text-gold-ink">{eyebrow}</p>
                  <h3 className="mt-1.5 text-[22px] leading-snug">{title}</h3>
                  <p className="mt-2.5 flex-1 text-[15px] leading-relaxed text-muted">{description}</p>
                  <div className="mt-6 pt-2">
                    <Link
                      to={isAuthenticated ? paths.dashboard : ctaTo}
                      className="inline-flex items-center text-sm font-semibold text-forest underline-offset-4 hover:underline"
                    >
                      {isAuthenticated ? 'Go to dashboard' : ctaLabel} &rarr;
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-forest text-cream">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-5 py-10 sm:flex-row sm:items-center md:px-8">
          <div>
            <BrandLogo variant="dark" size="sm" />
            <p className="mt-2 text-sm text-[#c7d3ca]">Licensed doctors and nurses, at home.</p>
          </div>
          <div className="flex flex-wrap gap-5 text-sm text-[#d9e3db]">
            <Link to={paths.login} className="hover:text-gold-soft">
              Sign in
            </Link>
            <Link to={`${paths.register}?role=patient`} className="hover:text-gold-soft">
              Patient registration
            </Link>
            <Link to={`${paths.register}?role=provider`} className="hover:text-gold-soft">
              Provider registration
            </Link>
            {isAuthenticated && (
              <Link to={paths.dashboard} className="hover:text-gold-soft">
                Dashboard
              </Link>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
