import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-[18px] border border-line bg-paper p-7 shadow-[0_1px_2px_rgba(23,35,28,0.04)]', className)}>
      {children}
    </section>
  );
}
