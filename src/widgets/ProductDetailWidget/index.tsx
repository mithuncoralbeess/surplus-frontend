"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  ShieldCheck, Tag, CheckCircle2, 
  Truck, AlertCircle, 
  Minus, Plus, ShoppingCart, Lock, ChevronRight, Check, Layers,
  List, MapPin, Globe, FileText, Info
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { catalogService, ProductItem } from '../../services/catalogService';
import { useCurrency } from '../../context/CurrencyContext';
import { useCart } from '../../context/CartContext';
import ProductCard from '../../components/ProductCard';
import AdaptiveImage from '../../components/AdaptiveImage';
import { ProductJsonLd, BreadcrumbJsonLd } from '../../components/StructuredData';
import { scrollToTop } from '../../lib/scroll';
import { slugify } from '../../lib/slugs';
import { isSlowNetwork } from '../../lib/network';

const VirtualWarehouseExplorer = dynamic(() => import('../../components/VirtualWarehouseExplorer'), { ssr: false });

interface ProductDetailWidgetProps {
  productId: string;
  category?: string;
  initialProduct?: ProductItem | null;
}

export default function ProductDetailWidget({ productId, category, initialProduct }: ProductDetailWidgetProps) {
  const router = useRouter();
  const { formatPrice, convertToUsd } = useCurrency();
  const { addToCart, openCartDrawer, isInCart } = useCart();

  const [product, setProduct] = useState<ProductItem | null>(
    () => initialProduct || catalogService.getCachedProductSync(productId) || null
  );
  const [relatedProducts, setRelatedProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState<boolean>(
    () => !(initialProduct || catalogService.getCachedProductSync(productId))
  );
  const [activeImage, setActiveImage] = useState<string>(
    () => initialProduct?.image || catalogService.getCachedProductSync(productId)?.image || ''
  );
  const [activeTab, setActiveTab] = useState<'overview' | 'specs' | 'shipping'>('overview');

  const inCart = Boolean(
    (product && (
      isInCart(product.id) ||
      (product.product_id && isInCart(product.product_id)) ||
      (product.sku && isInCart(product.sku)) ||
      isInCart(String(product.id || product.product_id || product.sku))
    )) ||
    (productId && isInCart(productId))
  );

  // Quantity State (MOQ from backend, minimum 1)
  const [quantity, setQuantity] = useState<number>(Math.max(1, Number(initialProduct?.moq || 1)));
  const [isRfqSent, setIsRfqSent] = useState<boolean>(false);

  useEffect(() => {
    if (!productId) return;
    let isMounted = true;

    // If the server already supplied initialProduct for this route, sync it immediately
    // and never wipe the rendered UI with a skeleton or re-fetch from the client.
    if (initialProduct) {
      setProduct(initialProduct);
      if (initialProduct.image) {
        setActiveImage(initialProduct.image);
      }
      setQuantity(Math.max(1, Number(initialProduct.moq || 1)));
      setLoading(false);
      catalogService.primeProduct(initialProduct, productId);
    } else {
      const normalizedId = productId.toLowerCase();
      const targetSlug = slugify(productId);
      const hasValidLocal = product && (
        String(product.id) === productId ||
        slugify(product.title) === targetSlug ||
        String(product.product_id || '').toLowerCase() === normalizedId ||
        String(product.sku || '').toLowerCase() === normalizedId ||
        (Boolean(product.seo?.slug) && product.seo!.slug!.toLowerCase() === normalizedId) ||
        (Boolean(product.seo?.h1) && slugify(product.seo!.h1) === targetSlug) ||
        (Boolean(product.seo?.product_title) && slugify(product.seo!.product_title) === targetSlug) ||
        (Boolean(product.seo?.url) && (product.seo!.url!.toLowerCase().endsWith(`/${normalizedId}`) || product.seo!.url!.toLowerCase().endsWith(`/${targetSlug}`)))
      );

      if (!hasValidLocal) {
        const cached = catalogService.getCachedProductSync(productId);
        if (cached) {
          setProduct(cached);
          if (cached.image) setActiveImage(cached.image);
          setQuantity(Math.max(1, Number(cached.moq || 1)));
          setLoading(false);
        } else {
          setLoading(true);
          catalogService.getProductById(productId, category)
            .then((data) => {
              if (isMounted) {
                setProduct(data);
                if (data?.image) {
                  setActiveImage(data.image);
                }
                const minMoq = Math.max(1, Number(data?.moq || 1));
                setQuantity(minMoq);
                setLoading(false);
              }
            })
            .catch((err) => {
              console.warn('[ProductDetailWidget] Error loading product:', err);
              if (isMounted) {
                setProduct(null);
                setLoading(false);
              }
            });
        }
      }
    }

    // Defer related products fetch so it never competes with hero image / critical content on slow networks
    const relCat = initialProduct?.category || product?.category || category || '';
    const relatedDelayMs = typeof window !== 'undefined' && isSlowNetwork() ? 1400 : 300;
    const relatedTimer = setTimeout(() => {
      if (!isMounted) return;
      catalogService.getProducts(relCat ? { category: relCat, limit: 8 } : { limit: 8 })
        .then((list) => {
          if (isMounted) {
            const currentSlug = slugify(productId);
            const filtered = list.filter(p => 
              String(p.id) !== productId &&
              slugify(p.title) !== currentSlug &&
              String(p.product_id || '').toLowerCase() !== productId.toLowerCase()
            );
            setRelatedProducts(filtered.slice(0, 4));
          }
        })
        .catch(() => {});
    }, relatedDelayMs);

    return () => {
      isMounted = false;
      clearTimeout(relatedTimer);
    };
  }, [productId, category, initialProduct]);

  const handleDecreaseQty = () => {
    const moq = Math.max(1, Number(product?.moq || 1));
    if (quantity > moq) {
      setQuantity(prev => prev - 1);
    }
  };

  const handleIncreaseQty = () => {
    const maxQty = product?.quantity || product?.estQty || 9999;
    if (quantity < maxQty) {
      setQuantity(prev => prev + 1);
    }
  };

  const handleQuantityInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const valStr = e.target.value;
    if (valStr === '') {
      setQuantity(0);
      return;
    }
    const val = parseInt(valStr, 10);
    if (!isNaN(val)) {
      const maxQty = product?.quantity || product?.estQty || 9999;
      if (val > maxQty) {
        setQuantity(maxQty);
      } else {
        setQuantity(val);
      }
    }
  };

  const handleQuantityInputBlur = () => {
    const minQty = Math.max(1, Number(product?.moq || 1));
    const maxQty = product?.quantity || product?.estQty || 9999;
    if (quantity < minQty) {
      setQuantity(minQty);
    } else if (quantity > maxQty) {
      setQuantity(maxQty);
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    if (inCart) {
      openCartDrawer();
      return;
    }
    const catName = typeof product.category === 'object' && product.category !== null
      ? (product.category as any)?.name || (product.category as any)?.title || 'Surplus Inventory'
      : String(product.category || 'Surplus Inventory');
    const unitPrice = product.sourcePrice !== undefined ? product.sourcePrice : (product.currentPrice || product.liquidatingPrice || product.price || 0);
    const addCurrencyCode = product.sourceCurrency || product.currency || 'USD';
    const minQty = Math.max(1, Number(product.moq || 1));
    const maxQty = product.quantity || product.estQty || 9999;
    const prodImage = activeImage || product.image || (product.images && product.images[0]) || '';
    const finalQty = Math.max(minQty, quantity);
    const displayTitle = product.seo?.h1 || product.seo?.product_title || product.title;

    addToCart({
      id: String(product.id || product.product_id || product.sku || productId),
      productId: product.id,
      type: 'product',
      title: displayTitle,
      category: catName,
      quantity: finalQty,
      unitPrice: convertToUsd(unitPrice, addCurrencyCode),
      image: prodImage,
      moq: minQty,
      estQty: maxQty,
      sku: product.product_id || product.sku,
      location: product.inventory_location || product.location,
    }, finalQty);

    setIsRfqSent(true);
    setTimeout(() => setIsRfqSent(false), 3500);
  };

  if (loading) {
    return (
      <main className="w-full min-h-screen bg-[#fcfbf7] pb-24 pt-6 animate-pulse">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 max-w-[1600px]">
          
          {/* Breadcrumbs Skeleton */}
          <div className="mb-6 flex items-center justify-between">
            <div className="h-4 bg-gray-200 rounded-lg w-64"></div>
          </div>

          {/* Product Hero Card Skeleton */}
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/90 shadow-sm p-4 sm:p-6 md:p-8 lg:p-10 xl:p-12 mb-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-10 lg:gap-12 items-start">
              
              {/* Left Column: Image Gallery Skeleton */}
              <div className="lg:col-span-6 space-y-4">
                <div className="aspect-[4/3] w-full bg-gray-200 rounded-2xl"></div>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-200 rounded-xl shrink-0"></div>
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-200 rounded-xl shrink-0"></div>
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-200 rounded-xl shrink-0"></div>
                </div>
                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-gray-100">
                  <div className="h-16 bg-gray-100 rounded-2xl"></div>
                  <div className="h-16 bg-gray-100 rounded-2xl"></div>
                  <div className="h-16 bg-gray-100 rounded-2xl"></div>
                </div>
              </div>

              {/* Right Column: Details & Actions Skeleton */}
              <div className="lg:col-span-6 space-y-6">
                <div>
                  <div className="flex gap-2 mb-3">
                    <div className="h-6 w-28 bg-gray-200 rounded-md"></div>
                    <div className="h-6 w-24 bg-gray-200 rounded-md"></div>
                  </div>
                  <div className="h-9 w-3/4 bg-gray-200 rounded-xl mb-3"></div>
                  <div className="h-4 w-1/2 bg-gray-200 rounded-lg"></div>
                </div>

                {/* Price Box Skeleton */}
                <div className="bg-gray-100 p-6 rounded-2xl h-24 flex items-center justify-between">
                  <div className="space-y-2">
                    <div className="h-3 w-32 bg-gray-200 rounded"></div>
                    <div className="h-8 w-44 bg-gray-200 rounded-lg"></div>
                  </div>
                  <div className="h-8 w-24 bg-gray-200 rounded-xl"></div>
                </div>

                {/* Quantity Stepper Skeleton */}
                <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 h-24 space-y-3">
                  <div className="h-4 w-40 bg-gray-200 rounded"></div>
                  <div className="h-10 w-full bg-gray-200 rounded-xl"></div>
                </div>

                {/* Action Buttons Skeleton */}
                <div className="space-y-3 pt-2">
                  <div className="h-12 sm:h-14 bg-gray-200 rounded-full"></div>
                  <div className="h-10 sm:h-12 bg-gray-200 rounded-full"></div>
                </div>

                {/* Specs List Skeleton */}
                <div className="pt-4 grid grid-cols-2 gap-3 border-t border-gray-100">
                  <div className="h-4 bg-gray-100 rounded"></div>
                  <div className="h-4 bg-gray-100 rounded"></div>
                  <div className="h-4 bg-gray-100 rounded"></div>
                  <div className="h-4 bg-gray-100 rounded"></div>
                </div>

              </div>
            </div>
          </div>

          {/* Tabbed Specs Section Skeleton */}
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/90 shadow-sm p-4 sm:p-6 md:p-8 lg:p-10">
            <div className="flex gap-3 border-b border-gray-100 pb-4 mb-6">
              <div className="h-10 w-36 bg-gray-200 rounded-full"></div>
              <div className="h-10 w-44 bg-gray-200 rounded-full"></div>
              <div className="h-10 w-48 bg-gray-200 rounded-full"></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              <div className="h-28 bg-gray-100 rounded-2xl"></div>
              <div className="h-28 bg-gray-100 rounded-2xl"></div>
              <div className="h-28 bg-gray-100 rounded-2xl"></div>
              <div className="h-28 bg-gray-100 rounded-2xl"></div>
            </div>
          </div>

        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <div className="w-full min-h-screen bg-[#fdfcf9] py-16 sm:py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-2xl text-center">
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 p-8 sm:p-12 shadow-sm">
            <AlertCircle className="w-12 h-12 sm:w-16 sm:h-16 text-rose-500 mx-auto mb-4" />
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold !text-black text-black mb-2">Product Listing Not Found</h2>
            <p className="text-gray-500 text-xs sm:text-sm md:text-base max-w-md mx-auto mb-6">
              The product you requested (ID: {productId}) is unavailable or may have been removed.
            </p>
            <button
              onClick={() => router.push('/buy/product')}
              className="px-6 py-3 bg-[#0f7a61] hover:bg-[#0c6651] text-white rounded-full font-bold text-xs sm:text-sm uppercase tracking-wider transition-colors cursor-pointer"
            >
              Back to Products
            </button>
          </div>
        </div>
      </div>
    );
  }

  const imagesList = Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : [product.image];

  const currentImage = activeImage || product.image;
  const currencyCode = product.sourceCurrency || product.currency || 'USD';
  const unitPrice = product.sourcePrice !== undefined ? product.sourcePrice : (product.currentPrice || product.price);
  const totalPrice = unitPrice * quantity;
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

  const msrpPrice = product.sourceOriginalPrice !== undefined ? product.sourceOriginalPrice : product.originalPrice;
  const discountPercent = msrpPrice && msrpPrice > unitPrice
    ? Math.round(((msrpPrice - unitPrice) / msrpPrice) * 100)
    : 0;
  const displayDrop = formatDropString(product.offer) || (discountPercent > 0 ? `${discountPercent}% DROP` : null);

  const displayTitle = product.seo?.h1 || product.seo?.product_title || product.title;
  const displayDescription = product.description || product.seo?.product_description || product.seo?.short_description || '';
  const canonicalUrl = product.seo?.url || `/buy/product/${encodeURIComponent(category || product.category || 'all')}/${encodeURIComponent(productId)}`;

  return (
    <main className="w-full min-h-screen bg-[#fcfbf7] pb-16 sm:pb-24 pt-4 sm:pt-6">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">

        {/* Breadcrumbs */}
        <div className="mb-4 sm:mb-6 flex items-center justify-between text-xs sm:text-sm text-gray-500 font-medium">
          <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none">
            <Link href="/" className="hover:text-gray-900 transition-colors shrink-0">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 shrink-0" />
            <Link href="/browse" className="hover:text-gray-900 transition-colors shrink-0">Buy</Link>
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 shrink-0" />
            <Link href="/buy/product" className="hover:text-gray-900 transition-colors shrink-0">Product</Link>
            {product.category && (
              <>
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 shrink-0" />
                <Link 
                  href={`/buy/${slugify(product.category)}`}
                  className="hover:text-[#0f7a61] transition-colors shrink-0 font-medium truncate max-w-[140px] sm:max-w-[200px]"
                >
                  {product.category}
                </Link>
              </>
            )}
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 shrink-0" />
            <span className="text-gray-900 font-bold truncate max-w-[180px] sm:max-w-[240px] md:max-w-xs lg:max-w-md">{displayTitle}</span>
          </div>
        </div>

        {/* Structured Data: Product & BreadcrumbList */}
        <ProductJsonLd
          name={displayTitle}
          description={displayDescription || `Verified wholesale surplus lot: ${displayTitle}`}
          image={currentImage}
          price={convertToUsd(unitPrice, currencyCode)}
          priceCurrency="USD"
          sku={product.sku || String(product.id)}
          brand={product.brand || 'Surplus Market'}
          condition={product.condition || 'New / Overstock'}
          availability="InStock"
          url={canonicalUrl}
        />
        <BreadcrumbJsonLd
          items={[
            { name: 'Home', url: '/' },
            { name: 'Buy', url: '/browse' },
            { name: 'Product', url: '/buy/product' },
            ...(product.category ? [{ name: product.category, url: `/buy/${slugify(product.category)}` }] : []),
            { name: displayTitle, url: canonicalUrl },
          ]}
        />

        {/* Main Product Hero Layout (E-Commerce Integrated PDP) */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/90 shadow-sm p-4 sm:p-6 lg:p-8 mb-8 sm:mb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-start">

            {/* Left Column: Image Gallery (6 cols) */}
            <div className="lg:col-span-6 space-y-4">
              <div className="relative aspect-[4/3] w-full bg-gray-50 rounded-xl sm:rounded-2xl border border-gray-100 overflow-hidden shadow-xs group">
                <AdaptiveImage
                  src={currentImage}
                  alt={displayTitle}
                  variant="detail"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                  priority
                />

                {/* Badges */}
                <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex flex-wrap gap-2 z-10">
                  <span className="bg-white/95 backdrop-blur-md px-2.5 py-1 sm:px-3 sm:py-1 rounded-full border border-emerald-200 text-[10px] sm:text-xs font-extrabold text-[#0a5c48] shadow-xs flex items-center gap-1.5 uppercase tracking-wider">
                    <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0f7a61]" /> Verified Surplus
                  </span>
                  {product.isNew && (
                    <span className="bg-[#0f7a61] text-white px-2.5 py-1 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-extrabold uppercase shadow-xs">
                      New Arrival
                    </span>
                  )}
                  {displayDrop && (
                    <span className="bg-rose-500 text-white px-2.5 py-1 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-extrabold uppercase shadow-xs flex items-center gap-1">
                      <Tag className="w-3 h-3" />
                      <span>{displayDrop}</span>
                    </span>
                  )}
                </div>

              </div>

              {/* Thumbnails Row */}
              {imagesList.length > 1 && (
                <div className="flex items-center gap-2.5 sm:gap-3 overflow-x-auto p-2 scrollbar-thin scrollbar-thumb-gray-200">
                  {imagesList.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImage(imgUrl)}
                      className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl transition-all cursor-pointer shrink-0 p-0.5 border-2 ${
                        currentImage === imgUrl ? 'border-[#0f7a61] ring-2 ring-[#0f7a61]/20 scale-105' : 'border-gray-200 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <div className="relative w-full h-full rounded-[9px] overflow-hidden">
                        <AdaptiveImage
                          src={imgUrl}
                          alt={`Thumbnail ${idx + 1}`}
                          variant="thumb"
                          fill
                          sizes="(max-width: 640px) 64px, 80px"
                          className="object-cover"
                        />
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Trust Features Strip */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-3 sm:pt-4 border-t border-gray-100 text-center">
                <div className="p-2 sm:p-3 bg-gray-50/80 rounded-xl sm:rounded-2xl border border-gray-100 flex flex-col items-center">
                  <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#0f7a61] mb-1" />
                  <span className="text-[10px] sm:text-xs font-bold text-gray-800">Verified Inspection</span>
                  <span className="text-[9px] sm:text-[10px] text-gray-400">Pre-screened</span>
                </div>
                <div className="p-2 sm:p-3 bg-gray-50/80 rounded-xl sm:rounded-2xl border border-gray-100 flex flex-col items-center">
                  <Truck className="w-4 h-4 sm:w-5 sm:h-5 text-[#0f7a61] mb-1" />
                  <span className="text-[10px] sm:text-xs font-bold text-gray-800">Freight Dispatch</span>
                  <span className="text-[9px] sm:text-[10px] text-gray-400">48-72 hr shipping</span>
                </div>
                <div className="p-2 sm:p-3 bg-gray-50/80 rounded-xl sm:rounded-2xl border border-gray-100 flex flex-col items-center">
                  <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-[#0f7a61] mb-1" />
                  <span className="text-[10px] sm:text-xs font-bold text-gray-800">Payment Security</span>
                  <span className="text-[9px] sm:text-[10px] text-gray-400">Protected funds</span>
                </div>
              </div>
            </div>

            {/* Right Column: Integrated E-commerce Product Details & Purchase Controls (6 cols) */}
            <div className="lg:col-span-6 space-y-4 sm:space-y-6">
              
              {/* Category & Title Header */}
              <div>
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-[#0a5c48] bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200/60">
                    {product.category}
                  </span>
                  {product.subCategory && (
                    <span className="text-[10px] sm:text-xs font-semibold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-md">
                      {product.subCategory}
                    </span>
                  )}
                </div>

                <h1 className="!text-2xl sm:!text-[28px] lg:!text-[32px] !font-extrabold !text-gray-900 text-gray-900 leading-tight tracking-tight mb-2 sm:mb-3">
                  {displayTitle}
                </h1>

                {/* Subheader: Stock Row (above), Location Row (below without Location: prefix - conditional on API data) */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center gap-3 text-xs sm:text-sm text-gray-600 flex-wrap">
                    <span className="text-emerald-700 font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span>In Stock ({product.quantity || product.estQty} Units)</span>
                    </span>
                  </div>

                  {Boolean(product.inventory_location || product.location || product.inventory_country || product.country) && (
                    <div className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-800 font-bold">
                      <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                      <span>
                        {(() => {
                          const loc = product.inventory_location || product.location || '';
                          const country = product.inventory_country || product.country || '';
                          if (loc && country && !loc.toLowerCase().includes(country.toLowerCase())) {
                            return `${loc}, ${country}`;
                          }
                          return loc || country;
                        })()}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Dynamic Price Banner */}
              <div className="bg-[#f8faf9] p-4 sm:p-5 rounded-xl sm:rounded-2xl border border-emerald-100 flex flex-col gap-2.5">
                <div>
                  <div className="text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Price</div>
                  <div className="flex items-baseline gap-2.5 sm:gap-3 flex-wrap">
                    <span suppressHydrationWarning className="text-xl sm:text-2xl lg:text-[30px] font-black text-[#0f7a61]">
                      {formatPrice(unitPrice, currencyCode)}
                    </span>
                    <span className="text-xs sm:text-sm text-gray-500 font-bold">/ unit</span>
                    {msrpPrice && msrpPrice > unitPrice && (
                      <span suppressHydrationWarning className="text-xs sm:text-sm text-gray-500 line-through font-semibold">
                        MSRP {formatPrice(msrpPrice, currencyCode)}
                      </span>
                    )}
                    {displayDrop && (
                      <span className="bg-rose-50 border border-rose-200 text-rose-700 px-2.5 py-0.5 rounded-full text-xs font-extrabold flex items-center gap-1 shadow-xs">
                        <Tag className="w-3 h-3 text-rose-600" />
                        <span>{displayDrop}</span>
                      </span>
                    )}
                  </div>
                </div>
                <p className="flex items-start gap-1.5 text-[11px] sm:text-xs text-gray-500 leading-relaxed pt-2 border-t border-emerald-100/80">
                  <Info className="w-3.5 h-3.5 text-[#0f7a61] shrink-0 mt-0.5" />
                  <span>
                    Note: Prices may vary slightly due to currency conversion rates, which are updated every 24 hours.
                  </span>
                </p>
              </div>

              {/* Quantity Stepper & Subtotal Calculation */}
              <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-200/90 p-4 sm:p-5 lg:p-6 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="text-xs sm:text-sm font-bold text-gray-700 uppercase tracking-wider">
                    Select Quantity (MOQ: {Math.max(1, Number(product.moq || 1))} units)
                  </label>
                  <span className="text-xs sm:text-sm text-gray-500">
                    Max Available: <strong className="text-gray-900">{product.quantity || product.estQty} units</strong>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 flex-wrap pt-1">
                  {/* Stepper Input */}
                  <div className="inline-flex items-center bg-gray-50 border border-gray-300 rounded-full p-1 shadow-xs">
                    <button
                      type="button"
                      onClick={handleDecreaseQty}
                      disabled={quantity <= Math.max(1, Number(product.moq || 1))}
                      className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-white hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-gray-800 transition-colors cursor-pointer shadow-xs"
                    >
                      <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                    <input
                      type="number"
                      min={Math.max(1, Number(product.moq || 1))}
                      max={product.quantity || product.estQty || 9999}
                      value={quantity === 0 ? '' : quantity}
                      onChange={handleQuantityInputChange}
                      onBlur={handleQuantityInputBlur}
                      className="w-14 sm:w-16 md:w-20 text-center font-extrabold text-gray-900 text-sm sm:text-base md:text-lg xl:text-xl bg-transparent border-none focus:outline-none focus:ring-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      onClick={handleIncreaseQty}
                      disabled={quantity >= (product.quantity || product.estQty || 9999)}
                      className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-white hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-gray-800 transition-colors cursor-pointer shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                  </div>

                  {/* Computed Price */}
                  <div className="text-right">
                    <span className="text-[10px] sm:text-xs md:text-sm text-gray-400 block font-medium">Subtotal ({quantity} units):</span>
                    <span suppressHydrationWarning className="text-lg sm:text-xl md:text-2xl xl:text-[28px] font-black text-gray-900">
                      {formatPrice(totalPrice, currencyCode)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons Row */}
              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={inCart ? openCartDrawer : handleAddToCart}
                  className={`w-full py-3 sm:py-3.5 px-6 rounded-full font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm hover:shadow-md ${
                    isRfqSent
                      ? 'bg-emerald-700 text-white border border-emerald-700'
                      : inCart
                      ? 'bg-[#0f7a61] hover:bg-[#0c6651] text-white border border-[#0f7a61]'
                      : 'bg-[#0f7a61] hover:bg-[#0c6651] text-white border border-[#0f7a61]'
                  }`}
                  title={inCart ? 'Already added to RFQ Basket. Click to view basket.' : 'Add to RFQ Basket'}
                >
                  {isRfqSent ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-200" />
                      <span>Added to RFQ Basket!</span>
                    </>
                  ) : inCart ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-200" />
                      <span>In RFQ Basket (View Basket)</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span>+ Add to RFQ List</span>
                    </>
                  )}
                </button>

                {(isRfqSent || inCart) && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs sm:text-sm font-bold text-[#0a5c48] text-center animate-fade-in flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{isRfqSent ? `Added ${quantity} unit(s) to RFQ Basket!` : 'Item is already in your RFQ Basket!'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={openCartDrawer}
                      className="px-3 py-1 bg-[#0f7a61] text-white rounded-full text-xs font-bold hover:bg-[#0c6651] transition-colors cursor-pointer shrink-0"
                    >
                      View Basket
                    </button>
                  </div>
                )}
              </div>

              {/* Highlights */}
              <div className="pt-2 grid grid-cols-2 gap-2.5 text-xs sm:text-sm border-t border-gray-100">
                <div className="flex items-center gap-2 text-gray-700 font-medium">
                  <Check className="w-4 h-4 text-[#0f7a61] shrink-0" />
                  <span>Verified B2B Stock</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700 font-medium">
                  <Check className="w-4 h-4 text-[#0f7a61] shrink-0" />
                  <span>Immediate Manifest</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700 font-medium">
                  <Check className="w-4 h-4 text-[#0f7a61] shrink-0" />
                  <span>Volume Discounts</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700 font-medium">
                  <Check className="w-4 h-4 text-[#0f7a61] shrink-0" />
                  <span>Buyer Protection</span>
                </div>
              </div>

            </div>

          </div>
        </div>

        {/* Tabbed Product Details Section (Overview / Specifications / Shipping) */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/90 shadow-sm p-4 sm:p-6 md:p-8 lg:p-10 xl:p-12 2xl:p-14 mb-10 sm:mb-12">
          
          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 sm:gap-3 border-b border-gray-200 pb-3 overflow-x-auto scrollbar-none">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition-all cursor-pointer shrink-0 ${
                activeTab === 'overview'
                  ? 'bg-[#0f7a61] text-white shadow-xs'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              Product Overview
            </button>
            <button
              onClick={() => setActiveTab('specs')}
              className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition-all cursor-pointer shrink-0 ${
                activeTab === 'specs'
                  ? 'bg-[#0f7a61] text-white shadow-xs'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              Technical Specifications
            </button>
            <button
              onClick={() => setActiveTab('shipping')}
              className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition-all cursor-pointer shrink-0 ${
                activeTab === 'shipping'
                  ? 'bg-[#0f7a61] text-white shadow-xs'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              Shipping, Warranty & Documents
            </button>
          </div>

          {/* Tab Content */}
          <div className="pt-6 sm:pt-8">
            {/* TAB 1: PRODUCT OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Description Card */}
                <div className="bg-white border border-gray-200/90 shadow-sm rounded-2xl p-5 sm:p-6">
                  <div className="flex items-center gap-2 text-gray-800 font-extrabold text-xs sm:text-sm uppercase tracking-wider mb-3">
                    <FileText className="w-4 h-4 text-[#0f7a61]" />
                    <span>DESCRIPTION</span>
                  </div>
                  <p className="text-xs sm:text-sm md:text-base font-medium text-gray-800 leading-relaxed whitespace-pre-wrap">
                    {displayDescription || `High-quality surplus ${product.category} stock available for immediate liquidation. Pre-inspected inventory stored in climate-controlled warehouse facilities.`}
                  </p>
                </div>

                {/* Reason to Sell Card */}
                {product.reason_to_sell && (
                  <div className="bg-amber-50/70 border border-amber-200/80 shadow-xs rounded-2xl p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-amber-900 font-extrabold text-xs sm:text-sm uppercase tracking-wider mb-3">
                      <Info className="w-4 h-4 text-amber-600" />
                      <span>REASON TO SELL</span>
                    </div>
                    <p className="text-xs sm:text-sm md:text-base font-semibold text-gray-900">
                      {product.reason_to_sell}
                    </p>
                  </div>
                )}

                {/* Overview Summary Grid */}
                <div className="pt-4 border-t border-gray-200/80">
                  <div className="flex items-center gap-2 text-gray-800 font-extrabold text-xs sm:text-sm uppercase tracking-wider mb-4">
                    <Layers className="w-4 h-4 text-[#0f7a61]" />
                    <span>AT A GLANCE</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
                    <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">Category</span>
                      <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900">{product.category}</span>
                    </div>

                    {product.subCategory && (
                      <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5">
                        <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">Subcategory</span>
                        <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900">{product.subCategory}</span>
                      </div>
                    )}

                    <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">Brand Name</span>
                      <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900">{product.brand || 'Enterprise'}</span>
                    </div>

                    <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">Stock Condition</span>
                      <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900">{product.condition || 'Surplus / New'}</span>
                    </div>

                    <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">Total Available Quantity</span>
                      <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900">{product.quantity || product.estQty} Units</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-gray-200/80">
                  <div className="p-4 sm:p-5 bg-white rounded-2xl border border-gray-200/90 shadow-xs">
                    <div className="font-bold text-gray-900 text-xs sm:text-sm uppercase tracking-wider mb-1">Authenticity</div>
                    <p className="text-xs sm:text-sm text-gray-600">Guaranteed authentic surplus sourced directly from authorized suppliers.</p>
                  </div>
                  <div className="p-4 sm:p-5 bg-white rounded-2xl border border-gray-200/90 shadow-xs">
                    <div className="font-bold text-gray-900 text-xs sm:text-sm uppercase tracking-wider mb-1">Packaging</div>
                    <p className="text-xs sm:text-sm text-gray-600">Original manufacturer master cartons or standardized liquidation packaging.</p>
                  </div>
                  <div className="p-4 sm:p-5 bg-white rounded-2xl border border-gray-200/90 shadow-xs">
                    <div className="font-bold text-gray-900 text-xs sm:text-sm uppercase tracking-wider mb-1">Inspection Status</div>
                    <p className="text-xs sm:text-sm text-gray-600">Grade A pre-screened condition ready for immediate freight dispatch.</p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: TECHNICAL SPECIFICATIONS */}
            {activeTab === 'specs' && (
              <div className="space-y-6">
                <div>
                  <div className="flex items-center gap-2 text-gray-800 font-extrabold text-xs sm:text-sm uppercase tracking-wider mb-5">
                    <List className="w-4 h-4 text-[#0f7a61]" />
                    <span>TECHNICAL HARDWARE SPECIFICATIONS</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
                    {/* Product Name */}
                    <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                        PRODUCT NAME
                      </span>
                      <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900 leading-snug">{displayTitle}</span>
                    </div>

                    {/* Brand Name */}
                    <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                        BRAND NAME
                      </span>
                      <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900">{product.brand || 'N/A'}</span>
                    </div>

                    {/* Model No / Part No */}
                    <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                        MODEL NO. / PART NO.
                      </span>
                      <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900 font-mono">{product.model || 'N/A'}</span>
                    </div>

                    {/* Manufacturing Country */}
                    <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                        MANUFACTURING COUNTRY
                      </span>
                      <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900">{product.manufacturing_country || 'N/A'}</span>
                    </div>

                    {/* Manufacturing Year */}
                    <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                        MANUFACTURING YEAR
                      </span>
                      <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900">{product.manufacturing_year || 'N/A'}</span>
                    </div>

                    {/* Dimensions */}
                    <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                        DIMENSIONS
                      </span>
                      <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900">{product.dimensions || 'N/A'}</span>
                    </div>

                    {/* Expiry Date */}
                    <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                        EXPIRY DATE
                      </span>
                      <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900">{product.expiry_date || 'N/A'}</span>
                    </div>

                    {/* Stock Condition */}
                    <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                        STOCK CONDITION
                      </span>
                      <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900">{product.condition || 'Surplus / New'}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SHIPPING, WARRANTY & DOCUMENTS */}
            {activeTab === 'shipping' && (
              <div className="space-y-6">
                <div>
                  <div className="flex items-center gap-2 text-gray-800 font-extrabold text-xs sm:text-sm uppercase tracking-wider mb-5">
                    <Truck className="w-4 h-4 text-[#0f7a61]" />
                    <span>INVENTORY LOCATION, WARRANTY & CERTIFICATES</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-6">
                    {/* Inventory Country */}
                    {Boolean(product.inventory_country || product.country) && (
                      <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                        <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                          INVENTORY COUNTRY
                        </span>
                        <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900 flex items-center gap-1.5">
                          <Globe className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>{product.inventory_country || product.country}</span>
                        </span>
                      </div>
                    )}

                    {/* Inventory Location */}
                    {Boolean(product.inventory_location || product.location) && (
                      <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                        <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                          INVENTORY LOCATION
                        </span>
                        <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900 flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                          <span>{product.inventory_location || product.location}</span>
                        </span>
                      </div>
                    )}

                    {/* Warranty */}
                    <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                        WARRANTY
                      </span>
                      <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900">{product.warranty || 'No'}</span>
                    </div>

                    {/* 3rd Party Certificate */}
                    <div className="bg-white border border-gray-200/90 shadow-xs rounded-2xl p-4 sm:p-5 flex flex-col justify-between items-start">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                        3RD PARTY CERTIFICATE
                      </span>
                      <span className={`px-3 py-1 rounded-md text-xs font-black uppercase ${
                        product.third_party_certificate ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-700'
                      }`}>
                        {product.third_party_certificate ? 'Yes' : 'No'}
                      </span>
                    </div>

                    {/* Warranty Document */}
                    <div className="bg-[#f4f7f9]/80 border border-gray-100 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                        WARRANTY DOCUMENT
                      </span>
                      <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900">
                        {product.warranty_document ? (
                          <a href={product.warranty_document} target="_blank" rel="noopener noreferrer" className="text-[#0f7a61] underline hover:text-[#0c6651]">View Warranty Document</a>
                        ) : 'N/A'}
                      </span>
                    </div>

                    {/* Certificate / 3rd Party Documents */}
                    <div className="bg-[#f4f7f9]/80 border border-gray-100 rounded-2xl p-4 sm:p-5 flex flex-col justify-between sm:col-span-2">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                        THIRD PARTY CERTIFICATE & INSPECTION DOCUMENTS
                      </span>
                      <span className="text-xs sm:text-sm md:text-base font-extrabold text-gray-900">
                        {product.third_party_documents ? (
                          <a href={product.third_party_documents} target="_blank" rel="noopener noreferrer" className="text-[#0f7a61] underline hover:text-[#0c6651]">View Inspection & Certificate Docs</a>
                        ) : 'Available upon quote request'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-[#f4f7f9]/80 border border-gray-100 rounded-2xl p-5 sm:p-6 space-y-3">
                  <h4 className="font-extrabold !text-black !text-black text-black text-xs sm:text-sm md:text-base">Freight Dispatch & Payment Protection Policy</h4>
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                    All orders placed through Surplus Market include verified freight routing and buyer protection.
                  </p>
                  <ul className="space-y-2 text-xs sm:text-sm list-disc pl-5 text-gray-600">
                    <li><strong>Freight Dispatch:</strong> Orders dispatch within 48 to 72 hours following buyer inspection approval.</li>
                    <li><strong>Payment Protection:</strong> Buyer payments are securely processed and protected until freight verification and dispatch are completed.</li>
                    <li><strong>International Shipping:</strong> Export customs clearance documents and certificates of origin can be requested upon quote submission.</li>
                  </ul>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Virtual Warehouse Explorer (Interactive Lot SKU Grid & Valuation) */}
        {product.type === 'lot' && (
          <VirtualWarehouseExplorer
            lotId={product.id}
            initialLot={product}
            currency={product.currency || 'USD'}
            className="mb-10 sm:mb-12"
          />
        )}

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <div className="space-y-6 pt-4 sm:pt-6">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <h3 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-extrabold !text-black text-black tracking-tight">
                  Similar Wholesale Deals
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 font-medium">
                  More surplus inventory in {product.category}
                </p>
              </div>
              <Link 
                href={`/buy/${slugify(product.category)}`}
                className="text-xs sm:text-sm font-extrabold text-[#0f7a61] hover:text-[#0c6651] flex items-center gap-1"
              >
                <span>View All In Category</span>
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
              {relatedProducts.map((relProduct) => (
                <ProductCard
                  key={relProduct.id}
                  id={relProduct.id}
                  sku={relProduct.sku}
                  image={relProduct.image}
                  category={relProduct.category}
                  title={relProduct.title}
                  moq={relProduct.moq}
                  estQty={relProduct.quantity || relProduct.estQty}
                  price={relProduct.currentPrice || relProduct.price}
                  originalPrice={relProduct.originalPrice || relProduct.previousPrice}
                  offer={relProduct.offer}
                  currency={relProduct.currency}
                  sourcePrice={relProduct.sourcePrice}
                  sourceOriginalPrice={relProduct.sourceOriginalPrice}
                  sourceCurrency={relProduct.sourceCurrency}
                  location={relProduct.inventory_location || relProduct.location}
                  country={(relProduct as any).inventory_country || (relProduct as any).country}
                  inventory_country={(relProduct as any).inventory_country || (relProduct as any).country}
                  inventory_location={(relProduct as any).inventory_location || relProduct.location}
                  isCertified={relProduct.isCertified}
                  isNew={relProduct.isNew}
                />
              ))}
            </div>
          </div>
        )}

      </div>
    </main>
  );
}
