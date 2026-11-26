import { Card } from './Card';

interface PageMessageProps {
  eyebrow: string;
  title: string;
  message: string;
}

/** A simple page: used for "coming soon" screens, 403 and 404. */
export function PageMessage({ eyebrow, title, message }: PageMessageProps) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-gold-ink">{eyebrow}</p>
      <h1 className="text-[38px] leading-[1.15]">{title}</h1>
      <Card className="mt-8">
        <p className="text-[15px] leading-relaxed text-muted">{message}</p>
      </Card>
    </div>
  );
}
