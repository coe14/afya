import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export type ChipTone = 'green' | 'gold' | 'burgundy' | 'neutral';

const TONES: Record<ChipTone, string> = {
  green: 'border-green-line bg-green-tint text-green-ink',
  gold: 'border-gold-line bg-gold-tint text-gold-ink',
  burgundy: 'border-burgundy-line bg-burgundy-tint text-burgundy',
  neutral: 'border-line bg-transparent text-muted',
};

interface ChipProps {
  tone?: ChipTone;
  children: ReactNode;
  className?: string;
}

/** A small rounded label. Always carries text, so meaning never depends on color alone. */
export function Chip({ tone = 'neutral', children, className }: ChipProps) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-[5px] text-[13px] font-semibold', TONES[tone], className)}>
      {children}
    </span>
  );
}
