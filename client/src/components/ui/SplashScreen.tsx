import { useEffect, useState } from 'react';

export function SplashScreen() {
  const [visible, setVisible] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    if (!visible) return;
    // Remove the overlay even if the browser cancels the animation.
    const timer = window.setTimeout(() => setVisible(false), 1900);
    return () => window.clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;
  return (
    <div className="afya-intro" aria-hidden="true"
      onAnimationEnd={event => {
        if (event.target === event.currentTarget) setVisible(false);
      }}>
      <div className="relative grid size-[min(15rem,84vmin)] place-content-center text-center">
        <span className="afya-ring" />
        <span className="font-serif text-[clamp(1.6rem,9vmin,2.5rem)] font-semibold leading-tight tracking-tight">AfyaHome</span>
        <span className="mt-1 pl-[0.35em] text-xs font-semibold uppercase tracking-[0.35em]">Care</span>
      </div>
    </div>
  );
}
