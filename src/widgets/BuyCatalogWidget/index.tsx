"use client";

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Search,
  SearchX,
  X,
  Check,
  SlidersHorizontal,
} from 'lucide-react';
import ProductCard from '../../components/ProductCard';
import LotCard from '../../components/LotCard';
import { catalogService, ProductItem, LotItem } from '../../services/catalogService';
import { useAppDispatch, useAppSelector } from '../../store';
import { Category, fetchCategories, setCategories } from '../../store/slices/categorySlice';

interface BuyCatalogWidgetProps {
  initialCategories?: Category[];
  initialProducts?: ProductItem[];
  initialLots?: LotItem[];
}

type ListingTab = 'all' | 'products' | 'lots';
type SortOptionKey = 'newest' | 'discount' | 'price_asc' | 'price_desc';

const SORT_OPTIONS: { key: SortOptionKey; label: string }[] = [
  { key: 'newest', label: 'New arrivals' },
  { key: 'discount', label: 'Highest savings %' },
  { key: 'price_asc', label: 'Price: Low to High' },
  { key: 'price_desc', label: 'Price: High to Low' },
];

const REGION_DISPLAY_SHORT: Record<string, string> = {
  'united arab emirates': 'UAE',
  'saudi arabia': 'Saudi Arabia',
  'united states': 'USA',
  'united kingdom': 'UK',
};

const INITIAL_PRODUCTS_VISIBLE = 24;
const PRODUCTS_LOAD_STEP = 24;
const INITIAL_LOTS_VISIBLE = 12;
const LOTS_LOAD_STEP = 12;

