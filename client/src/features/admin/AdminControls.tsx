import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../../components/ui/Button';
import { describeApiError } from '../../lib/apiError';

export function Pager({ page, pages, change }: { page: number; pages: number; change: (n: number) => void }) {
  if (pages <= 1 && page === 1) return null;
  return (
    <nav aria-label="Results" className="flex flex-wrap items-center justify-between gap-2">
      <Button variant="ghost" disabled={page === 1} onClick={() => change(page - 1)}>Previous</Button>
      <span>Page {page} of {pages}</span>
      <Button disabled={page >= pages} onClick={() => change(page + 1)}>Next</Button>
    </nav>
  );
}

export function AdminDialog({ title, action, submit, close, children }: {
  title: string; action: string; submit: (data: FormData) => Promise<void>; close: () => void; children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { dialog.current?.showModal(); }, []);
  return (
    <dialog ref={dialog} aria-labelledby="admin-title" onCancel={(event) => { if (busy) event.preventDefault(); }}
      onClose={close} className="m-auto max-h-[90dvh] w-[min(94vw,38rem)] rounded-2xl bg-paper p-6 text-ink backdrop:bg-forest/60">
      <h2 id="admin-title" className="mb-5 text-2xl wrap-anywhere">{title}</h2>
      <form onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setBusy(true);
        setError('');
        try {
          await submit(data);
          dialog.current?.close();
        } catch (cause) {
          const problem = describeApiError(cause, 'Could not save changes');
          setError([problem.title, problem.message, ...problem.details].filter(Boolean).join(' '));
          setBusy(false);
        }
      }}>
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          {children}
          {error && <p role="alert" className="text-sm text-burgundy">{error}</p>}
          <div className="flex flex-wrap gap-3 border-t border-line pt-4">
            <Button type="submit">{busy ? 'Saving…' : action}</Button>
            <Button variant="ghost" onClick={() => dialog.current?.close()}>Cancel</Button>
          </div>
        </fieldset>
      </form>
    </dialog>
  );
}
