"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  recordSearchedResultCards,
  recordClickedSearchCard,
  removeRecentHistoryCard,
  clearRecentHistoryCards,
} from '../../lib/browseHistory';
import { getCategoryIconPath } from '../../data/categoryIcons';
import ProductCard from '../../components/ProductCard';
import LotCard from '../../components/LotCard';
import BrowseSourcingDesk from '../BrowseSourcingDesk';
import { useAppSelector } from '../../store';

const BrowseResults = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { categories: reduxCategories } = useAppSelector((state) => state.categories);

  const query = searchParams.get('q') || '';
  const mode = (searchParams.get('mode') as 'ai' | 'sku') || 'ai';

  const [sortBy, setSortBy] = useState<'relevance' | 'price_asc' | 'price_desc' | 'discount_desc'>('relevance');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [historyTab, setHistoryTab] = useState<'all' | 'product' | 'lot'>('all');
  const [recentCards, setRecentCards] = useState<RecentHistoryCardItem[]>([]);
  const [recentQueries, setRecentQueries] = useState<string[]>([]);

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
          if (res.results && res.results.length > 0) {
            recordSearchedResultCards(trimmed, res.results, 4);
          }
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

  // Exclude items currently visible in active search results when rendering history below results
  const visibleResultKeys = useMemo(() => {
    const set = new Set<string>();
    for (const item of searchResult.results) {
      const isLot = Boolean(item.isLot || item.condition === 'Liquidation Lot' || item.subCategory === 'Wholesale Lots');
      set.add(`${isLot ? 'lot' : 'product'}:${String(item.id).trim().toLowerCase()}`);
    }
    return set;
  }, [searchResult.results]);

  const historyCardsForContext = useMemo(() => {
    if (!trimmedQuery) return recentCards;
    return recentCards
      .filter((item) => !visibleResultKeys.has(`${item.isLot ? 'lot' : 'product'}:${String(item.id).trim().toLowerCase()}`))
      .slice(0, 8);
  }, [recentCards, trimmedQuery, visibleResultKeys]);

  const recentProductCount = useMemo(
    () => historyCardsForContext.filter((c) => !c.isLot).length,
    [historyCardsForContext]
  );
  const recentLotCount = useMemo(
    () => historyCardsForContext.filter((c) => c.isLot).length,
    [historyCardsForContext]
  );

  const filteredHistoryCards = useMemo(() => {
    if (historyTab === 'lot') return historyCardsForContext.filter((c) => c.isLot);
    if (historyTab === 'product') return historyCardsForContext.filter((c) => !c.isLot);
    return historyCardsForContext;
  }, [historyCardsForContext, historyTab]);

  // Reset tab if the selected tab becomes empty
  useEffect(() => {
    if (historyTab === 'lot' && recentLotCount === 0 && historyCardsForContext.length > 0) {
      setHistoryTab('all');
    } else if (historyTab === 'product' && recentProductCount === 0 && historyCardsForContext.length > 0) {
      setHistoryTab('all');
    }
  }, [historyTab, recentLotCount, recentProductCount, historyCardsForContext.length]);

  const handleClearAllHistory = () => {
    clearRecentHistoryCards();
    clearRecentSearchQueries();
    setHistoryTab('all');
  };

  const renderHistoryCard = (item: RecentHistoryCardItem) => {
    const cardKey = `${item.isLot ? 'lot' : 'product'}-${item.id}`;
    return (
      <div key={cardKey} className="flex flex-col h-full">
        {/* Compact search-origin bar above each card (keeps card badges unobstructed) */}
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 mb-1.5 bg-white border border-gray-200/80 rounded-xl text-[11px] text-gray-500 shadow-2xs">
          <button
            type="button"
            onClick={() => item.searchedQuery && router.push(`/browse?q=${encodeURIComponent(item.searchedQuery)}`)}
            className="flex items-center gap-1.5 min-w-0 hover:text-[#0f7a61] transition-colors cursor-pointer text-left"
            title={item.searchedQuery ? `Search "${item.searchedQuery}" again` : 'Recently searched'}
          >
            <Clock className="w-3 h-3 text-[#0f7a61] shrink-0" />
            <span className="truncate font-medium">
              {item.searchedQuery ? `Searched: "${item.searchedQuery}"` : 'Recently searched'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => removeRecentHistoryCard(item.id, item.isLot)}
            className="p-0.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer shrink-0"
            title="Remove from search history"
            aria-label={`Remove ${item.title} from search history`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 h-full">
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
      </div>
    );
  };

  const renderRecentHistorySection = (compact: boolean = false) => {
    const hasCards = historyCardsForContext.length > 0;
    const hasQueries = !compact && recentQueries.length > 0;
    if (!hasCards && !hasQueries) return null;

    return (
      <div className={compact ? 'mt-12 pt-8 border-t border-gray-200/80' : 'mb-10'}>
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
                  {historyCardsForContext.length} {historyCardsForContext.length === 1 ? 'item' : 'items'}
                </span>
              )}
            </div>
            <h3 className="text-xl md:text-2xl font-extrabold !text-black text-black tracking-tight">
              {compact ? 'Previously Searched Lots & Products' : 'Recently Searched Lots & Products'}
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
                  All ({historyCardsForContext.length})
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

  // IF NO SEARCH QUERY: SHOW RECENT SEARCH HISTORY (LOT & PRODUCT CARDS) + QUICK CATEGORIES
  if (!trimmedQuery) {
    const hasAnyHistory = recentCards.length > 0 || recentQueries.length > 0;

    return (
      <section className={`container ${hasAnyHistory ? 'max-w-7xl' : 'max-w-5xl'} mx-auto px-4 py-10 flex-1`}>
        {hasAnyHistory ? (
          <>
            {renderRecentHistorySection(false)}

            {/* Compact Popular Categories Bar */}
            {reduxCategories && reduxCategories.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-200/80 p-5 md:p-6 shadow-xs">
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
          </>
        ) : (
          <div className="bg-white rounded-3xl border border-gray-200/80 p-8 md:p-14 text-center shadow-xs">
            <div className="w-16 h-16 bg-emerald-50 text-[#0f7a61] rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="text-xl md:text-2xl font-extrabold !text-black !text-black text-black mb-2">
              Search Surplus Inventory &amp; Wholesale Lots
            </h3>
            <p className="text-gray-500 text-sm max-w-lg mx-auto mb-6">
              Enter a keyword, product name, brand, SKU, or wholesale lot description in the search bar above to view matching inventory. Your recently searched products and lots will appear here.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 max-w-xl mx-auto">
              <span className="text-xs font-semibold text-gray-400 mr-1">Popular categories:</span>
              {(reduxCategories && reduxCategories.length > 0 ? reduxCategories.slice(0, 8) : []).map((cat) => (
                <button
                  key={cat.id || cat.name}
                  type="button"
                  onClick={() => router.push(`/browse?q=${encodeURIComponent(cat.name)}`)}
                  className="inline-flex items-center gap-1.5 text-xs bg-gray-100 hover:bg-emerald-50 hover:text-[#0f7a61] hover:border-emerald-200 border border-gray-200/80 px-3 py-1.5 rounded-full font-medium transition-colors cursor-pointer text-gray-700"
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

      {/* Recent Search History shelf below search results */}
      {!isSearching && renderRecentHistorySection(true)}
    </section>
  );
};

export default BrowseResults;
