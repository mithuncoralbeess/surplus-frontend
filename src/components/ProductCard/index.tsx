"use client";

import React, { useState, useRef, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, CheckCircle2, Package } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useCart } from '../../context/CartContext';
import { createProductUrl } from '../../lib/slugs';
import { catalogService, ProductItem } from '../../services/catalogService';
import { useNetworkQuality } from '../../hooks/useNetworkQuality';
import AdaptiveImage from '../AdaptiveImage';

export interface ProductCardProps {
  id?: string | number;
  sku?: string;
  image: string;
  category: string;
  title: string;
  moq: number;
  estQty: number;
  price: number;
  originalPrice?: number;
  offer?: string;
  currency?: string;
  isCertified?: boolean;
  isNew?: boolean;
  isLoading?: boolean;
  priority?: boolean;
  onAddRfq?: () => void;
  location?: string;
  inventory_location?: string;
  inventoryLocation?: string;
  inventory_city?: string;
  inventory_country?: string;
  city?: string;
  country?: string;
  [key: string]: any;
}

const ProductCard: React.FC<ProductCardProps> = ({
  id,
  sku,
  image,
  category,
  title,
  moq,
  estQty,
  price,
  originalPrice,
  offer,
  currency,
  isCertified = false,
  isNew = false,
  isLoading = false,
  priority = false,
  onAddRfq,
  location,
  inventory_location,
  inventoryLocation,
  inventory_city,
  inventory_country,
  city,
  country,
  ...rest
}) => {
  const router = useRouter();
  const { isSlow } = useNetworkQuality();
  const { formatPrice, convertToUsd } = useCurrency();
  const { addToCart, isInCart } = useCart();
  const [isRfqAdded, setIsRfqAdded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const prefetchedRef = useRef(false);

  const resolvedImage =
    (typeof image === 'string' && image.trim()) ||
    (Array.isArray(rest?.images) ? rest.images.find((img: any) => typeof img === 'string' && img.trim()) : '') ||
    '';

  useEffect(() => {
    setImageError(false);
  }, [resolvedImage]);

  const inCart = id ? isInCart(id) : false;
  const effectiveMoq = Math.max(1, Number(moq || 1));

  const formatDropString = (raw?: string) => {
    if (!raw) return null;
    const str = raw.trim();
    if (/open\s*to/i.test(str) || /droper/i.test(str)) {
      return null;
    }
    const matchPct = str.match(/(\d+(?:\.\d+)?)\s*%/);
    if (matchPct) {
      return `${Math.round(parseFloat(matchPct[1]))}% DROP`;
    }
    const num = parseFloat(str);
    if (!isNaN(num) && num > 0 && !str.includes(' ')) {
      return `${Math.round(num)}% DROP`;
    }
    if (str.toLowerCase().includes('drop')) {
      return str;
    }
    return null;
  };

  const effectiveCurrency = (typeof rest?.sourceCurrency === 'string' && rest.sourceCurrency.trim()) ? rest.sourceCurrency.trim() : (currency || 'USD');
  const effectivePrice = rest?.sourcePrice !== undefined ? Number(rest.sourcePrice) : price;
  const effectiveOriginalPrice = rest?.sourceOriginalPrice !== undefined ? Number(rest.sourceOriginalPrice) : originalPrice;

  const calculatedDrop = effectiveOriginalPrice && effectiveOriginalPrice > effectivePrice
    ? `${Math.round(((effectiveOriginalPrice - effectivePrice) / effectiveOriginalPrice) * 100)}% DROP`
    : null;
  const displayDrop = formatDropString(offer) || calculatedDrop;

  const handleAddRfq = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (onAddRfq) {
      onAddRfq();
    } else {
      const resolvedCategory = typeof category === 'object' && category !== null
        ? (category as any).name || (category as any).title || (category as any).slug || 'General'
        : String(category || 'General');

      addToCart({
        id: String(id || sku || title),
        productId: id,
        type: 'product',
        title: title || 'Wholesale Surplus Lot',
        category: resolvedCategory,
        quantity: effectiveMoq,
        unitPrice: convertToUsd(effectivePrice, effectiveCurrency),
        image: image || 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=400&auto=format&fit=crop&q=80',
        moq: effectiveMoq,
        estQty: estQty,
        sku: sku,
      });

      setIsRfqAdded(true);
      setTimeout(() => setIsRfqAdded(false), 2500);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm h-full">
        <div className="relative aspect-[3/2] w-full bg-gray-200 animate-pulse" />
        <div className="p-5 flex flex-col flex-1">
          <div className="flex items-center justify-between mb-3">
            <div className="h-3 bg-gray-200 rounded w-20 animate-pulse"></div>
            <div className="h-4 bg-gray-200 rounded-full w-10 animate-pulse"></div>
          </div>
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2 animate-pulse"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-2 animate-pulse"></div>
          <div className="h-3 bg-gray-200 rounded w-28 mb-4 animate-pulse"></div>

          <div className="mt-auto space-y-2 mb-4">
            <div className="flex justify-between items-center">
              <div className="h-3 bg-gray-200 rounded w-10 animate-pulse"></div>
              <div className="h-3 bg-gray-200 rounded w-8 animate-pulse"></div>
            </div>
            <div className="h-px w-full bg-gray-100"></div>
            <div className="flex justify-between items-center">
              <div className="h-3 bg-gray-200 rounded w-12 animate-pulse"></div>
              <div className="h-3 bg-gray-200 rounded w-10 animate-pulse"></div>
            </div>
            <div className="h-px w-full bg-gray-100"></div>
          </div>

          <div className="mb-4">
            <div className="h-6 bg-gray-200 rounded w-24 mb-1 animate-pulse"></div>
            <div className="h-3 bg-gray-200 rounded w-12 animate-pulse"></div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-auto">
            <div className="h-8 bg-gray-200 rounded-full animate-pulse"></div>
            <div className="h-8 bg-gray-200 rounded-full animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  const detectCountryFromText = (text: string): string => {
    if (!text) return '';
    const lower = text.toLowerCase();
    if (/\bindia\b|\bmaharashtra\b|\bmumbai\b|\bvasai\b|\bdelhi\b|\bbangalore\b|\bbengaluru\b|\bchennai\b|\bkolkata\b|\bhyderabad\b|\bpune\b|\bahmedabad\b|\bgujarat\b|\bkerala\b/i.test(lower)) {
      return 'India';
    }
    if (/\bunited arab emirates\b|\buae\b|\bdubai\b|\babu dhabi\b|\bsharjah\b|\bajman\b/i.test(lower)) {
      return 'United Arab Emirates';
    }
    if (/\bsaudi arabia\b|\bksa\b|\briyadh\b|\bjeddah\b|\bdammam\b|\bmecca\b|\bmedina\b/i.test(lower)) {
      return 'Saudi Arabia';
    }
    if (/\bqatar\b|\bdoha\b/i.test(lower)) {
      return 'Qatar';
    }
    if (/\bunited states\b|\busa\b|\bcalifornia\b|\btexas\b|\bnew york\b|\bflorida\b/i.test(lower)) {
      return 'United States';
    }
    if (/\bunited kingdom\b|\buk\b|\blondon\b/i.test(lower)) {
      return 'United Kingdom';
    }
    if (/\bgermany\b|\bberlin\b|\bmunich\b/i.test(lower)) {
      return 'Germany';
    }
    if (/\bchina\b|\bbeijing\b|\bshanghai\b|\bshenzhen\b/i.test(lower)) {
      return 'China';
    }
    if (/\bcanada\b/i.test(lower)) return 'Canada';
    if (/\bkuwait\b/i.test(lower)) return 'Kuwait';
    if (/\boman\b|\bmuscat\b/i.test(lower)) return 'Oman';
    if (/\bbahrain\b|\bmanama\b/i.test(lower)) return 'Bahrain';

    if (text.includes(',')) {
      const parts = text.split(',').map(p => p.trim()).filter(Boolean);
      const lastPart = parts[parts.length - 1];
      if (lastPart && !/\d{3,}/.test(lastPart) && lastPart.length < 35) {
        return lastPart;
      }
    }
    return '';
  };

  const cleanStr = (val: any) => {
    if (!val || typeof val !== 'string') return '';
    const trimmed = val.trim();
    if (trimmed.toLowerCase() === 'undefined' || trimmed.toLowerCase() === 'null') return '';
    return trimmed;
  };

  const explicitCountry = cleanStr(inventory_country) || cleanStr(country) || cleanStr(rest?.inventory_country) || cleanStr(rest?.country);
  const rawLocation = cleanStr(inventory_location) || cleanStr(inventoryLocation) || cleanStr(location) || cleanStr(rest?.inventory_location) || cleanStr(rest?.location);
  const cityStr = cleanStr(inventory_city) || cleanStr(city) || cleanStr(rest?.inventory_city) || cleanStr(rest?.city);

  // Always prioritize explicit inventory country over raw warehouse location string
  const detectedCountry = detectCountryFromText(rawLocation) || detectCountryFromText(cityStr);
  const displayLocation = explicitCountry || detectedCountry || rawLocation;

  const categoryText = typeof category === 'object' && category !== null
    ? (category as any).name || (category as any).title || (category as any).slug || ''
    : String(category || '');

  const cardTitle = (rest as any)?.seo?.h1 || (rest as any)?.seo?.product_title || title;
  const rawSeoLink = (rest as any)?.seo?.url || (rest as any)?.url;
  const productLink = rawSeoLink
    ? (rawSeoLink.startsWith('/') ? rawSeoLink : `/${rawSeoLink}`).replace(/\/+$/, '')
    : createProductUrl(categoryText, cardTitle || sku || id, sku || id);

  const primeProductData = useCallback(() => {
    if (!id && !sku && !title) return;
    catalogService.primeProduct(
      {
        ...rest,
        id: id ?? sku ?? title,
        sku,
        image,
        category: categoryText,
        title,
        moq: effectiveMoq,
        estQty,
        price,
        originalPrice,
        offer,
        currency,
        isCertified,
        isNew,
        location,
        inventory_location,
        inventory_country,
        inventory_city,
        country,
      } as ProductItem,
      productLink
    );
  }, [
    id, sku, image, categoryText, title, effectiveMoq, estQty, price,
    originalPrice, offer, currency, isCertified, isNew, location,
    inventory_location, inventory_country, inventory_city, country,
    productLink, rest,
  ]);

  const handleIntentPrefetch = useCallback(() => {
    primeProductData();
    if (!prefetchedRef.current && !isSlow && productLink) {
      prefetchedRef.current = true;
      try {
        router.prefetch(productLink);
      } catch {
        // Ignore prefetch errors
      }
    }
  }, [primeProductData, isSlow, productLink, router]);

  return (
    <div
      onPointerEnter={handleIntentPrefetch}
      className="group relative flex flex-col bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow h-full"
    >

      {/* Image Container */}
      <Link
        href={productLink}
        prefetch={isSlow ? false : undefined}
        onClick={primeProductData}
        className="relative aspect-[3/2] w-full bg-gray-50 overflow-hidden cursor-pointer block"
      >
        {resolvedImage && !imageError ? (
          <AdaptiveImage
            src={resolvedImage}
            alt={cardTitle}
            variant="card"
            fill
            priority={priority}
            sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 280px"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-emerald-50/60 to-gray-100/80 p-4 text-center select-none group-hover:scale-105 transition-transform duration-300">
            <div className="w-12 h-12 rounded-2xl bg-white/90 border border-emerald-100 flex items-center justify-center shadow-xs mb-2 text-[#0f7a61]">
              <Package className="w-6 h-6" />
            </div>
            <span className="text-[11px] font-bold text-gray-600 line-clamp-1 max-w-[85%] uppercase tracking-wider">
              {categoryText}
            </span>
            <span className="text-[10px] text-gray-400 font-medium">Surplus Certified</span>
          </div>
        )}

        {/* Drop Badge (Top Left as per modern standard) */}
        {displayDrop && (
          <div className="absolute top-3 left-3 bg-[#dc2626] text-white px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider shadow-xs flex items-center gap-1 z-10">
            <span>{displayDrop}</span>
          </div>
        )}

        {/* Certified Badge */}
        {isCertified && (
          <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-full border border-gray-100 flex items-center gap-1 shadow-xs z-10">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0f7a61]" />
            <span className="text-[10px] font-bold text-[#0f7a61] tracking-wide uppercase">SM Certified</span>
          </div>
        )}
      </Link>

      {/* Content Container */}
      <div className="p-4 sm:p-5 flex flex-col flex-1">

        {/* Category & New Badge */}
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-slate-500 font-medium truncate pr-2">
            {categoryText}
          </span>
          {isNew && (
            <span className="bg-[#e8f5f1] text-[#0f7a61] px-2 py-0.5 rounded-full text-[10px] font-bold">
              New
            </span>
          )}
        </div>

        {/* Title */}
        <Link href={productLink} prefetch={isSlow ? false : undefined} onClick={primeProductData}>
          <div className="font-bold !text-black text-black text-sm sm:text-[15px] leading-snug mb-3 line-clamp-2 min-h-[42px] cursor-pointer hover:text-[#0f7a61] transition-colors">
            {cardTitle}
          </div>
        </Link>

        {/* Specs Grid: Available in, MOQ, Est. Qty */}
        <div className="mt-auto space-y-1.5 text-xs text-slate-500 mb-4">
          {displayLocation && (
            <div className="flex items-center justify-between">
              <span>Available in</span>
              <span className="font-bold text-slate-900 truncate max-w-[140px] text-right" title={rawLocation || displayLocation}>
                {displayLocation}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span>MOQ</span>
            <span suppressHydrationWarning className="font-bold text-slate-900">{effectiveMoq.toLocaleString('en-US')}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Est. Qty</span>
            <span suppressHydrationWarning className="font-bold text-slate-900">{estQty.toLocaleString('en-US')}</span>
          </div>
        </div>

        {/* Price Row */}
        <div className="flex items-baseline flex-wrap gap-1.5 mb-4">
          <span suppressHydrationWarning className="text-xl sm:text-2xl font-black text-[#0f172a] leading-none">
            {formatPrice(effectivePrice, effectiveCurrency)}
          </span>
          {effectiveOriginalPrice && effectiveOriginalPrice > effectivePrice && (
            <span suppressHydrationWarning className="text-xs sm:text-sm text-slate-400 line-through font-medium ml-1">
              {formatPrice(effectiveOriginalPrice, effectiveCurrency)}
            </span>
          )}
          <span className="text-xs text-slate-500 ml-1">per unit</span>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2 mt-auto">
          <Link
            href={productLink}
            prefetch={isSlow ? false : undefined}
            onClick={primeProductData}
            className="border border-slate-300 bg-white text-slate-800 font-bold py-2.5 px-0 text-xs sm:text-sm w-full rounded-xl flex items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors"
          >
            View Details
          </Link>
          <button
            type="button"
            onClick={handleAddRfq}
            className={`font-bold py-2.5 px-0 text-xs sm:text-sm w-full rounded-xl flex items-center justify-center gap-1 cursor-pointer transition-all ${
              isRfqAdded
                ? '!bg-emerald-700 text-white'
                : inCart
                ? 'bg-[#0f7a61]/90 hover:bg-[#0c6651] text-white'
                : 'bg-[#0f7a61] hover:bg-[#0c6651] text-white'
            }`}
            title={inCart ? `In Basket (click to add ${effectiveMoq} more)` : 'Add to RFQ Basket'}
          >
            {isRfqAdded ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Added!</span>
              </>
            ) : inCart ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                <span>In Basket</span>
              </>
            ) : (
              <>
                <span>+</span> Add to RFQ
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};

export default React.memo(ProductCard);

