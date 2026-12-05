import { cn } from '../../lib/cn';

export interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  sm: { icon: 'h-9 w-9', title: 'text-[20px]', sub: 'text-[11px]', gap: 'gap-2.5' },
  md: { icon: 'h-11 w-11', title: 'text-[24px]', sub: 'text-[12px]', gap: 'gap-3' },
  lg: { icon: 'h-13 w-13', title: 'text-[28px]', sub: 'text-[13px]', gap: 'gap-3.5' },
} as const;

/**
 * Renders the Afya Homecare emblem (house roof, gold heart, medical cross,
 * and cradling hand) and stacked wordmark directly on light or dark surfaces
 * with no background box or border.
 */
export function BrandLogo({
  variant = 'light',
  size = 'md',
  showWordmark = true,
  className,
}: BrandLogoProps) {
  const { icon, title, sub, gap } = SIZE_CLASSES[size];
  const primaryColor = variant === 'dark' ? 'text-cream' : 'text-forest';
  const accentColor = variant === 'dark' ? 'text-gold-soft' : 'text-gold';
  const subtitleColor = variant === 'dark' ? 'text-[#d9e3db]' : 'text-forest/85';

  return (
    <span className={cn('inline-flex items-center select-none', gap, className)}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={cn(icon, 'flex-none')}
      >
        {/* House roof & chimney */}
        <path
          d="M10 25L32 7l22 18"
          stroke="currentColor"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={primaryColor}
        />
        <path
          d="M43 11v7"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          className={primaryColor}
        />

        {/* Four-pane window */}
        <g fill="currentColor" className={primaryColor}>
          <rect x="27.8" y="15.5" width="3.4" height="3.4" rx="0.5" />
          <rect x="32.8" y="15.5" width="3.4" height="3.4" rx="0.5" />
          <rect x="27.8" y="20.5" width="3.4" height="3.4" rx="0.5" />
          <rect x="32.8" y="20.5" width="3.4" height="3.4" rx="0.5" />
        </g>

        {/* Gold heart */}
        <path
          d="M32 46.5c-8.8-5.5-14-10.5-14-15.8 0-3.7 2.9-6.5 6.5-6.5 2.4 0 4.5 1.2 5.7 3.1.8 1.2 2.8 1.2 3.6 0 1.2-1.9 3.3-3.1 5.7-3.1 3.6 0 6.5 2.8 6.5 6.5 0 5.3-5.2 10.3-14 15.8z"
          stroke="currentColor"
          strokeWidth="3.8"
          strokeLinejoin="round"
          className={accentColor}
        />

        {/* Medical cross */}
        <path
          d="M32 30.5v9M27.5 35h9"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
          className={primaryColor}
        />

        {/* Cradling hand */}
        <path
          d="M11 39.5c1.2 9.8 9 16.8 20.2 16.8 8.3 0 15.6-4.2 19.8-10.8.8-1.2-.2-2.7-1.6-2.3-3 .9-6 2.5-9.2 4.3-3.5 2-7.6 2.3-11.3.9-2.8-1-5.6-2.7-8.2-5-3.1-2.6-6.2-3.8-9.7-3.9z"
          fill="currentColor"
          className={primaryColor}
        />
      </svg>

      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className={cn('font-serif font-semibold tracking-tight', title, primaryColor)}>
            Afya
          </span>
          <span className={cn('mt-0.5 font-sans font-medium tracking-[0.03em]', sub, subtitleColor)}>
            Homecare
          </span>
        </span>
      )}
    </span>
  );
}
