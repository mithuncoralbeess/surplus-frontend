"use client";

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { SearchX, ArrowRight, SlidersHorizontal, X } from 'lucide-react';
import LotCard from '../../components/LotCard';
import { catalogService, LotItem } from '../../services/catalogService';
import { useLanguage } from '../../context/LanguageContext';
import { useAppSelector } from '../../store';

const TABS = ['New Arrivals', 'Best Deals'] as const;

const getCachedTabLots = (tab: string, category: string): LotItem[] => {
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.removeItem('surplus_pallet_deals_lots');
      sessionStorage.removeItem('surplus_pallet_deals_v2_All');
      const key =
        category === 'All'
          ? `surplus_pallet_deals_v3_${tab}`
          : `surplus_pallet_deals_v4_${tab}_${category}`;
      const saved = sessionStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch { }
  }
  return [];
};

interface PalletDealsProps {
  initialLots?: LotItem[];
  isRegional?: boolean;
}

const PalletDeals: React.FC<PalletDealsProps> = ({ initialLots = [], isRegional = false }) => {
  const { t } = useLanguage();
  const { categories: reduxCategories } = useAppSelector((state) => state.categories);
  const [activeTab, setActiveTab] = useState<string>('New Arrivals');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [lots, setLots] = useState<LotItem[]>(initialLots);
  const [loading, setLoading] = useState<boolean>(initialLots.length === 0);
  const cacheRef = useRef<Record<string, LotItem[]>>(
    initialLots.length > 0 ? { 'New Arrivals::All': initialLots } : {}
  );

  // Build dropdown category options from live API categories (with fallback to categories present on lots)
  const categoryOptions = useMemo(() => {
    if (reduxCategories && reduxCategories.length > 0) {
      return reduxCategories
        .map((c) => ({ name: c.name, value: c.name }))
        .filter((c) => Boolean(c.name));
    }
    const seen = new Set<string>();
    const derived: { name: string; value: string }[] = [];
    for (const lot of initialLots) {
      const cat = (lot.category || '').trim();
      if (cat && !seen.has(cat.toLowerCase())) {
        seen.add(cat.toLowerCase());
        derived.push({ name: cat, value: cat });
      }
    }
    return derived.sort((a, b) => a.name.localeCompare(b.name));
  }, [reduxCategories, initialLots]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSelectedCategory('All');
  };

  useEffect(() => {
    let isMounted = true;
    const cacheKey = `${activeTab}::${selectedCategory}`;

    // 1. Check in-memory cache first for instant tab/category switching
    if (cacheRef.current[cacheKey] && cacheRef.current[cacheKey].length > 0) {
      const cached = cacheRef.current[cacheKey];
      if (lots !== cached) {
        React.startTransition(() => {
          setLots(cached);
          setLoading(false);
        });
      } else if (loading) {
        setLoading(false);
      }
      return;
    }

    // 2. Check sessionStorage cache
    const localCached = getCachedTabLots(activeTab, selectedCategory);
    if (localCached.length > 0) {
      cacheRef.current[cacheKey] = localCached;
      React.startTransition(() => {
        setLots(localCached);
        setLoading(false);
      });
      return;
    }

    setLoading(true);

    const collectionParam =
      activeTab === 'New Arrivals'
        ? 'new_arrivals'
        : activeTab === 'Best Deals'
          ? 'featured'
          : 'all';
    const categoryParam = selectedCategory !== 'All' ? selectedCategory : undefined;

    catalogService
      .getLots({ collection: collectionParam, category: categoryParam, limit: 18 })
      .then((data) => {
        if (!isMounted) return;
        let list = Array.isArray(data) ? [...data] : [];

        // Client-side safety filter if backend returns broader category results
        if (selectedCategory !== 'All') {
          const targetLower = selectedCategory.toLowerCase().trim();
          const matched = list.filter((item) => {
            const catMatch = (item.category || '').toLowerCase().trim() === targetLower;
            const allocMatch = Array.isArray(item.category_allocations)
              ? item.category_allocations.some(
                  (a) => (a.category_name || '').toLowerCase().trim() === targetLower
                )
              : false;
            return catMatch || allocMatch;
          });
          list = matched;
        }

        if (activeTab === 'New Arrivals') {
          const explicitNew = list.filter((item) => item.isNewArrival || item.is_new_arrival);
          if (explicitNew.length > 0) {
            list = explicitNew;
          } else {
            list.sort((a, b) => {
              const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
              const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
              if (dateB !== dateA) return dateB - dateA;
              return Number(b.id || 0) - Number(a.id || 0);
            });
          }
        } else if (activeTab === 'Best Deals') {
          const explicitFeatured = list.filter((item) => item.isFeatured || item.is_featured);
          const baseList = explicitFeatured.length > 0 ? explicitFeatured : list;
          baseList.sort((a, b) => {
            const msrpA = Number(a.msrp || 0);
            const msrpB = Number(b.msrp || 0);
            const priceA = Number(a.price || 0);
            const priceB = Number(b.price || 0);
            const discA = msrpA > priceA && priceA > 0 ? (msrpA - priceA) / msrpA : 0;
            const discB = msrpB > priceB && priceB > 0 ? (msrpB - priceB) / msrpB : 0;
            if (discB !== discA) return discB - discA;
            return msrpB - msrpA;
          });
          list = baseList;
        }

        const displayLots = list.slice(0, 6);
        const storageKey =
          selectedCategory === 'All'
            ? `surplus_pallet_deals_v3_${activeTab}`
            : `surplus_pallet_deals_v4_${activeTab}_${selectedCategory}`;
        if (displayLots.length > 0) {
          cacheRef.current[cacheKey] = displayLots;
          if (typeof window !== 'undefined') {
            setTimeout(() => {
              try {
                sessionStorage.setItem(storageKey, JSON.stringify(displayLots));
              } catch { }
            }, 0);
          }
        }

        React.startTransition(() => {
          setLots(displayLots);
          setLoading(false);
        });
      })
      .catch((err) => {
        console.warn('[PalletDeals] API fetch error:', err);
        if (isMounted) {
          setLots([]);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [activeTab, selectedCategory]);

  const viewAllHref =
    selectedCategory !== 'All'
      ? `/buy/lot?category=${encodeURIComponent(selectedCategory)}`
      : '/buy/lot';

  const content = (
    <>
      {/* Header Area */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h2 className="text-4xl md:text-5xl font-bold !text-black text-black tracking-tight mb-2">
            {t('palletDeals.title', 'Full Lots & Pallet Deals')}
          </h2>
          <p className="text-xs sm:text-sm md:text-base text-slate-500 max-w-2xl leading-relaxed">
            {t('palletDeals.subtitle', 'Verified bulk pallet batches and container manifests at wholesale clearance pricing. All lots are pre-inspected and ready for fast freight dispatch.')}
          </p>
        </div>

        {/* Category Dropdown + Tabs */}
        <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto shrink-0 max-w-full">
          {categoryOptions.length > 0 && (
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-2xs">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#0f7a61] shrink-0" />
                <select
                  aria-label="Filter wholesale lots by category"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="bg-transparent text-slate-700 text-xs sm:text-sm font-semibold py-0.5 focus:outline-none cursor-pointer max-w-[200px]"
                >
                  <option value="All">{t('curated.allCategoriesDropdown', 'All Categories')}</option>
                  {categoryOptions.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedCategory !== 'All' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                  title="Reset category filter"
                >
                  <X className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Clear</span>
                </button>
              )}
            </div>
          )}

          <div className="flex items-center bg-[#f1f5f9] border border-slate-200/60 rounded-xl p-1 shrink-0 max-w-full overflow-x-auto no-scrollbar">
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => handleTabChange(tab)}
                className={`
                  px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0
                  ${activeTab === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 font-medium'}
                `}
              >
                {tab === 'Best Deals' ? t('palletDeals.bestDeals', 'Best Deals') : tab === 'New Arrivals' ? t('palletDeals.newArrivals', 'New Arrivals') : tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Lots Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">
        {loading ? (
          Array.from({ length: 6 }).map((_, idx) => (
            <LotCard
              key={`skeleton-${idx}`}
              image=""
              title=""
              condition=""
              units={0}
              pallets={0}
              msrp={0}
              price={0}
              location=""
              isLoading={true}
            />
          ))
        ) : lots.length > 0 ? (
          lots.map((lot, idx) => (
            <LotCard
              key={lot.id}
              {...lot}
              priority={idx < 3}
              isLoading={false}
            />
          ))
        ) : (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-center bg-white rounded-2xl border border-gray-100 shadow-sm">
            <SearchX className="w-16 h-16 text-gray-300 mb-4" />
            <h3 className="text-xl font-bold !text-black !text-black text-black mb-2">
              No lots available{selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
            </h3>
            <p className="text-gray-500 text-sm max-w-sm mb-4">
              No wholesale lots are currently available for this category. Please check back later or try another tab.
            </p>
            {selectedCategory !== 'All' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className="px-5 py-2 rounded-xl bg-[#0f7a61] hover:bg-[#0c6651] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Show All Categories
              </button>
            )}
          </div>
        )}
      </div>

      {/* View All Action */}
      <div className="mt-10 sm:mt-12 flex justify-center">
        <Link
          href={viewAllHref}
          className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-8 py-3.5 bg-[#0f7a61] hover:bg-[#0c6651] text-white rounded-xl font-bold text-sm transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer group"
        >
          <span>
            {selectedCategory !== 'All'
              ? `View All ${selectedCategory} Lots`
              : t('palletDeals.viewAll', 'View All Wholesale Lots')}
          </span>
          <ArrowRight className="w-4 h-4 rtl:rotate-180 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
        </Link>
      </div>
    </>
  );

  if (isRegional) {
    return <section className="w-full py-8 sm:py-12 md:py-16">{content}</section>;
  }

  return (
    <section className="w-full bg-[#f8fafc] py-16 md:py-24 border-b border-gray-200/60">
      <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
        {content}
      </div>
    </section>
  );
};

export default PalletDeals;