function resolveRegion(rawText: string): string {
  const raw = rawText.trim();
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

function getDiscountPct(price: number, orig: number, offer?: string): number {
  if (orig > price && price > 0) {
    return Math.round(((orig - price) / orig) * 100);
  }
  if (offer) {
    const match = String(offer).match(/(\d+(?:\.\d+)?)\s*%/);
    if (match) return Math.round(parseFloat(match[1]));
  }
  return 0;
}

export default function BuyCatalogWidget({
  initialCategories = [],
  initialProducts = [],
  initialLots = [],
}: BuyCatalogWidgetProps) {
  const dispatch = useAppDispatch();
  const { categories: reduxCategories } = useAppSelector((state) => state.categories);

  const [products, setProducts] = useState<ProductItem[]>(initialProducts);
  const [lots, setLots] = useState<LotItem[]>(initialLots);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(initialProducts.length === 0);
  const [loadingLots, setLoadingLots] = useState<boolean>(initialLots.length === 0);
  const [hydratingLots, setHydratingLots] = useState<boolean>(true);
  const [lotsLoadFailed, setLotsLoadFailed] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<ListingTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [selectedCondition, setSelectedCondition] = useState<string>('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<SortOptionKey>('newest');
  const [isExtraFiltersOpen, setIsExtraFiltersOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'category' | 'region' | 'condition' | 'sort' | null>(null);

  const [visibleProductsCount, setVisibleProductsCount] = useState(INITIAL_PRODUCTS_VISIBLE);
  const [visibleLotsCount, setVisibleLotsCount] = useState(INITIAL_LOTS_VISIBLE);

  const filterBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialCategories.length > 0) {
      dispatch(setCategories(initialCategories));
    } else if (reduxCategories.length === 0) {
      dispatch(fetchCategories());
    }
  }, [dispatch, initialCategories, reduxCategories.length]);

  const fetchAllLots = useRef<(showLoader?: boolean) => void>(() => {});
  const hasLotsRef = useRef<boolean>(initialLots.length > 0);

  useEffect(() => {
    hasLotsRef.current = lots.length > 0;
  }, [lots.length]);

  // Load full catalog of products and lots in background so all items are accessible and filterable
  useEffect(() => {
    let isCancelled = false;

    const loadLots = (showLoader = false) => {
      if (showLoader) {
        setLoadingLots(true);
      }
      setHydratingLots(true);
      setLotsLoadFailed(false);

      catalogService
        .getLots({ limit: 150 })
        .then((data) => {
          if (isCancelled) return;
          if (Array.isArray(data) && data.length > 0) {
            hasLotsRef.current = true;
            setLots(data);
            setLotsLoadFailed(false);
          } else if (!hasLotsRef.current) {
            setLotsLoadFailed(true);
          }
          setLoadingLots(false);
          setHydratingLots(false);
        })
        .catch(() => {
          if (isCancelled) return;
          if (!hasLotsRef.current) {
            setLotsLoadFailed(true);
          }
          setLoadingLots(false);
          setHydratingLots(false);
        });
    };

    fetchAllLots.current = loadLots;

    catalogService
      .getProducts({ limit: 500 })
      .then((data) => {
        if (isCancelled) return;
        const singleProducts = (data || []).filter((item) => item.type !== 'lot');
        if (singleProducts.length > 0) {
          setProducts(singleProducts);
        }
        setLoadingProducts(false);
      })
      .catch(() => {
        if (!isCancelled) setLoadingProducts(false);
      });

    loadLots(initialLots.length === 0);

    return () => {
      isCancelled = true;
    };
  }, [initialLots.length]);

  // Close dropdown menus on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (filterBarRef.current && !filterBarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Reset pagination slice when filters change
  useEffect(() => {
    setVisibleProductsCount(INITIAL_PRODUCTS_VISIBLE);
    setVisibleLotsCount(INITIAL_LOTS_VISIBLE);
  }, [searchQuery, selectedCategory, selectedRegion, selectedCondition, minPrice, maxPrice, sortBy, activeTab]);

  const categories = reduxCategories.length > 0 ? reduxCategories : initialCategories;

  const categoryOptions = useMemo(() => {
    if (categories.length > 0) {
      return categories.filter((c) => Boolean(c?.name)).map((c) => c.name);
    }
    const set = new Set<string>();
    products.forEach((p) => p.category && set.add(p.category.trim()));
    lots.forEach((l) => l.category && set.add(l.category.trim()));
    return Array.from(set).sort();
  }, [categories, products, lots]);

  const regionOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      const r = resolveRegion(p.inventory_country || p.country || p.location || p.inventory_location || '');
      if (r) counts.set(r, (counts.get(r) || 0) + 1);
    }
    for (const l of lots) {
      const r = resolveRegion(l.inventory_country || l.country || l.location || l.inventory_location || '');
      if (r) counts.set(r, (counts.get(r) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({
        name,
        shortLabel: getShortRegionLabel(name),
        count,
      }));
  }, [products, lots]);

  const conditionOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      const c = (p.condition || '').trim();
      if (c) counts.set(c, (counts.get(c) || 0) + 1);
    }
    for (const l of lots) {
      const c = (l.condition || '').trim();
      if (c) counts.set(c, (counts.get(c) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }, [products, lots]);

  const filteredLots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minP = minPrice.trim() !== '' ? parseFloat(minPrice) : null;
    const maxP = maxPrice.trim() !== '' ? parseFloat(maxPrice) : null;

    const list = lots.filter((l) => {
      if (q) {
        const hay = `${l.title} ${l.listing_title || ''} ${l.lot_number || ''} ${l.category || ''} ${l.key_brands_included || ''} ${l.location || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedCategory !== 'all') {
        const target = selectedCategory.toLowerCase().trim();
        const catMatch = (l.category || '').toLowerCase().trim() === target;
        const allocMatch = Array.isArray(l.category_allocations)
          ? l.category_allocations.some((a) => (a.category_name || '').toLowerCase().trim() === target)
          : false;
        if (!catMatch && !allocMatch) return false;
      }
      if (selectedRegion !== 'all') {
        const r = resolveRegion(l.inventory_country || l.country || l.location || l.inventory_location || '');
        if (r.toLowerCase() !== selectedRegion.toLowerCase()) return false;
      }
      if (selectedCondition !== 'all') {
        if ((l.condition || '').trim().toLowerCase() !== selectedCondition.toLowerCase()) return false;
      }
      const price = Number(l.price || 0);
      if (minP !== null && !isNaN(minP) && price < minP) return false;
      if (maxP !== null && !isNaN(maxP) && price > maxP) return false;
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'newest') {
      sorted.sort((a, b) => {
        const tA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const tB = b.created_at ? new Date(b.created_at).getTime() : 0;
        if (tB !== tA) return tB - tA;
        return Number(b.id || 0) - Number(a.id || 0);
      });
    } else if (sortBy === 'discount') {
      sorted.sort(
        (a, b) =>
          getDiscountPct(Number(b.price || 0), Number(b.msrp || 0), b.offer) -
          getDiscountPct(Number(a.price || 0), Number(a.msrp || 0), a.offer)
      );
    } else if (sortBy === 'price_asc') {
      sorted.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    return sorted;
  }, [lots, searchQuery, selectedCategory, selectedRegion, selectedCondition, minPrice, maxPrice, sortBy]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minP = minPrice.trim() !== '' ? parseFloat(minPrice) : null;
    const maxP = maxPrice.trim() !== '' ? parseFloat(maxPrice) : null;

    const list = products.filter((p) => {
      if (q) {
        const hay = `${p.title} ${p.sku || ''} ${p.model || ''} ${p.brand || ''} ${p.category || ''} ${p.subCategory || ''} ${p.location || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedCategory !== 'all') {
        if ((p.category || '').toLowerCase().trim() !== selectedCategory.toLowerCase().trim()) return false;
      }
      if (selectedRegion !== 'all') {
        const r = resolveRegion(p.inventory_country || p.country || p.location || p.inventory_location || '');
        if (r.toLowerCase() !== selectedRegion.toLowerCase()) return false;
      }
      if (selectedCondition !== 'all') {
        if ((p.condition || '').trim().toLowerCase() !== selectedCondition.toLowerCase()) return false;
      }
      const price = Number(p.price || 0);
      if (minP !== null && !isNaN(minP) && price < minP) return false;
      if (maxP !== null && !isNaN(maxP) && price > maxP) return false;
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'newest') {
      sorted.sort((a, b) => {
        const tA = a.dateApproved ? new Date(a.dateApproved).getTime() : (a.createdAt ? new Date(a.createdAt).getTime() : 0);
        const tB = b.dateApproved ? new Date(b.dateApproved).getTime() : (b.createdAt ? new Date(b.createdAt).getTime() : 0);
        return (isNaN(tB) ? 0 : tB) - (isNaN(tA) ? 0 : tA);
      });
    } else if (sortBy === 'discount') {
      sorted.sort(
        (a, b) =>
          getDiscountPct(Number(b.price || 0), Number(b.originalPrice || b.msrp || 0), b.offer) -
          getDiscountPct(Number(a.price || 0), Number(a.originalPrice || a.msrp || 0), a.offer)
      );
    } else if (sortBy === 'price_asc') {
      sorted.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    return sorted;
  }, [products, searchQuery, selectedCategory, selectedRegion, selectedCondition, minPrice, maxPrice, sortBy]);

  const activeRegionOption = regionOptions.find((r) => r.name === selectedRegion);
  const activeSortOption = SORT_OPTIONS.find((s) => s.key === sortBy) || SORT_OPTIONS[0];
  const hasPriceFilter = minPrice.trim() !== '' || maxPrice.trim() !== '';
  const hasActiveFilters =
    selectedCategory !== 'all' ||
    selectedRegion !== 'all' ||
    selectedCondition !== 'all' ||
    hasPriceFilter ||
    searchQuery.trim() !== '';

  const handleResetFilters = () => {
    setSelectedCategory('all');
    setSelectedRegion('all');
    setSelectedCondition('all');
    setMinPrice('');
    setMaxPrice('');
    setSearchQuery('');
    setSortBy('newest');
  };

  const totalMatches =
    activeTab === 'products'
      ? filteredProducts.length
      : activeTab === 'lots'
      ? filteredLots.length
      : filteredProducts.length + filteredLots.length;

  const showLots = activeTab === 'all' || activeTab === 'lots';
  const showProducts = activeTab === 'all' || activeTab === 'products';

  return (
    <div className="w-full flex flex-col bg-[#f8faf9]">
      {/* Minimal E-Commerce Banner */}
      <section className="w-full bg-white border-b border-gray-200/80">
        <div className="container mx-auto px-4 lg:px-8 max-w-7xl py-6 sm:py-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-gray-400 mb-3">
            <Link href="/" className="hover:text-gray-700 transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-gray-700 font-medium">Buy</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="max-w-2xl">
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[2.9rem] xl:text-[3.4rem] font-extrabold !text-gray-900 text-gray-900 tracking-tight leading-[1.1] mb-2">
                Buy Surplus Inventory
              </h1>
              <p className="text-gray-500 text-sm sm:text-[15px] leading-relaxed">
                Verified overstock, factory excess, and manifested wholesale lots ready for B2B sourcing.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 lg:gap-8 lg:pb-1 shrink-0">
              <div className="flex items-center gap-5 sm:gap-7">
                <div>
                  <div className="text-lg sm:text-xl font-bold text-gray-900 tabular-nums leading-tight">
                    {products.length}
                  </div>
                  <div className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">
                    Products
                  </div>
                </div>
                <div className="h-8 w-px bg-gray-200" aria-hidden="true" />
                <div>
                  <div className="text-lg sm:text-xl font-bold text-gray-900 tabular-nums leading-tight">
                    {lots.length}
                  </div>
                  <div className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">
                    Lots
                  </div>
                </div>
                {categories.length > 0 && (
                  <>
                    <div className="h-8 w-px bg-gray-200" aria-hidden="true" />
                    <div>
                      <div className="text-lg sm:text-xl font-bold text-gray-900 tabular-nums leading-tight">
                        {categories.length}
                      </div>
                      <div className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">
                        Categories
                      </div>
                    </div>
                  </>
                )}
              </div>

              <Link
                href="/categories"
                className="text-xs sm:text-sm font-semibold text-[#0f6b47] hover:text-[#0a4d33] underline underline-offset-4 transition-colors whitespace-nowrap"
              >
                All categories
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Controls & Grids */}
      <section className="w-full py-8 lg:py-12">
        <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
          {/* Toolbar */}
          <div
            ref={filterBarRef}
            className="bg-white rounded-2xl border border-gray-200/90 p-3.5 sm:p-4 mb-8 shadow-2xs space-y-3"
          >
            {/* Row 1: Type Tabs + Search */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="inline-flex items-center p-1 bg-gray-100 rounded-xl border border-gray-200/70 self-start overflow-x-auto max-w-full">
                <button
                  type="button"
                  onClick={() => setActiveTab('all')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'all'
                      ? 'bg-white text-gray-900 shadow-xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  All ({filteredProducts.length + filteredLots.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'products'
                      ? 'bg-white text-gray-900 shadow-xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Products ({filteredProducts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('lots')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'lots'
                      ? 'bg-white text-gray-900 shadow-xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Wholesale Lots ({filteredLots.length})
                </button>
              </div>

              <div className="relative flex-1 md:max-w-sm">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, lots, SKU, or brand..."
                  className="w-full pl-9 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:border-[#0f6b47] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Row 2: Dropdown Filters + Sort */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-gray-100">
              <div className="flex flex-wrap items-center gap-2">
                {/* Category Dropdown */}
                {categoryOptions.length > 0 && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenMenu((prev) => (prev === 'category' ? null : 'category'))}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border text-xs transition-colors cursor-pointer whitespace-nowrap ${
                        openMenu === 'category' || selectedCategory !== 'all'
                          ? 'border-[#0f6b47]/60 text-gray-900'
                          : 'border-gray-200 hover:border-gray-300 text-gray-700'
                      }`}
                    >
                      <span className="text-gray-500">Category:</span>
                      <span className="font-semibold text-gray-900 max-w-[150px] truncate">
                        {selectedCategory === 'all' ? 'All' : selectedCategory}
                      </span>
                      <span className={`text-[9px] text-gray-500 transition-transform ${openMenu === 'category' ? 'rotate-180' : ''}`}>▾</span>
                    </button>

                    {openMenu === 'category' && (
                      <div className="absolute left-0 top-full mt-1.5 w-72 bg-white rounded-xl border border-gray-200/90 shadow-[0_12px_32px_rgba(0,0,0,0.12)] py-1.5 z-40 max-h-72 overflow-y-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategory('all');
                            setOpenMenu(null);
                          }}
                          className={`w-full flex items-center justify-between px-3.5 py-2 text-xs transition-colors cursor-pointer ${
                            selectedCategory === 'all'
                              ? 'bg-[#e6f5ee] text-[#0f6b47] font-bold'
                              : 'text-gray-700 hover:bg-gray-50 font-medium'
                          }`}
                        >
                          <span>All Categories</span>
                          {selectedCategory === 'all' && <Check className="w-3.5 h-3.5 text-[#0f6b47]" />}
                        </button>
                        {categoryOptions.map((cat) => {
                          const isSelected = selectedCategory === cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => {
                                setSelectedCategory(cat);
                                setOpenMenu(null);
                              }}
                              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs transition-colors cursor-pointer text-left ${
                                isSelected
                                  ? 'bg-[#e6f5ee] text-[#0f6b47] font-bold'
                                  : 'text-gray-700 hover:bg-gray-50 font-medium'
                              }`}
                            >
                              <span className="truncate">{cat}</span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-[#0f6b47] shrink-0" />}
                            </button>
                          );
                        })}
                        <div className="border-t border-gray-100 mt-1 pt-1 px-3 py-1.5">
                          <Link
                            href="/categories"
                            onClick={() => setOpenMenu(null)}
                            className="text-xs font-semibold text-[#0f6b47] hover:underline"
                          >
                            View all categories &amp; subcategories
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Region Dropdown */}
                {regionOptions.length > 0 && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenMenu((prev) => (prev === 'region' ? null : 'region'))}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border text-xs transition-colors cursor-pointer whitespace-nowrap ${
                        openMenu === 'region' || selectedRegion !== 'all'
                          ? 'border-[#0f6b47]/60 text-gray-900'
                          : 'border-gray-200 hover:border-gray-300 text-gray-700'
                      }`}
                    >
                      <span className="text-gray-500">Region:</span>
                      <span className="font-semibold text-gray-900">
                        {selectedRegion === 'all'
                          ? 'All'
                          : `${activeRegionOption?.shortLabel || selectedRegion} (${activeRegionOption?.count ?? 0})`}
                      </span>
                      <span className={`text-[9px] text-gray-500 transition-transform ${openMenu === 'region' ? 'rotate-180' : ''}`}>▾</span>
                    </button>

                    {openMenu === 'region' && (
                      <div className="absolute left-0 top-full mt-1.5 w-56 bg-white rounded-xl border border-gray-200/90 shadow-[0_12px_32px_rgba(0,0,0,0.12)] py-1.5 z-40 max-h-64 overflow-y-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRegion('all');
                            setOpenMenu(null);
                          }}
                          className={`w-full flex items-center justify-between px-3.5 py-2 text-xs transition-colors cursor-pointer ${
                            selectedRegion === 'all'
                              ? 'bg-[#e6f5ee] text-[#0f6b47] font-bold'
                              : 'text-gray-700 hover:bg-gray-50 font-medium'
                          }`}
                        >
                          <span>All Regions</span>
                          {selectedRegion === 'all' && <Check className="w-3.5 h-3.5 text-[#0f6b47]" />}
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
                              <span className="truncate">{reg.shortLabel} ({reg.count})</span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-[#0f6b47] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Condition Dropdown */}
                {conditionOptions.length > 0 && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenMenu((prev) => (prev === 'condition' ? null : 'condition'))}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border text-xs transition-colors cursor-pointer whitespace-nowrap ${
                        openMenu === 'condition' || selectedCondition !== 'all'
                          ? 'border-[#0f6b47]/60 text-gray-900'
                          : 'border-gray-200 hover:border-gray-300 text-gray-700'
                      }`}
                    >
                      <span className="text-gray-500">Condition:</span>
                      <span className="font-semibold text-gray-900 max-w-[120px] truncate">
                        {selectedCondition === 'all' ? 'All' : selectedCondition}
                      </span>
                      <span className={`text-[9px] text-gray-500 transition-transform ${openMenu === 'condition' ? 'rotate-180' : ''}`}>▾</span>
                    </button>

                    {openMenu === 'condition' && (
                      <div className="absolute left-0 top-full mt-1.5 w-60 bg-white rounded-xl border border-gray-200/90 shadow-[0_12px_32px_rgba(0,0,0,0.12)] py-1.5 z-40 max-h-64 overflow-y-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCondition('all');
                            setOpenMenu(null);
                          }}
                          className={`w-full flex items-center justify-between px-3.5 py-2 text-xs transition-colors cursor-pointer ${
                            selectedCondition === 'all'
                              ? 'bg-[#e6f5ee] text-[#0f6b47] font-bold'
                              : 'text-gray-700 hover:bg-gray-50 font-medium'
                          }`}
                        >
                          <span>All Conditions</span>
                          {selectedCondition === 'all' && <Check className="w-3.5 h-3.5 text-[#0f6b47]" />}
                        </button>
                        {conditionOptions.map((cond) => {
                          const isSelected = selectedCondition === cond.name;
                          return (
                            <button
                              key={cond.name}
                              type="button"
                              onClick={() => {
                                setSelectedCondition(cond.name);
                                setOpenMenu(null);
                              }}
                              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs transition-colors cursor-pointer text-left ${
                                isSelected
                                  ? 'bg-[#e6f5ee] text-[#0f6b47] font-bold'
                                  : 'text-gray-700 hover:bg-gray-50 font-medium'
                              }`}
                            >
                              <span className="truncate">{cond.name} ({cond.count})</span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-[#0f6b47] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Price Filter Toggle */}
                <button
                  type="button"
                  onClick={() => setIsExtraFiltersOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isExtraFiltersOpen || hasPriceFilter
                      ? 'bg-[#0f6b47] text-white border-[#0f6b47]'
                      : 'bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Price</span>
                </button>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold text-gray-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Clear all</span>
                  </button>
                )}
              </div>

              {/* Right: Count + Sort */}
              <div className="flex items-center gap-3 ml-auto">
                <span className="text-xs text-gray-500 font-medium whitespace-nowrap hidden sm:inline">
                  <strong className="text-gray-900">{totalMatches}</strong> listings
                </span>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenMenu((prev) => (prev === 'sort' ? null : 'sort'))}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border text-xs transition-colors cursor-pointer whitespace-nowrap ${
                      openMenu === 'sort'
                        ? 'border-[#0f6b47]/60 text-gray-900'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                    }`}
                  >
                    <span className="text-gray-500">Sort:</span>
                    <span className="font-semibold text-gray-900">{activeSortOption.label}</span>
                    <span className={`text-[9px] text-gray-500 transition-transform ${openMenu === 'sort' ? 'rotate-180' : ''}`}>▾</span>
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
            </div>

            {isExtraFiltersOpen && (
              <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center gap-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  Price Range (USD):
                </span>
                <input
                  type="number"
                  min="0"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-28 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-900 focus:bg-white focus:outline-none focus:border-[#0f6b47]"
                />
                <span className="text-gray-400 text-xs">–</span>
                <input
                  type="number"
                  min="0"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-28 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-900 focus:bg-white focus:outline-none focus:border-[#0f6b47]"
                />
                {hasPriceFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setMinPrice('');
                      setMaxPrice('');
                    }}
                    className="text-xs font-semibold text-[#0f6b47] hover:underline cursor-pointer"
                  >
                    Reset price
                  </button>
                )}
              </div>
            )}
          </div>

          {/* All Wholesale Lots Section */}
          {showLots && (
            <div className={showProducts ? 'mb-14' : ''}>
              <div className="flex items-end justify-between gap-4 mb-5">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold !text-black text-black tracking-tight">
                    Wholesale Lots &amp; Pallets
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-0.5 flex items-center gap-2">
                    <span>
                      {filteredLots.length} {filteredLots.length === 1 ? 'lot' : 'lots'} available
                    </span>
                    {hydratingLots && lots.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#0f6b47]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#14b875] animate-pulse" />
                        Loading all lots...
                      </span>
                    )}
                  </p>
                </div>
                {activeTab === 'all' && filteredLots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('lots')}
                    className="text-xs font-semibold text-[#0f6b47] hover:underline cursor-pointer shrink-0"
                  >
                    View lots only
                  </button>
                )}
              </div>

              {loadingLots && lots.length === 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <LotCard
                      key={`lot-skel-${idx}`}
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
                  ))}
                </div>
              ) : filteredLots.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredLots.slice(0, visibleLotsCount).map((lot, idx) => (
                      <LotCard
                        key={lot.id}
                        {...lot}
                        priority={idx < 3}
                        isLoading={false}
                      />
                    ))}
                  </div>
                  {filteredLots.length > visibleLotsCount && (
                    <div className="mt-8 flex justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setVisibleLotsCount((prev) => prev + LOTS_LOAD_STEP)}
                        className="px-6 py-2.5 rounded-full bg-white hover:bg-gray-50 border border-gray-300 text-gray-800 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                      >
                        Load more lots ({filteredLots.length - visibleLotsCount} remaining)
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisibleLotsCount(filteredLots.length)}
                        className="px-5 py-2.5 rounded-full text-[#0f6b47] hover:underline text-xs sm:text-sm font-semibold cursor-pointer"
                      >
                        Show all
                      </button>
                    </div>
                  )}
                </>
              ) : lotsLoadFailed && lots.length === 0 ? (
                <div className="py-12 bg-white rounded-2xl border border-gray-200 text-center px-6">
                  <SearchX className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-gray-900">Unable to load wholesale lots right now</p>
                  <p className="text-xs text-gray-500 mt-1">
                    The lots service took too long to respond. Please try again.
                  </p>
                  <button
                    type="button"
                    onClick={() => fetchAllLots.current(true)}
                    className="mt-4 px-5 py-2 rounded-full bg-[#0f6b47] hover:bg-[#0c5639] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Retry loading lots
                  </button>
                </div>
              ) : (
                <div className="py-12 bg-white rounded-2xl border border-gray-200 text-center px-6">
                  <SearchX className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-gray-900">No wholesale lots match your filters</p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-3 px-4 py-2 rounded-full bg-[#0f6b47] text-white text-xs font-semibold cursor-pointer"
                    >
                      Clear all filters
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* All Products Section */}
          {showProducts && (
            <div>
              <div className="flex items-end justify-between gap-4 mb-5">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold !text-black text-black tracking-tight">
                    All Products
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                    {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'} available
                  </p>
                </div>
                <Link
                  href="/categories"
                  className="text-xs font-semibold text-[#0f6b47] hover:underline shrink-0"
                >
                  Browse by category
                </Link>
              </div>

              {loadingProducts && products.length === 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <ProductCard
                      key={`prod-skel-${idx}`}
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
              ) : filteredProducts.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {filteredProducts.slice(0, visibleProductsCount).map((product, idx) => (
                      <ProductCard
                        key={product.id}
                        {...product}
                        priority={idx < 4}
                        isLoading={false}
                      />
                    ))}
                  </div>
                  {filteredProducts.length > visibleProductsCount && (
                    <div className="mt-8 flex justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setVisibleProductsCount((prev) => prev + PRODUCTS_LOAD_STEP)}
                        className="px-6 py-2.5 rounded-full bg-white hover:bg-gray-50 border border-gray-300 text-gray-800 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                      >
                        Load more products ({filteredProducts.length - visibleProductsCount} remaining)
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisibleProductsCount(filteredProducts.length)}
                        className="px-5 py-2.5 rounded-full text-[#0f6b47] hover:underline text-xs sm:text-sm font-semibold cursor-pointer"
                      >
                        Show all
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-12 bg-white rounded-2xl border border-gray-200 text-center px-6">
                  <SearchX className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-gray-900">No products match your filters</p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-3 px-4 py-2 rounded-full bg-[#0f6b47] text-white text-xs font-semibold cursor-pointer"
                    >
                      Clear all filters
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
