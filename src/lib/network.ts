/**
 * Network-Aware Adaptive Loading Utilities
 * Detects slow / constrained networks (Save-Data, 2G, slow-2g, 3G, low downlink, high RTT)
 * so images, prefetching, and secondary fetches adapt automatically.
 */

export type NetworkTier = 'slow' | 'medium' | 'fast';

export interface NetworkConnectionLike {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
}

export function getNavigatorConnection(): NetworkConnectionLike | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & {
    connection?: NetworkConnectionLike;
    mozConnection?: NetworkConnectionLike;
    webkitConnection?: NetworkConnectionLike;
  };
  return nav.connection || nav.mozConnection || nav.webkitConnection || null;
}

/**
 * Computes current network tier synchronously.
 * Defaults to 'fast' on SSR and browsers without Network Information API.
 */
export function getNetworkTier(): NetworkTier {
  const conn = getNavigatorConnection();
  if (!conn) return 'fast';

  if (conn.saveData) return 'slow';

  const effectiveType = (conn.effectiveType || '').toLowerCase();
  if (effectiveType === 'slow-2g' || effectiveType === '2g') {
    return 'slow';
  }

  if (typeof conn.downlink === 'number' && conn.downlink > 0 && conn.downlink < 0.75) {
    return 'slow';
  }

  if (typeof conn.rtt === 'number' && conn.rtt > 550) {
    return 'slow';
  }

  if (
    effectiveType === '3g' ||
    (typeof conn.downlink === 'number' && conn.downlink > 0 && conn.downlink < 2.0) ||
    (typeof conn.rtt === 'number' && conn.rtt > 280)
  ) {
    return 'medium';
  }

  return 'fast';
}

export function isSlowNetwork(): boolean {
  return getNetworkTier() === 'slow';
}

export function isConstrainedNetwork(): boolean {
  const tier = getNetworkTier();
  return tier === 'slow' || tier === 'medium';
}

export type ImageVariant = 'card' | 'detail' | 'thumb' | 'banner';

/**
 * Returns Next.js Image quality matched to the image variant and network speed.
 * All returned values are whitelisted in next.config.ts `images.qualities`.
 */
export function getAdaptiveImageQuality(variant: ImageVariant, tier: NetworkTier): number {
  if (tier === 'slow') {
    switch (variant) {
      case 'thumb':
        return 25;
      case 'card':
        return 25;
      case 'banner':
        return 25;
      case 'detail':
        return 35;
    }
  }

  if (tier === 'medium') {
    switch (variant) {
      case 'thumb':
        return 35;
      case 'card':
        return 45;
      case 'banner':
        return 45;
      case 'detail':
        return 55;
    }
  }

  switch (variant) {
    case 'thumb':
      return 55;
    case 'card':
      return 65;
    case 'banner':
      return 65;
    case 'detail':
      return 75;
  }
}

/**
 * Returns adaptive responsive `sizes` strings so slow connections request much smaller
 * image dimensions from `/_next/image`.
 */
export function getAdaptiveImageSizes(
  variant: ImageVariant,
  tier: NetworkTier,
  fallbackSizes?: string
): string {
  if (tier === 'slow') {
    switch (variant) {
      case 'thumb':
        return '48px';
      case 'card':
        return '(max-width: 640px) 240px, 256px';
      case 'banner':
        return '(max-width: 640px) 480px, 750px';
      case 'detail':
        return '(max-width: 640px) 384px, 640px';
    }
  }

  if (tier === 'medium') {
    switch (variant) {
      case 'thumb':
        return '64px';
      case 'card':
        return '(max-width: 640px) 360px, 320px';
      case 'banner':
        return '(max-width: 768px) 640px, 1080px';
      case 'detail':
        return '(max-width: 1024px) 640px, 750px';
    }
  }

  if (fallbackSizes) return fallbackSizes;

  switch (variant) {
    case 'thumb':
      return '80px';
    case 'card':
      return '(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 320px';
    case 'banner':
      return '100vw';
    case 'detail':
      return '(max-width: 1024px) 100vw, 50vw';
  }
}

/**
 * Rewrites known CDN/stock URLs (like Unsplash) to request smaller dimensions & WebP directly,
 * reducing both `/_next/image` upstream fetch time and fallback payload size.
 */
export function optimizeImageSrcForNetwork(
  src: string,
  variant: ImageVariant,
  tier: NetworkTier
): string {
  if (!src || typeof src !== 'string') return src;

  if (src.includes('images.unsplash.com')) {
    try {
      const url = new URL(src);
      const quality = getAdaptiveImageQuality(variant, tier);
      const maxWidth =
        tier === 'slow'
          ? variant === 'thumb'
            ? 120
            : variant === 'card'
              ? 360
              : variant === 'banner'
                ? 720
                : 640
          : tier === 'medium'
            ? variant === 'thumb'
              ? 160
              : variant === 'card'
                ? 480
                : variant === 'banner'
                  ? 1080
                  : 820
            : variant === 'thumb'
              ? 200
              : variant === 'card'
                ? 640
                : variant === 'banner'
                  ? 1440
                  : 1200;

      url.searchParams.set('auto', 'format');
      url.searchParams.set('fit', 'crop');
      url.searchParams.set('fm', 'webp');
      url.searchParams.set('w', String(maxWidth));
      url.searchParams.set('q', String(quality));
      return url.toString();
    } catch {
      return src;
    }
  }

  return src;
}

/**
 * Tiny inline SVG shimmer placeholder (< 250 bytes) for zero-flash instant card rendering.
 */
export const LIGHT_BLUR_DATA_URL =
  "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 10'%3E%3Crect width='16' height='10' fill='%23eef2f1'/%3E%3C/svg%3E";
