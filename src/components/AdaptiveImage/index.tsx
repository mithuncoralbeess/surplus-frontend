"use client";

import React, { useState, useEffect } from 'react';
import Image, { ImageProps } from 'next/image';
import { useNetworkQuality } from '../../hooks/useNetworkQuality';
import {
  ImageVariant,
  LIGHT_BLUR_DATA_URL,
  getAdaptiveImageQuality,
  getAdaptiveImageSizes,
  optimizeImageSrcForNetwork,
} from '../../lib/network';

export interface AdaptiveImageProps extends Omit<ImageProps, 'src' | 'quality' | 'placeholder'> {
  src: string;
  variant?: ImageVariant;
  /** Show instant lightweight blur placeholder and fade-in on load (default: true) */
  showBlurPlaceholder?: boolean;
  /** Override automatic network-based quality if needed */
  quality?: number;
}

/**
 * Network-Aware Adaptive Image component.
 * - Automatically serves low quality & compact dimensions on slow / 2G / 3G / Save-Data networks
 * - Uses Next.js AVIF/WebP image optimization for small payloads
 * - Displays an instant lightweight placeholder with smooth fade-in
 * - Gracefully falls back to direct unoptimized loading if `/_next/image` ever fails on an external URL
 */
const AdaptiveImage: React.FC<AdaptiveImageProps> = ({
  src,
  alt,
  variant = 'card',
  showBlurPlaceholder = true,
  sizes,
  quality,
  priority,
  className = '',
  onError,
  onLoad,
  unoptimized,
  ...rest
}) => {
  const { tier } = useNetworkQuality();
  const [fallbackUnoptimized, setFallbackUnoptimized] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Reset error/load states if src changes (e.g., gallery thumbnail switching)
  useEffect(() => {
    setFallbackUnoptimized(false);
    setLoaded(false);
  }, [src]);

  if (!src || !src.trim()) {
    return null;
  }

  const resolvedQuality = quality ?? getAdaptiveImageQuality(variant, tier);
  const resolvedSizes = getAdaptiveImageSizes(variant, tier, sizes);
  const rawOptimizedSrc = optimizeImageSrcForNetwork(src, variant, tier);
  const resolvedSrc =
    rawOptimizedSrc.includes(' ') && !rawOptimizedSrc.startsWith('data:') && !rawOptimizedSrc.startsWith('blob:')
      ? encodeURI(rawOptimizedSrc)
      : rawOptimizedSrc;

  // Data URLs & SVGs should skip Next.js image optimizer directly
  const isInlineOrSvg =
    resolvedSrc.startsWith('data:') ||
    resolvedSrc.startsWith('blob:') ||
    /\.svg(\?.*)?$/i.test(resolvedSrc);

  const shouldBypassOptimizer = Boolean(unoptimized || fallbackUnoptimized || isInlineOrSvg);

  const handleError: React.ReactEventHandler<HTMLImageElement> = (e) => {
    if (!shouldBypassOptimizer) {
      // Retry once directly without /_next/image optimizer before signaling failure
      setFallbackUnoptimized(true);
      return;
    }
    onError?.(e);
  };

  const handleLoad: React.ReactEventHandler<HTMLImageElement> = (e) => {
    setLoaded(true);
    onLoad?.(e);
  };

  return (
    <Image
      {...rest}
      src={resolvedSrc}
      alt={alt}
      sizes={resolvedSizes}
      quality={resolvedQuality}
      priority={priority}
      loading={priority ? undefined : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : undefined}
      unoptimized={shouldBypassOptimizer}
      placeholder={showBlurPlaceholder && !isInlineOrSvg ? 'blur' : 'empty'}
      blurDataURL={showBlurPlaceholder && !isInlineOrSvg ? LIGHT_BLUR_DATA_URL : undefined}
      onError={handleError}
      onLoad={handleLoad}
      className={`${className} ${
        showBlurPlaceholder && !priority
          ? `transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-90'}`
          : ''
      }`.trim()}
    />
  );
};

export default AdaptiveImage;
