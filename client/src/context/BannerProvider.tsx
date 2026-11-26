import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { describeApiError } from '../lib/apiError';
import { BannerContext, type BannerContextValue, type BannerInput, type BannerItem } from './BannerContext';

const MAX_BANNERS = 4;
const SUCCESS_AUTO_DISMISS_MS = 6000;

export function BannerProvider({ children }: { children: ReactNode }) {
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const nextId = useRef(1);

  const dismissBanner = useCallback((id: number) => {
    setBanners((current) => current.filter((banner) => banner.id !== id));
  }, []);

  const clearBanners = useCallback(() => setBanners([]), []);

  const showBanner = useCallback(
    (banner: BannerInput) => {
      const id = nextId.current++;
      setBanners((current) => [...current, { ...banner, id }].slice(-MAX_BANNERS));
      if (banner.variant === 'success') {
        window.setTimeout(() => dismissBanner(id), SUCCESS_AUTO_DISMISS_MS);
      }
    },
    [dismissBanner],
  );

  const showError = useCallback(
    (error: unknown, fallbackTitle?: string) => {
      const description = describeApiError(error, fallbackTitle);
      showBanner({ variant: 'error', title: description.title, message: description.message, details: description.details });
    },
    [showBanner],
  );

  const value = useMemo<BannerContextValue>(
    () => ({ banners, showBanner, showError, dismissBanner, clearBanners }),
    [banners, showBanner, showError, dismissBanner, clearBanners],
  );

  return <BannerContext.Provider value={value}>{children}</BannerContext.Provider>;
}
