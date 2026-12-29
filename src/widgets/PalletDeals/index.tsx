"use client";

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { SearchX, ArrowRight, Check, X } from 'lucide-react';
import LotCard from '../../components/LotCard';
import { catalogService, LotItem } from '../../services/catalogService';
import { useLanguage } from '../../context/LanguageContext';
import { useAppSelector } from '../../store';

type SortOptionKey = 'new_arrivals' | 'best_deals' | 'price_asc' | 'price_desc';

const SORT_OPTIONS: { key: SortOptionKey; label: string }[] = [
  { key: 'new_arrivals', label: 'New arrivals' },
  { key: 'best_deals', label: 'Best deals' },
  { key: 'price_asc', label: 'Price: Low to High' },
  { key: 'price_desc', label: 'Price: High to Low' },
];

const REGION_DISPLAY_SHORT: Record<string, string> = {
  'united arab emirates': 'UAE',
  'saudi arabia': 'Saudi Arabia',
  'united states': 'USA',
  'united kingdom': 'UK',
};

function resolveLotRegion(lot: LotItem): string {
  const raw = (lot.inventory_country || lot.country || lot.location || '').trim();
  if (!raw) return '';
  const lower = raw.toLowerCase();
  if (lower.includes('united arab emirates') || lower === 'uae' || lower.includes('dubai') || lower.includes('abu dhabi') || lower.includes('sharjah')) {
    return 'United Arab Emirates';
  }
  if (lower.includes('saudi arabia') || lower === 'ksa' || lower.includes('riyadh') || lower.includes('jeddah') || lower.includes('dammam')) {
    return 'Saudi Arabia';
  }
  if (lower.includes('qatar') || lower.includes('doha')) return 'Qatar';
  if (lower.includes('india') || lower.includes('mumbai') || lower.includes('delhi') || lower.includes('maharashtra')) return 'India';
  if (lower.includes('kuwait')) return 'Kuwait';
  if (lower.includes('oman') || lower.includes('muscat')) return 'Oman';
  if (lower.includes('bahrain')) return 'Bahrain';
  if (lower.includes('united states') || lower === 'usa') return 'United States';
  if (lower.includes('united kingdom') || lower === 'uk') return 'United Kingdom';
  if (raw.includes(',')) {
    const parts = raw.split(',').map((p) => p.trim()).filter(Boolean);
    return parts[parts.length - 1] || raw;
  }
  return raw;
}

function getShortRegionLabel(region: string): string {
  return REGION_DISPLAY_SHORT[region.toLowerCase()] || region;
}

interface PalletDealsProps {
  initialLots?: LotItem[];
  isRegional?: boolean;
}

