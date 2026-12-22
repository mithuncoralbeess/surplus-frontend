"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { 
  Sparkles, Grid, List, Search, Clock, X, Trash2, Package, Boxes
} from 'lucide-react';
import { 
  fetchSemanticSearchResults,
  AiSearchResultItem, 
  AiSearchResponse 
} from '../../lib/aiSearchEngine';
import {
  RecentHistoryCardItem,
  SEARCH_HISTORY_UPDATED_EVENT,
  getRecentHistoryCards,
  getRecentSearchQueries,
  saveRecentSearchQuery,
  removeRecentSearchQuery,
  clearRecentSearchQueries,
  recordClickedSearchCard,
  removeRecentHistoryCard,
  clearRecentHistoryCards,
} from '../../lib/browseHistory';
import { catalogService, ProductItem, LotItem } from '../../services/catalogService';
import { getCategoryIconPath } from '../../data/categoryIcons';
import ProductCard from '../../components/ProductCard';
import LotCard from '../../components/LotCard';
import BrowseSourcingDesk from '../BrowseSourcingDesk';
import { useAppSelector } from '../../store';

interface BrowseResultsProps {
  initialNewArrivalProducts?: ProductItem[];
  initialFeaturedProducts?: ProductItem[];
  initialNewArrivalLots?: LotItem[];
  initialFeaturedLots?: LotItem[];
}

