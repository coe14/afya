import { useContext } from 'react';
import { BannerContext, type BannerContextValue } from '../context/BannerContext';

export function useBanner(): BannerContextValue {
  const context = useContext(BannerContext);
  if (!context) throw new Error('useBanner must be used inside <BannerProvider>');
  return context;
}
