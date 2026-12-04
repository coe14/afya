import { useState } from 'react';
import { cn } from '../../lib/cn';
import { LogoMarkIcon } from './icons';

export interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  sm: { img: 'h-11', box: 'h-9 w-9 rounded-[10px]', text: 'text-xl' },
  md: { img: 'h-14', box: 'h-[42px] w-[42px] rounded-xl', text: 'text-2xl' },
  lg: { img: 'h-16', box: 'h-12 w-12 rounded-xl', text: 'text-[26px]' },
} as const;

/**
 * Renders the AfyaHome Care logo from /images/afya-logo.png and falls back
 * cleanly to the inline SVG emblem + wordmark if the image fails to load.
 */
export function BrandLogo({
  variant = 'light',
  size = 'md',
  showWordmark = true,
  className,
}: BrandLogoProps) {
  const [imageError, setImageError] = useState(false);
  const { img, box, text } = SIZE_CLASSES[size];

  if (!imageError) {
    return (
      <span className={cn('inline-flex items-center', className)}>
        <img
          src="/images/afya-logo.png"
          alt="Afya Homecare"
          onError={() => setImageError(true)}
          className={cn(img, 'w-auto rounded-lg object-contain')}
        />
      </span>
    );
  }

  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <span
        aria-hidden="true"
        className={cn(
          box,
          'flex flex-none items-center justify-center border-[1.5px] border-gold bg-forest text-gold-soft',
        )}
      >
        <LogoMarkIcon />
      </span>
      {showWordmark && (
        <span
          className={cn(
            'font-serif font-semibold tracking-tight',
            text,
            variant === 'dark' ? 'text-cream' : 'text-ink',
          )}
        >
          AfyaHome Care
        </span>
      )}
    </span>
  );
}
