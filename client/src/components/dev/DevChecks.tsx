import { useState } from 'react';
import { useBanner } from '../../hooks/useBanner';
import { api } from '../../lib/apiClient';
import type { User } from '../../types/auth';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

interface Check {
  label: string;
  hint: string;
  run: () => Promise<void>;
}

/**
 * TEMPORARY: buttons that exercise the API client and the banners.
 * Delete this component (and its use in DashboardPage) once real pages exist.
 */
export function DevChecks() {
  const { showBanner, showError } = useBanner();
  const [running, setRunning] = useState<string | null>(null);

  const checks: Check[] = [
    {
      label: 'API health',
      hint: 'GET /health (public)',
      run: async () => {
        const { data } = await api.get<{ status: string; database: string }>('/health', { auth: false });
        showBanner({ variant: 'success', title: 'API is reachable', message: `Status: ${data.status}. Database: ${data.database}.` });
      },
    },
    {
      label: 'My account',
      hint: 'GET /users/me (needs a token)',
      run: async () => {
        const { data } = await api.get<{ user: User }>('/users/me');
        showBanner({ variant: 'success', title: 'Authenticated request worked', message: `Signed in as ${data.user.email}.` });
      },
    },
    {
      label: 'Admin area',
      hint: 'GET /admin/providers (admins only, 403 for others)',
      run: async () => {
        const { meta } = await api.get<unknown>('/admin/providers', { query: { status: 'pending', limit: 1 } });
        showBanner({ variant: 'success', title: 'Admin request worked', message: `Pending providers: ${meta?.total ?? 0}.` });
      },
    },
    {
      label: 'Validation error',
      hint: 'POST /auth/login with invalid data (400)',
      run: async () => {
        await api.post('/auth/login', { email: 'not-an-email', password: '' }, { auth: false });
      },
    },
  ];

  async function runCheck(check: Check) {
    setRunning(check.label);
    try {
      await check.run();
    } catch (error) {
      showError(error, `${check.label} failed`);
    } finally {
      setRunning(null);
    }
  }

  return (
    <Card>
      <h2 className="text-[22px]">Developer checks</h2>
      <p className="mt-2 text-[15px] text-muted">
        Temporary buttons to test the API connection and the message banners. Results appear at the top of the page.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {checks.map((check) => (
          <div key={check.label} className="rounded-xl border border-line p-4">
            <p className="text-[15px] font-semibold">{check.label}</p>
            <p className="mt-1 text-sm text-muted">{check.hint}</p>
            <Button variant="ghost" className="mt-3 min-h-10" disabled={running !== null} onClick={() => void runCheck(check)}>
              {running === check.label ? 'Running...' : 'Run'}
            </Button>
          </div>
        ))}
      </div>
    </Card>
  );
}
