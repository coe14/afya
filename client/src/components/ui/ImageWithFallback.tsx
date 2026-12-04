import { useState, type ReactNode } from 'react';

export interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  fallback: ReactNode;
}

/**
 * Loads an image from public/ and switches cleanly to a designed fallback
 * if the file has not been added or fails to load.
 */
export function ImageWithFallback({ src, alt, className, fallback }: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <>{fallback}</>;
  }

  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} />;
}
