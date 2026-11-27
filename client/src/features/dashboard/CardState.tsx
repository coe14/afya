import { describeApiError } from '../../lib/apiError';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

/** Placeholder shown while a card's data is loading. */
export function LoadingCard({ label = 'Loading' }: { label?: string }) {
  return (
    <Card>
      <div role="status" aria-busy="true" className="animate-pulse space-y-4">
        <div className="h-4 w-28 rounded bg-line" />
        <div className="h-8 w-3/4 rounded bg-line" />
        <div className="h-4 w-full rounded bg-line" />
        <div className="h-4 w-2/3 rounded bg-line" />
        <span className="sr-only">{label}</span>
      </div>
    </Card>
  );
}

interface ErrorCardProps {
  error: unknown;
  title: string;
  onRetry: () => void;
}

/** Shown when a card's data could not be loaded. */
export function ErrorCard({ error, title, onRetry }: ErrorCardProps) {
  const description = describeApiError(error, title);

  return (
    <Card>
      <div role="alert">
        <p className="text-[17px] font-semibold text-burgundy">{description.title}</p>
        {description.message && <p className="mt-1.5 text-[15px] text-muted">{description.message}</p>}
        <Button variant="ghost" className="mt-5 min-h-10" onClick={onRetry}>
          Try again
        </Button>
      </div>
    </Card>
  );
}
