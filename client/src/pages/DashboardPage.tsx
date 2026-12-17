import { BookingsPanel } from '../features/bookings/BookingsPanel';
import { useOutletContext } from "react-router-dom";
import { useApiQuery } from "../hooks/useApiQuery";
import type { Service } from "../types/service";
import type { Verification } from "../features/dashboard/useVerification";
import { PendingProvidersCard } from "../features/dashboard/PendingProvidersCard";
import { ProviderVerificationCard } from "../features/dashboard/ProviderVerificationCard";
import { ServiceHighlights } from "../features/dashboard/ServiceHighlights";
import { useAuth } from "../hooks/useAuth";
import type { UserRole } from "../types/auth";

const SUBTITLES: Record<UserRole, string> = {
  admin: "Service catalog and provider verification at a glance.",
  provider: "Your verification status and the services you can offer.",
  patient: "Browse the services available for care at home.",
};

export function DashboardPage() {
  const { user } = useAuth();

  const { query, verification, setQuery } = useOutletContext<{
    query: string;
    verification: Verification;
    setQuery: (value: string) => void;
  }>();
  const services = useApiQuery<{ services: Service[] }>("/services", {
    limit: user?.role === "patient" ? 2 : 1,
  });
  const { state } = services;
  const count = state.status === "success" ? state.meta?.total ?? state.data.services.length : null;

  if (!user) return null;

  return (
    <div>
      <header className="mb-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-gold-ink">
          Overview
        </p>
        <h1 className="text-[38px] leading-[1.15]">Dashboard</h1>
        <p className="mt-2 text-base text-muted">
          Welcome back, {user.firstName}. {SUBTITLES[user.role]}
        </p>
      </header>

      <nav aria-label="Quick actions" className="mb-6 grid gap-3 sm:grid-cols-2">
        <a href="#services" onClick={() => setQuery("")}
          className="rounded-2xl bg-forest p-5 text-cream hover:underline">
          <strong className="block text-lg">{count ?? "—"} available services</strong>
          View service highlights ↓
        </a>
        {user.role === "patient" ? (
          <button className="rounded-2xl border border-line bg-paper p-5 text-left hover:underline"
            onClick={() => document.querySelector<HTMLInputElement>('input[type="search"]')?.focus()}>
            <strong className="block text-lg">{user.isEmailVerified ? "Email verified" : "Email unverified"}</strong>
            Search service highlights
          </button>
        ) : (
          <a href="#verification" onClick={() => setQuery("")}
            className="rounded-2xl border border-line bg-paper p-5 hover:underline">
            <strong className="block text-lg">{verification.message}</strong>
            View verification details ↓
          </a>
        )}
      </nav>
      <BookingsPanel role={user.role} />
      <div id="services" className="grid gap-6 lg:grid-cols-2" aria-live="polite">
        <ServiceHighlights result={services} query={query} />
        {user.role !== "patient" && (
          <div id="verification">
            {user.role === "provider" ? (
              <ProviderVerificationCard profile={verification.profile} query={query} />
            ) : (
              <PendingProvidersCard pending={verification.pending} query={query} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
