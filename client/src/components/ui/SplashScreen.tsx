import { useEffect, useState } from 'react';

const sessionKey = 'afya:intro-seen';

function shouldShow() {
  try {
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      sessionStorage.getItem(sessionKey) === null;
  } catch {
    // Skip the intro if browser privacy settings prevent session tracking.
    return false;
  }
}

export function SplashScreen() {
  const [visible, setVisible] = useState(shouldShow);

  useEffect(() => {
    if (!visible) return;
    try {
      sessionStorage.setItem(sessionKey, '1');
    } catch {
      // Storage may be readable but full.
    }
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
