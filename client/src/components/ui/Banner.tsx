import type { ComponentType } from 'react';
import type { BannerItem, BannerVariant } from '../../context/BannerContext';
import { cn } from '../../lib/cn';
import { AlertCircleIcon, CheckCircleIcon, ClockIcon, CloseIcon, type IconProps } from './icons';

const VARIANTS: Record<BannerVariant, { box: string; Icon: ComponentType<IconProps> }> = {
  success: { box: 'border-green-line bg-green-tint text-green-ink', Icon: CheckCircleIcon },
  info: { box: 'border-gold-line bg-gold-tint text-gold-dark', Icon: ClockIcon },
  error: { box: 'border-burgundy-line bg-burgundy-tint text-burgundy', Icon: AlertCircleIcon },
};

interface BannerProps {
  banner: BannerItem;
  onDismiss: (id: number) => void;
}

export function Banner({ banner, onDismiss }: BannerProps) {
  const { box, Icon } = VARIANTS[banner.variant];

  return (
    <div role={banner.variant === 'error' ? 'alert' : 'status'} className={cn('flex items-start gap-3.5 rounded-xl border px-5 py-4', box)}>
      <Icon className="mt-px h-[22px] w-[22px] flex-none" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold">{banner.title}</p>
        {banner.message && <p className="mt-0.5 text-sm leading-normal">{banner.message}</p>}
        {banner.details && banner.details.length > 0 && (
          <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm">
            {banner.details.map((detail, index) => (
              <li key={`${index}-${detail}`}>{detail}</li>
            ))}
          </ul>
        )}
      </div>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => onDismiss(banner.id)}
        className="flex h-8 w-8 flex-none items-center justify-center rounded-lg hover:bg-black/5"
      >
        <CloseIcon className="h-[18px] w-[18px]" />
      </button>
    </div>
  );
}
