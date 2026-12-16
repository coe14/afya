import { useState, type ReactNode } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { TextField } from '../../components/ui/TextField';
import { useAuth } from '../../hooks/useAuth';
import { useBanner } from '../../hooks/useBanner';
import { api } from '../../lib/apiClient';
import { describeApiError } from '../../lib/apiError';
import type { User } from '../../types/auth';

export function Editor({ title, children, save, create = false }: {
  title: string;
  children: ReactNode;
  save: (data: FormData) => Promise<void>;
  create?: boolean;
}) {
  const { showBanner } = useBanner();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  function reset() {
    setError('');
    setRevision((n) => n + 1);
  }
  return (
    <Card>
      <h2 className="mb-5 text-2xl">{title}</h2>
      <form onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setBusy(true);
        setError('');
        try {
          await save(data);
          reset();
          showBanner({ variant: 'success', title: create ? 'Profile submitted for review' : title + ' saved' });
        } catch (cause) {
          const problem = describeApiError(cause, 'Could not save changes');
          setError([problem.title, problem.message, ...(problem.details ?? [])].filter(Boolean).join(' '));
        } finally {
          setBusy(false);
        }
      }}>
        <fieldset key={revision} disabled={busy} className="min-w-0 space-y-5">
          {children}
          {error && <p role="alert" className="text-sm text-burgundy">{error}</p>}
          <div className="flex flex-wrap gap-3 border-t border-line pt-5">
            <Button type="submit">{busy ? 'Saving…' : create ? 'Submit for review' : 'Save changes'}</Button>
            <Button variant="ghost" onClick={reset}>Cancel</Button>
          </div>
        </fieldset>
      </form>
    </Card>
  );
}

export function ProfileForm({ user, onSaved }: { user: User; onSaved: (user: User) => void }) {
  const { syncUser } = useAuth();
  return (
    <Editor title="Personal details" save={async (data) => {
      const response = await api.patch<{ user: User }>('/users/me', {
        firstName: data.get('firstName'), lastName: data.get('lastName'),
        phone: String(data.get('phone')).trim() || null,
      });
      syncUser(response.data.user);
      onSaved(response.data.user);
    }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField required label="First name" name="firstName" autoComplete="given-name" maxLength={50} defaultValue={user.firstName} />
        <TextField required label="Last name" name="lastName" autoComplete="family-name" maxLength={50} defaultValue={user.lastName} />
      </div>
      <TextField label="Sign-in email" readOnly value={user.email} className="text-muted" />
      <TextField label="Phone (optional)" name="phone" type="tel" autoComplete="tel" placeholder="+251911234567"
        pattern="[+][1-9][0-9]{6,14}" title="Use international format, e.g. +251911234567" defaultValue={user.phone ?? ''} />
    </Editor>
  );
}
