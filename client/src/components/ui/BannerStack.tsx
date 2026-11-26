import { useBanner } from '../../hooks/useBanner';
import { Banner } from './Banner';

/** Shows every active banner. Place it where messages should appear. */
export function BannerStack() {
  const { banners, dismissBanner } = useBanner();

  if (banners.length === 0) return null;

  return (
    <div className="mb-8 flex flex-col gap-3">
      {banners.map((banner) => (
        <Banner key={banner.id} banner={banner} onDismiss={dismissBanner} />
      ))}
    </div>
  );
}
