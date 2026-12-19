import { BookingsPanel } from '../features/bookings/BookingsPanel';
import { ChevronDownIcon, SearchIcon } from '../components/ui/icons';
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

const summary = "group flex min-h-32 items-center justify-between gap-4 rounded-2xl border px-6 py-5 text-left transition-shadow hover:shadow-md";
const lightSummary = summary + " border-[#DCCFBC] bg-[#FAF7F2] text-[#3D3026] hover:border-[#BBA98E]";
const indicator = "size-9 shrink-0 rounded-full bg-current/10 p-2 motion-safe:transition-transform motion-safe:group-hover:translate-y-0.5";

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

      <nav aria-label="Quick actions" className="mb-8 grid auto-rows-fr gap-4 sm:grid-cols-2">
        <a href="#services" onClick={() => setQuery("")}
          className={summary + " border-[#1F3A2B] bg-[#1F3A2B] text-[#FAF7F2] hover:bg-[#294B38]"}>
          <span>
            <strong className="block font-serif text-2xl leading-tight">
              {count ?? "—"} available {count === 1 ? "service" : "services"}
            </strong>
            <span className="mt-2 block text-sm font-medium text-[#F6F0E6]">View service highlights</span>
          </span>
          <ChevronDownIcon className={indicator} />
        </a>
        {user.role === "patient" ? (
          <button className={lightSummary}
            onClick={() => document.querySelector<HTMLInputElement>('input[type="search"]')?.focus()}>
            <span>
              <strong className="block font-serif text-2xl leading-tight">{user.isEmailVerified ? "Email verified" : "Email unverified"}</strong>
              <span className="mt-2 block text-sm font-medium text-[#1F3A2B]">Search service highlights</span>
            </span>
            <SearchIcon className={indicator} />
          </button>
        ) : (
          <a href="#verification" onClick={() => setQuery("")}
            className={lightSummary}>
            <span>
              <strong className="block font-serif text-2xl leading-tight">
                {user.role === "provider" && verification.profile.state.status === "success" &&
                  verification.profile.state.data.provider.verification.status === "approved"
                  ? "Profile approved" : verification.message.replace(/\.$/, "")}
              </strong>
              <span className="mt-2 block text-sm font-medium text-[#1F3A2B]">View verification details</span>
            </span>
            <ChevronDownIcon className={indicator} />
          </a>
        )}
      </nav>
      <BookingsPanel role={user.role} />
      <div id="services" className="grid grid-cols-1 scroll-mt-6 gap-6 wrap-anywhere lg:grid-cols-2" aria-live="polite">
        <ServiceHighlights result={services} query={query} />
        {user.role !== "patient" && (
          <div id="verification" className="scroll-mt-6">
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