const BrowseResults: React.FC<BrowseResultsProps> = ({
  initialNewArrivalProducts = [],
  initialFeaturedProducts = [],
  initialNewArrivalLots = [],
  initialFeaturedLots = [],
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { categories: reduxCategories } = useAppSelector((state) => state.categories);

  const query = searchParams.get('q') || '';
  const mode = (searchParams.get('mode') as 'ai' | 'sku') || 'ai';

  const [sortBy, setSortBy] = useState<'relevance' | 'price_asc' | 'price_desc' | 'discount_desc'>('relevance');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [historyTab, setHistoryTab] = useState<'all' | 'product' | 'lot'>('all');
  const [newArrivalsTab, setNewArrivalsTab] = useState<'products' | 'lots'>('products');
  const [featuredTab, setFeaturedTab] = useState<'products' | 'lots'>('products');
  const [recentCards, setRecentCards] = useState<RecentHistoryCardItem[]>([]);
  const [recentQueries, setRecentQueries] = useState<string[]>([]);

  const [newArrivalProducts, setNewArrivalProducts] = useState<ProductItem[]>(initialNewArrivalProducts);
  const [featuredProducts, setFeaturedProducts] = useState<ProductItem[]>(initialFeaturedProducts);
  const [newArrivalLots, setNewArrivalLots] = useState<LotItem[]>(initialNewArrivalLots);
  const [featuredLots, setFeaturedLots] = useState<LotItem[]>(initialFeaturedLots);
  const [loadingCurated, setLoadingCurated] = useState<boolean>(
    initialNewArrivalProducts.length === 0 && initialFeaturedProducts.length === 0
  );

  const [searchResult, setSearchResult] = useState<AiSearchResponse>({
    query: '',
    intent: { rawQuery: '', cleanedQuery: '', confidence: 1 },
    results: [],
    totalCount: 0,
    executionMs: 0,
    mode: 'ai',
    availableCategories: [],
    priceRange: { min: 0, max: 0 }
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(query.trim()));

  const syncHistoryFromStorage = useCallback(() => {
    setRecentCards(getRecentHistoryCards());
    setRecentQueries(getRecentSearchQueries());
  }, []);

  useEffect(() => {
    syncHistoryFromStorage();
    const handleUpdate = () => syncHistoryFromStorage();
    window.addEventListener(SEARCH_HISTORY_UPDATED_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener(SEARCH_HISTORY_UPDATED_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [syncHistoryFromStorage]);

  // Client fallback for New Arrivals & Featured Deals if SSR didn't hydrate them
  useEffect(() => {
    if (
      initialNewArrivalProducts.length > 0 ||
      initialFeaturedProducts.length > 0 ||
      initialNewArrivalLots.length > 0 ||
      initialFeaturedLots.length > 0
    ) {
      return;
    }
    let isCancelled = false;
    setLoadingCurated(true);

    Promise.allSettled([
      catalogService.getProducts({ collection: 'new_arrivals', limit: 8 }),
      catalogService.getProducts({ collection: 'featured', limit: 8 }),
      catalogService.getLots({ collection: 'new_arrivals', limit: 4 }),
      catalogService.getLots({ collection: 'featured', limit: 4 }),
    ]).then(([naProd, featProd, naLot, featLot]) => {
      if (isCancelled) return;
      if (naProd.status === 'fulfilled' && naProd.value.length > 0) {
        setNewArrivalProducts(naProd.value.slice(0, 8));
      }
      if (featProd.status === 'fulfilled' && featProd.value.length > 0) {
        const explicitFeat = featProd.value.filter((p) => p.isFeatured);
        setFeaturedProducts((explicitFeat.length > 0 ? explicitFeat : featProd.value).slice(0, 8));
      }
      if (naLot.status === 'fulfilled' && naLot.value.length > 0) {
        setNewArrivalLots(naLot.value.slice(0, 4));
      }
      if (featLot.status === 'fulfilled' && featLot.value.length > 0) {
        const explicitFeatLots = featLot.value.filter((l) => l.isFeatured || l.is_featured);
        setFeaturedLots((explicitFeatLots.length > 0 ? explicitFeatLots : featLot.value).slice(0, 4));
      }
      setLoadingCurated(false);
    });

    return () => {
      isCancelled = true;
    };
  }, [
    initialNewArrivalProducts.length,
    initialFeaturedProducts.length,
    initialNewArrivalLots.length,
    initialFeaturedLots.length,
  ]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResult({
        query: '',
        intent: { rawQuery: '', cleanedQuery: '', confidence: 1 },
        results: [],
        totalCount: 0,
        executionMs: 0,
        mode: 'ai',
        availableCategories: [],
        priceRange: { min: 0, max: 0 }
      });
      setIsLoading(false);
      return;
    }

    let isCancelled = false;
    setIsLoading(true);
    saveRecentSearchQuery(trimmed);

    fetchSemanticSearchResults(trimmed, { mode, sortBy })
      .then((res) => {
        if (!isCancelled) {
          setSearchResult(res);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.warn('Search error:', err);
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [query, mode, sortBy]);

  const trimmedQuery = query.trim();
  const isSearching = isLoading || (Boolean(trimmedQuery) && searchResult.query !== trimmedQuery);

  const recentProductCount = useMemo(
    () => recentCards.filter((c) => !c.isLot).length,
    [recentCards]
  );
  const recentLotCount = useMemo(
    () => recentCards.filter((c) => c.isLot).length,
    [recentCards]
  );

  const filteredHistoryCards = useMemo(() => {
    if (historyTab === 'lot') return recentCards.filter((c) => c.isLot);
    if (historyTab === 'product') return recentCards.filter((c) => !c.isLot);
    return recentCards;
  }, [recentCards, historyTab]);

  // Reset tab if the selected tab becomes empty
  useEffect(() => {
    if (historyTab === 'lot' && recentLotCount === 0 && recentCards.length > 0) {
      setHistoryTab('all');
    } else if (historyTab === 'product' && recentProductCount === 0 && recentCards.length > 0) {
      setHistoryTab('all');
    }
  }, [historyTab, recentLotCount, recentProductCount, recentCards.length]);

  const handleClearAllHistory = () => {
    clearRecentHistoryCards();
    clearRecentSearchQueries();
    setHistoryTab('all');
  };

  const renderHistoryCard = (item: RecentHistoryCardItem) => {
    const cardKey = `${item.isLot ? 'lot' : 'product'}-${item.id}`;
    return (
      <div key={cardKey} className="relative group/recent h-full">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            removeRecentHistoryCard(item.id, item.isLot);
          }}
          className="absolute -top-2 -right-2 z-20 w-6 h-6 rounded-full bg-white border border-gray-200 text-gray-400 hover:text-rose-600 hover:border-rose-200 shadow-sm flex items-center justify-center opacity-0 group-hover/recent:opacity-100 transition-opacity cursor-pointer"
          title="Remove from recent history"
          aria-label={`Remove ${item.title} from recent history`}
        >
          <X className="w-3.5 h-3.5" />
        </button>

        {item.isLot ? (
          <LotCard
            id={item.id}
            image={item.image}
            title={item.title}
            condition={item.condition}
            units={item.totalUnits ?? item.estQty ?? 0}
            pallets={Number(item.pallets ?? item.pallet_count ?? 0)}
            price={item.price}
            msrp={item.retailPrice}
            originalPrice={item.retailPrice}
            location={item.location}
            inventory_location={item.inventory_location || item.location}
            inventory_country={item.inventory_country || item.country}
            country={item.country || item.inventory_country}
            category={item.category}
            offer={item.offer || ((item.discountPercent ?? 0) >= 10 ? `${item.discountPercent}% DROP` : undefined)}
            currency="USD"
            sourcePrice={item.sourcePrice}
            sourceMsrp={item.sourceMsrp}
            sourceCurrency={item.sourceCurrency}
            isLoading={false}
            open_for_offers={item.open_for_offers}
            openForOffers={item.openForOffers}
            sale_method={item.sale_method}
            saleMethod={item.saleMethod}
          />
        ) : (
          <ProductCard
            id={item.id}
            sku={item.sku}
            image={item.image}
            category={item.category}
            title={item.title}
            moq={item.moq ?? 0}
            estQty={item.estQty ?? item.totalUnits ?? 0}
            price={item.price}
            originalPrice={item.retailPrice}
            offer={item.offer || ((item.discountPercent ?? 0) >= 10 ? `${item.discountPercent}% DROP` : undefined)}
            location={item.location}
            country={item.country || item.inventory_country}
            inventory_country={item.inventory_country || item.country}
            inventory_location={item.inventory_location || item.location}
            currency="USD"
            sourcePrice={item.sourcePrice}
            sourceOriginalPrice={item.sourceOriginalPrice}
            sourceCurrency={item.sourceCurrency}
            isCertified={item.isCertified}
            isNew={Boolean(item.condition?.toLowerCase().includes('new'))}
            seo={item.seo}
            isLoading={false}
          />
        )}
      </div>
    );
  };

  const renderRecentHistorySection = () => {
    const hasCards = recentCards.length > 0;
    const hasQueries = recentQueries.length > 0;
    if (!hasCards && !hasQueries) return null;

    return (
      <div className="mb-10">
        {/* Header + Tabs + Clear Action */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0a5c48] bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                <Clock className="w-3 h-3 text-[#0f7a61]" />
                Recent Search History
              </span>
              {hasCards && (
                <span className="text-xs font-semibold text-gray-500">
                  {recentCards.length} {recentCards.length === 1 ? 'item' : 'items'}
                </span>
              )}
            </div>
            <h3 className="text-xl md:text-2xl font-extrabold !text-black text-black tracking-tight">
              Recently Searched Lots &amp; Products
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasCards && (
              <div className="inline-flex items-center p-1 bg-white border border-gray-200/90 rounded-xl shadow-2xs">
                <button
                  type="button"
                  onClick={() => setHistoryTab('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    historyTab === 'all'
                      ? 'bg-[#0f7a61] text-white shadow-xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  All ({recentCards.length})
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryTab('product')}
                  disabled={recentProductCount === 0}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    historyTab === 'product'
                      ? 'bg-[#0f7a61] text-white shadow-xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Products ({recentProductCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryTab('lot')}
                  disabled={recentLotCount === 0}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    historyTab === 'lot'
                      ? 'bg-[#0f7a61] text-white shadow-xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Boxes className="w-3.5 h-3.5" />
                  <span>Lots ({recentLotCount})</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleClearAllHistory}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-gray-500 hover:text-rose-600 bg-white hover:bg-rose-50 border border-gray-200/90 hover:border-rose-200 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear History</span>
            </button>
          </div>
        </div>

        {/* Recent Search Query Chips */}
        {hasQueries && (
          <div className="flex flex-wrap items-center gap-2 mb-6">
            <span className="text-xs font-semibold text-gray-400 mr-1">Recent queries:</span>
            {recentQueries.slice(0, 8).map((term) => (
              <div
                key={term}
                className="inline-flex items-center gap-1.5 bg-white hover:bg-emerald-50/70 border border-gray-200/90 hover:border-emerald-200 rounded-full pl-3 pr-2 py-1 text-xs font-medium text-gray-700 transition-colors shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => router.push(`/browse?q=${encodeURIComponent(term)}`)}
                  className="inline-flex items-center gap-1.5 hover:text-[#0f7a61] cursor-pointer max-w-[200px]"
                >
                  <Search className="w-3 h-3 text-gray-400 shrink-0" />
                  <span className="truncate">{term}</span>
                </button>
                <button
                  type="button"
                  onClick={() => removeRecentSearchQuery(term)}
                  className="p-0.5 text-gray-400 hover:text-rose-600 rounded-full cursor-pointer"
                  aria-label={`Remove query ${term}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Lot & Product Cards Grid */}
        {filteredHistoryCards.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredHistoryCards.map(renderHistoryCard)}
          </div>
        )}
      </div>
    );
  };

  // IF NO SEARCH QUERY: SHOW RECENT SEARCH HISTORY + NEW ARRIVALS + FEATURED DEALS
  if (!trimmedQuery) {
    const hasAnyHistory = recentCards.length > 0 || recentQueries.length > 0;
    const hasNewArrivals = loadingCurated || newArrivalProducts.length > 0 || newArrivalLots.length > 0;
    const hasFeaturedDeals = loadingCurated || featuredProducts.length > 0 || featuredLots.length > 0;

    return (
      <section className="container max-w-7xl mx-auto px-4 py-10 flex-1 space-y-12">
        {/* 1. Recent Search History (only when user has recent queries or clicked cards) */}
        {hasAnyHistory && renderRecentHistorySection()}

        {/* 2. New Arrivals Section */}
        {hasNewArrivals && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-4xl md:text-5xl font-bold !text-black text-black tracking-tight">
                  New Arrivals
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                  Freshly approved surplus stock and wholesale lots added to the catalog
                </p>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <div className="inline-flex items-center p-1 bg-white rounded-xl border border-gray-200/80 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setNewArrivalsTab('products')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      newArrivalsTab === 'products'
                        ? 'bg-[#0f6b47] text-white shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Products
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewArrivalsTab('lots')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      newArrivalsTab === 'lots'
                        ? 'bg-[#0f6b47] text-white shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Wholesale Lots
                  </button>
                </div>

                <Link
                  href={newArrivalsTab === 'products' ? '/buy/product' : '/buy/lot'}
                  className="text-xs font-semibold text-[#0f6b47] hover:underline"
                >
                  View all
                </Link>
              </div>
            </div>

            {loadingCurated ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <ProductCard
                    key={`na-skel-${idx}`}
                    image=""
                    category=""
                    title=""
                    moq={0}
                    estQty={0}
                    price={0}
                    isLoading={true}
                  />
                ))}
              </div>
            ) : newArrivalsTab === 'products' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {newArrivalProducts.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    {...product}
                    priority={idx < 4}
                    isLoading={false}
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {newArrivalLots.map((lot, idx) => (
                  <LotCard
                    key={lot.id}
                    {...lot}
                    priority={idx < 4}
                    isLoading={false}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. Featured Deals Section */}
        {hasFeaturedDeals && (
          <div className="pt-8 border-t border-gray-200/80">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-4xl md:text-5xl font-bold !text-black text-black tracking-tight">
                  Featured Deals
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                  Hand-picked high-value surplus products and liquidation lots
                </p>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <div className="inline-flex items-center p-1 bg-white rounded-xl border border-gray-200/80 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setFeaturedTab('products')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      featuredTab === 'products'
                        ? 'bg-[#0f6b47] text-white shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Products
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeaturedTab('lots')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      featuredTab === 'lots'
                        ? 'bg-[#0f6b47] text-white shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Wholesale Lots
                  </button>
                </div>

                <Link
                  href={featuredTab === 'products' ? '/buy/product' : '/buy/lot'}
                  className="text-xs font-semibold text-[#0f6b47] hover:underline"
                >
                  View all
                </Link>
              </div>
            </div>

            {loadingCurated ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <ProductCard
                    key={`feat-skel-${idx}`}
                    image=""
                    category=""
                    title=""
                    moq={0}
                    estQty={0}
                    price={0}
                    isLoading={true}
                  />
                ))}
              </div>
            ) : featuredTab === 'products' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {featuredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    {...product}
                    isLoading={false}
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {featuredLots.map((lot) => (
                  <LotCard
                    key={lot.id}
                    {...lot}
                    isLoading={false}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. Explore Categories Strip */}
        {reduxCategories && reduxCategories.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-200/80 p-5 md:p-6 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500 mr-2">
                Explore Categories:
              </span>
              {reduxCategories.slice(0, 10).map((cat) => (
                <button
                  key={cat.id || cat.name}
                  type="button"
                  onClick={() => router.push(`/browse?q=${encodeURIComponent(cat.name)}`)}
                  className="inline-flex items-center gap-1.5 text-xs bg-gray-50 hover:bg-emerald-50 hover:text-[#0f7a61] hover:border-emerald-200 border border-gray-200/80 px-3 py-1.5 rounded-full font-medium transition-colors cursor-pointer text-gray-700"
                >
                  <Image
                    src={getCategoryIconPath(cat.slug || cat.name)}
                    alt={cat.name}
                    width={14}
                    height={14}
                    className="w-3.5 h-3.5 object-contain shrink-0"
                    unoptimized
                  />
                  <span>{cat.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    );
  }

  // IF SEARCH QUERY EXISTS: SHOW FULL-WIDTH RESULTS (NO FILTER SIDEBAR)
  return (
    <section className="container max-w-7xl mx-auto px-4 py-8 flex-1">
      {/* Top Search Summary Bar */}
      <div className="bg-white rounded-2xl border border-gray-200/80 p-4 md:p-6 mb-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100/70 border border-emerald-300/60 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                <Sparkles className="w-3 h-3 text-[#14b875]" />
                Semantic Search
              </span>
              <span className="text-[11px] font-mono text-gray-600 bg-gray-100 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                {isSearching ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                    <span>Searching catalog...</span>
                  </>
                ) : (
                  <>
                    <span>⚡ {searchResult.executionMs}ms</span>
                    <span className="text-gray-300">•</span>
                    <span className="text-emerald-700 font-semibold">
                      Verified Catalog &amp; Lots
                    </span>
                  </>
                )}
              </span>
            </div>

            <h3 className="text-xl md:text-2xl font-extrabold !text-gray-900 text-gray-900 tracking-tight">
              Results for <span className="text-[#0a5c48]">&quot;{trimmedQuery}&quot;</span>
            </h3>

            <p className="text-sm text-gray-500 mt-1">
              {isSearching ? (
                <span className="inline-flex items-center gap-1.5 text-gray-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping inline-block"></span>
                  Searching verified industrial catalogs and wholesale lots...
                </span>
              ) : (
                <>
                  Found <strong className="text-gray-900 font-semibold">{searchResult.totalCount}</strong> matching items across verified industrial catalogs and wholesale lots.
                </>
              )}
            </p>
          </div>

          {/* Sort & View Options */}
          <div className="flex items-center gap-3 self-end md:self-center shrink-0">
            {/* Sort Dropdown */}
            <div className="relative flex items-center">
              <span className="text-xs text-gray-500 mr-2 hidden sm:inline">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0f7a61]/30 cursor-pointer"
              >
                <option value="relevance">Featured &amp; Relevant</option>
                <option value="discount_desc">🔥 Highest Discount %</option>
                <option value="price_asc">💵 Price: Low to High</option>
                <option value="price_desc">💎 Price: High to Low</option>
              </select>
            </div>

            {/* Grid / List View Toggle */}
            <div className="hidden sm:flex items-center p-1 bg-gray-100 rounded-xl border border-gray-200/60">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'grid' ? 'bg-white shadow-xs text-gray-900' : 'text-gray-500 hover:text-gray-900'
                }`}
                title="Grid view"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'list' ? 'bg-white shadow-xs text-gray-900' : 'text-gray-500 hover:text-gray-900'
                }`}
                title="List view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results Container - Full Width (No Filter Sidebar) */}
      <div className="w-full">
        {isSearching ? (
          /* SKELETON LOADING STATE WHILE FETCHING API */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, idx) => (
              <ProductCard
                key={`skel-${idx}`}
                image=""
                category=""
                title=""
                moq={0}
                estQty={0}
                price={0}
                isLoading={true}
              />
            ))}
          </div>
        ) : searchResult.results.length > 0 ? (
          <div className={viewMode === 'list' ? "grid grid-cols-1 md:grid-cols-2 gap-6" : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"}>
            {searchResult.results.map((item) => {
              const isLot = Boolean(item.isLot || item.condition === 'Liquidation Lot' || item.subCategory === 'Wholesale Lots');

              if (isLot) {
                return (
                  <div
                    key={item.id}
                    className="h-full"
                    onClickCapture={() => recordClickedSearchCard(item, trimmedQuery)}
                  >
                    <LotCard
                      id={item.id}
                      image={item.image}
                      title={item.title}
                      condition={item.condition}
                      units={item.totalUnits ?? item.estQty ?? 0}
                      pallets={Number(item.pallets ?? item.pallet_count ?? 0)}
                      price={item.price}
                      msrp={item.retailPrice}
                      originalPrice={item.retailPrice}
                      location={item.location}
                      inventory_location={item.inventory_location || item.location}
                      inventory_country={item.inventory_country || item.country}
                      country={item.country || item.inventory_country}
                      category={item.category}
                      offer={item.offer || (item.discountPercent >= 10 ? `${item.discountPercent}% DROP` : undefined)}
                      currency="USD"
                      sourcePrice={item.sourcePrice}
                      sourceMsrp={item.sourceMsrp}
                      sourceCurrency={item.sourceCurrency}
                      isLoading={false}
                      open_for_offers={item.open_for_offers}
                      openForOffers={item.openForOffers}
                      sale_method={item.sale_method}
                      saleMethod={item.saleMethod}
                    />
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className="h-full"
                  onClickCapture={() => recordClickedSearchCard(item, trimmedQuery)}
                >
                  <ProductCard
                    id={item.id}
                    sku={item.sku}
                    image={item.image}
                    category={item.category}
                    title={item.title}
                    moq={item.moq ?? 0}
                    estQty={item.estQty ?? item.totalUnits ?? 0}
                    price={item.price}
                    originalPrice={item.retailPrice}
                    offer={item.offer || (item.discountPercent >= 10 ? `${item.discountPercent}% DROP` : undefined)}
                    location={item.location}
                    country={item.country || item.inventory_country}
                    inventory_country={item.inventory_country || item.country}
                    inventory_location={item.inventory_location || item.location}
                    currency="USD"
                    sourcePrice={item.sourcePrice}
                    sourceOriginalPrice={item.sourceOriginalPrice}
                    sourceCurrency={item.sourceCurrency}
                    isCertified={item.isCertified}
                    isNew={Boolean(item.condition?.toLowerCase().includes('new'))}
                    seo={item.seo}
                    isLoading={false}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          /* EMPTY SEARCH RESULTS STATE: B2B FAST SOURCING DESK WIDGET */
          <div className="my-6">
            <BrowseSourcingDesk
              searchQuery={trimmedQuery}
              onCategorySelect={(category) => router.push(`/browse?q=${encodeURIComponent(category)}`)}
            />
          </div>
        )}
      </div>
    </section>
  );
};

export default BrowseResults;
