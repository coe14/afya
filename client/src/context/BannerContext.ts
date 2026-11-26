import { createContext } from 'react';

export type BannerVariant = 'success' | 'info' | 'error';

/** What a caller provides to show a banner. */
export interface BannerInput {
  variant: BannerVariant;
  title: string;
  message?: string;
  details?: string[];
}

export interface BannerItem extends BannerInput {
  id: number;
}

export interface BannerContextValue {
  banners: BannerItem[];
  showBanner(banner: BannerInput): void;
  /** Turns any error (validation, 401, 403, network...) into an error banner. */
  showError(error: unknown, fallbackTitle?: string): void;
  dismissBanner(id: number): void;
  clearBanners(): void;
}

export const BannerContext = createContext<BannerContextValue | null>(null);