const PalletDeals: React.FC<PalletDealsProps> = ({ initialLots = [], isRegional = false }) => {
  const { t } = useLanguage();
  const { categories: reduxCategories } = useAppSelector((state) => state.categories);

  const [allLots, setAllLots] = useState<LotItem[]>(initialLots);
  const [loading, setLoading] = useState<boolean>(initialLots.length === 0);
  const [selectedRegion, setSelectedRegion] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOptionKey>('new_arrivals');
  const [openMenu, setOpenMenu] = useState<'region' | 'category' | 'sort' | null>(null);

  const filterBarRef = useRef<HTMLDivElement>(null);

  // Close dropdown menus on outside click/tap or Escape
  useEffect(() => {
    if (!openMenu) return;
    const handleClickOutside = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target || !target.closest('[data-filter-dropdown]')) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('pointerdown', handleClickOutside, true);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  // Load full lot pool once in background for instant 0ms region/category/sort filtering
  useEffect(() => {
    let isMounted = true;
    if (initialLots.length === 0) {
      setLoading(true);
    }

    catalogService
      .getLots({ limit: 48 })
      .then((data) => {
        if (!isMounted) return;
        if (Array.isArray(data) && data.length > 0) {
          setAllLots(data);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.warn('[PalletDeals] API fetch error:', err);
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [initialLots.length]);

  // Compute available regions with counts from loaded lots
  const regionOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const lot of allLots) {
      const region = resolveLotRegion(lot);
      if (!region) continue;
      counts.set(region, (counts.get(region) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({
        name,
        shortLabel: getShortRegionLabel(name),
        count,
      }));
  }, [allLots]);

  // Compute category options strictly from live API categories (fallback to loaded lot categories)
  const categoryOptions = useMemo(() => {
    const lotCountByCat = new Map<string, number>();
    for (const lot of allLots) {
      const primary = (lot.category || '').trim();
      if (primary) {
        const key = primary.toLowerCase();
        lotCountByCat.set(key, (lotCountByCat.get(key) || 0) + 1);
      }
      if (Array.isArray(lot.category_allocations)) {
        for (const alloc of lot.category_allocations) {
          const name = (alloc.category_name || '').trim();
          if (name && name.toLowerCase() !== primary.toLowerCase()) {
            const key = name.toLowerCase();
            lotCountByCat.set(key, (lotCountByCat.get(key) || 0) + 1);
          }
        }
      }
    }

    if (reduxCategories && reduxCategories.length > 0) {
      return reduxCategories
        .filter((c) => Boolean(c?.name))
        .map((c) => ({
          name: c.name,
          count: lotCountByCat.get(c.name.toLowerCase().trim()) || 0,
        }));
    }

    const seen = new Set<string>();
    const derived: { name: string; count: number }[] = [];
    for (const lot of allLots) {
      const cat = (lot.category || '').trim();
      if (cat && !seen.has(cat.toLowerCase())) {
        seen.add(cat.toLowerCase());
        derived.push({ name: cat, count: lotCountByCat.get(cat.toLowerCase()) || 0 });
      }
    }
    return derived.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [reduxCategories, allLots]);

  // Apply Region, Category, and Sort filters
  const displayedLots = useMemo(() => {
    let list = [...allLots];

    if (selectedRegion !== 'All') {
      const targetRegion = selectedRegion.toLowerCase();
      list = list.filter((lot) => resolveLotRegion(lot).toLowerCase() === targetRegion);
    }

    if (selectedCategory !== 'All') {
      const targetCat = selectedCategory.toLowerCase().trim();
      list = list.filter((lot) => {
        const catMatch = (lot.category || '').toLowerCase().trim() === targetCat;
        const allocMatch = Array.isArray(lot.category_allocations)
          ? lot.category_allocations.some(
              (a) => (a.category_name || '').toLowerCase().trim() === targetCat
            )
          : false;
        return catMatch || allocMatch;
      });
    }

    if (sortBy === 'new_arrivals') {
      list.sort((a, b) => {
        const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
        if (dateB !== dateA) return dateB - dateA;
        return Number(b.id || 0) - Number(a.id || 0);
      });
    } else if (sortBy === 'best_deals') {
      list.sort((a, b) => {
        const msrpA = Number(a.msrp || 0);
        const msrpB = Number(b.msrp || 0);
        const priceA = Number(a.price || 0);
        const priceB = Number(b.price || 0);
        const discA = msrpA > priceA && priceA > 0 ? (msrpA - priceA) / msrpA : 0;
        const discB = msrpB > priceB && priceB > 0 ? (msrpB - priceB) / msrpB : 0;
        if (discB !== discA) return discB - discA;
        return msrpB - msrpA;
      });
    } else if (sortBy === 'price_asc') {
      list.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }

    return list.slice(0, 8);
  }, [allLots, selectedRegion, selectedCategory, sortBy]);

  const activeRegionOption = regionOptions.find((r) => r.name === selectedRegion);
  const activeSortOption = SORT_OPTIONS.find((s) => s.key === sortBy) || SORT_OPTIONS[0];
  const hasActiveFilters = selectedRegion !== 'All' || selectedCategory !== 'All';

  const viewAllHref =
    selectedCategory !== 'All'
      ? `/buy/lot?category=${encodeURIComponent(selectedCategory)}`
      : '/buy/lot';

  const content = (
    <>
      {/* Top Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-gray-200/80">
        <div>
          <span className="inline-flex items-center gap-1.5 bg-[#e6f5ee] text-[#0f6b47] text-xs font-semibold px-3 py-1 rounded-full mb-3">
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Verified by our deal desk</span>
          </span>
          <h2 className="text-4xl md:text-5xl font-bold !text-black text-black tracking-tight mb-1.5">
            {t('palletDeals.title', 'Bulk Lots & Pallets')}
          </h2>
          <p className="text-xs sm:text-sm md:text-base text-slate-500 max-w-2xl leading-relaxed">
            {t('palletDeals.description', 'Overstock, factory excess, and wholesale lots ready for B2B sourcing.')}
          </p>
        </div>
      </div>

      {/* Filter & Sort Bar (Region, Category on Left — Sort on Right) */}
      <div
        ref={filterBarRef}
        className="flex flex-wrap items-center justify-between gap-3 py-4 mb-6"
      >
        {/* Left Controls: Region + Category Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Region Dropdown */}
          <div className="relative" data-filter-dropdown>
            <button
              type="button"
              onClick={() => setOpenMenu((prev) => (prev === 'region' ? null : 'region'))}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border text-xs sm:text-[13px] transition-colors cursor-pointer whitespace-nowrap shadow-2xs ${
                openMenu === 'region' || selectedRegion !== 'All'
                  ? 'border-[#0f6b47]/60 text-gray-900'
                  : 'border-gray-200 hover:border-gray-300 text-gray-700'
              }`}
              aria-expanded={openMenu === 'region'}
            >
              <span className="text-gray-500 font-normal">Region:</span>
              <span className="font-semibold text-gray-900">
                {selectedRegion === 'All'
                  ? `All (${allLots.length})`
                  : `${activeRegionOption?.shortLabel || selectedRegion} (${activeRegionOption?.count ?? 0})`}
              </span>
              <span
                aria-hidden="true"
                className={`text-[9px] text-gray-500 ml-0.5 transition-transform duration-150 ${
                  openMenu === 'region' ? 'rotate-180' : ''
                }`}
              >
                ▾
              </span>
            </button>

            {openMenu === 'region' && (
              <div className="absolute left-0 top-full mt-1.5 w-60 bg-white rounded-xl border border-gray-200/90 shadow-[0_12px_32px_rgba(0,0,0,0.12)] py-1.5 z-40 max-h-72 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRegion('All');
                    setOpenMenu(null);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2 text-xs transition-colors cursor-pointer ${
                    selectedRegion === 'All'
                      ? 'bg-[#e6f5ee] text-[#0f6b47] font-bold'
                      : 'text-gray-700 hover:bg-gray-50 font-medium'
                  }`}
                >
                  <span>All Regions ({allLots.length})</span>
                  {selectedRegion === 'All' && <Check className="w-3.5 h-3.5 text-[#0f6b47]" />}
                </button>
                {regionOptions.map((reg) => {
                  const isSelected = selectedRegion === reg.name;
                  return (
                    <button
                      key={reg.name}
                      type="button"
                      onClick={() => {
                        setSelectedRegion(reg.name);
                        setOpenMenu(null);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2 text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#e6f5ee] text-[#0f6b47] font-bold'
                          : 'text-gray-700 hover:bg-gray-50 font-medium'
                      }`}
                    >
                      <span className="truncate">
                        {reg.shortLabel} ({reg.count})
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#0f6b47] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Category Dropdown */}
          <div className="relative" data-filter-dropdown>
            <button
              type="button"
              onClick={() => setOpenMenu((prev) => (prev === 'category' ? null : 'category'))}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border text-xs sm:text-[13px] transition-colors cursor-pointer whitespace-nowrap shadow-2xs ${
                openMenu === 'category' || selectedCategory !== 'All'
                  ? 'border-[#0f6b47]/60 text-gray-900'
                  : 'border-gray-200 hover:border-gray-300 text-gray-700'
              }`}
              aria-expanded={openMenu === 'category'}
            >
              <span className="text-gray-500 font-normal">Category:</span>
              <span className="font-semibold text-gray-900 max-w-[160px] truncate">
                {selectedCategory === 'All' ? 'All' : selectedCategory}
              </span>
              <span
                aria-hidden="true"
                className={`text-[9px] text-gray-500 ml-0.5 transition-transform duration-150 ${
                  openMenu === 'category' ? 'rotate-180' : ''
                }`}
              >
                ▾
              </span>
            </button>

            {openMenu === 'category' && (
              <div className="absolute left-0 top-full mt-1.5 w-72 bg-white rounded-xl border border-gray-200/90 shadow-[0_12px_32px_rgba(0,0,0,0.12)] py-1.5 z-40 max-h-72 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setOpenMenu(null);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2 text-xs transition-colors cursor-pointer ${
                    selectedCategory === 'All'
                      ? 'bg-[#e6f5ee] text-[#0f6b47] font-bold'
                      : 'text-gray-700 hover:bg-gray-50 font-medium'
                  }`}
                >
                  <span>All Categories</span>
                  {selectedCategory === 'All' && <Check className="w-3.5 h-3.5 text-[#0f6b47]" />}
                </button>
                {categoryOptions.map((cat) => {
                  const isSelected = selectedCategory === cat.name;
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.name);
                        setOpenMenu(null);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs transition-colors cursor-pointer text-left ${
                        isSelected
                          ? 'bg-[#e6f5ee] text-[#0f6b47] font-bold'
                          : 'text-gray-700 hover:bg-gray-50 font-medium'
                      }`}
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {cat.count > 0 && (
                          <span className="text-[11px] text-gray-400">({cat.count})</span>
                        )}
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#0f6b47]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSelectedRegion('All');
                setSelectedCategory('All');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold text-gray-500 hover:text-gray-900 bg-white border border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {/* Right Control: Sort Dropdown */}
        <div className="relative" data-filter-dropdown>
          <button
            type="button"
            onClick={() => setOpenMenu((prev) => (prev === 'sort' ? null : 'sort'))}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border text-xs sm:text-[13px] transition-colors cursor-pointer whitespace-nowrap shadow-2xs ${
              openMenu === 'sort'
                ? 'border-[#0f6b47]/60 text-gray-900'
                : 'border-gray-200 hover:border-gray-300 text-gray-700'
            }`}
            aria-expanded={openMenu === 'sort'}
          >
            <span className="text-gray-500 font-normal">Sort:</span>
            <span className="font-semibold text-gray-900">{activeSortOption.label}</span>
            <span
              aria-hidden="true"
              className={`text-[9px] text-gray-500 ml-0.5 transition-transform duration-150 ${
                openMenu === 'sort' ? 'rotate-180' : ''
              }`}
            >
              ▾
            </span>
          </button>

          {openMenu === 'sort' && (
            <div className="absolute right-0 top-full mt-1.5 w-48 bg-white rounded-xl border border-gray-200/90 shadow-[0_12px_32px_rgba(0,0,0,0.12)] py-1.5 z-40">
              {SORT_OPTIONS.map((opt) => {
                const isSelected = sortBy === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setSortBy(opt.key);
                      setOpenMenu(null);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2 text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#e6f5ee] text-[#0f6b47] font-bold'
                        : 'text-gray-700 hover:bg-gray-50 font-medium'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#0f6b47]" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Lots Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        {loading ? (
          Array.from({ length: 8 }).map((_, idx) => (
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
        ) : displayedLots.length > 0 ? (
          displayedLots.map((lot, idx) => (
            <LotCard
              key={lot.id}
              {...lot}
              priority={idx < 4}
              isLoading={false}
            />
          ))
        ) : (
          <div className="col-span-full py-16 flex flex-col items-center justify-center text-center bg-white rounded-2xl border border-gray-100 shadow-sm">
            <SearchX className="w-14 h-14 text-gray-300 mb-3" />
            <h3 className="text-xl font-bold !text-black text-black mb-2">
              No lots available for this filter
            </h3>
            <p className="text-gray-500 text-sm max-w-sm mb-4">
              Try clearing your region or category filter to view all open wholesale lots.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedRegion('All');
                  setSelectedCategory('All');
                }}
                className="px-5 py-2 rounded-xl bg-[#0f6b47] hover:bg-[#0b5638] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom View All Lots Button */}
      {!loading && displayedLots.length > 0 && (
        <div className="mt-8 sm:mt-10 flex justify-center">
          <Link
            href={viewAllHref}
            className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#0f6b47] hover:bg-[#0a5c48] text-white text-sm font-semibold transition-colors shadow-xs cursor-pointer whitespace-nowrap"
          >
            <span>View all lots</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>
      )}
    </>
  );

  if (isRegional) {
    return <section className="w-full py-8 sm:py-12 md:py-16">{content}</section>;
  }

  return (
    <section className="w-full bg-[#f8fafc] py-10 md:py-14 border-b border-gray-200/60">
      <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
        {content}
      </div>
    </section>
  );
};

export default PalletDeals;

