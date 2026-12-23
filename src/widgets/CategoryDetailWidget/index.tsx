"use client";

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Search,
  SearchX,
  ArrowLeft,
  SlidersHorizontal,
  X,
  Check,
} from 'lucide-react';
import ProductCard from '../../components/ProductCard';
import PriceRangeSlider from '../../components/PriceRangeSlider';
import CategoryAboutSection from '../CategoryAboutSection';
import { useAppDispatch, useAppSelector } from '../../store';
import { Category, fetchCategories, setCategories } from '../../store/slices/categorySlice';
import { catalogService, ProductItem } from '../../services/catalogService';

interface CategoryDetailWidgetProps {
  categorySlug: string;
  initialProducts?: ProductItem[];
  initialCategories?: Category[];
}

type SortOptionKey = 'newest' | 'discount' | 'price_asc' | 'price_desc' | 'qty_desc';

const SORT_OPTIONS: { key: SortOptionKey; label: string }[] = [
  { key: 'newest', label: 'New arrivals' },
  { key: 'discount', label: 'Highest savings %' },
  { key: 'price_asc', label: 'Price: Low to High' },
  { key: 'price_desc', label: 'Price: High to Low' },
  { key: 'qty_desc', label: 'Highest quantity' },
];

const REGION_DISPLAY_SHORT: Record<string, string> = {
  'united arab emirates': 'UAE',
  'saudi arabia': 'Saudi Arabia',
  'united states': 'USA',
  'united kingdom': 'UK',
};

function resolveProductRegion(product: ProductItem): string {
  const raw = (product.inventory_country || product.country || product.location || product.inventory_location || '').trim();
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

function getProductDiscountPct(p: ProductItem): number {
  const orig = Number(p.originalPrice || p.msrp || 0);
  const price = Number(p.price || 0);
  if (orig > price && price > 0) {
    return Math.round(((orig - price) / orig) * 100);
  }
  if (p.offer) {
    const match = String(p.offer).match(/(\d+(?:\.\d+)?)\s*%/);
    if (match) return Math.round(parseFloat(match[1]));
  }
  return 0;
}

export default function CategoryDetailWidget({
  categorySlug,
  initialProducts = [],
  initialCategories = [],
}: CategoryDetailWidgetProps) {
  const dispatch = useAppDispatch();
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [apiProducts, setApiProducts] = useState<ProductItem[]>(initialProducts);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(initialProducts.length === 0);

  // Filter & Sort State
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [selectedCondition, setSelectedCondition] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [certifiedOnly, setCertifiedOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOptionKey>('newest');
  const [isMoreFiltersOpen, setIsMoreFiltersOpen] = useState<boolean>(false);
  const [openMenu, setOpenMenu] = useState<'region' | 'condition' | 'brand' | 'sort' | null>(null);

  const filterBarRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click/tap or Escape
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

  // Strictly use categories & subcategories from backend API
  const { categories: reduxCategories } = useAppSelector((state) => state.categories);

  useEffect(() => {
    if (initialCategories.length > 0) {
      dispatch(setCategories(initialCategories));
    } else if (reduxCategories.length === 0) {
      dispatch(fetchCategories());
    }
  }, [dispatch, initialCategories, reduxCategories.length]);

  const categories = reduxCategories.length > 0 ? reduxCategories : initialCategories;

  // Normalize slug for matching
  const normalizedSlug = (categorySlug || '').toLowerCase().trim();

  // Find active category from store or matching name/slug
  const currentCategory = useMemo(() => {
    if (!categories || categories.length === 0) return null;

    return categories.find((cat) => {
      const slug = cat.slug || cat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      return slug === normalizedSlug || cat.name.toLowerCase() === normalizedSlug.replace(/-/g, ' ');
    }) || null;
  }, [categories, normalizedSlug]);

  const categoryTitle = currentCategory 
    ? currentCategory.name 
    : normalizedSlug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  // Fetch products from /api/products/
  useEffect(() => {
    let isMounted = true;
    const hasInitialForView = !searchQuery.trim() && initialProducts.length > 0 && apiProducts.length > 0;
    if (!hasInitialForView) {
      setLoadingProducts(true);
    }

    catalogService.getProducts({ category: categoryTitle, search: searchQuery, limit: 48 })
      .then((data) => {
        if (isMounted) {
          const productsOnly = data.filter((item) => {
            if (item.type === 'lot') return false;
            if (!item.title || item.title.trim() === '') return false;
            return true;
          });
          if (productsOnly.length > 0 || !hasInitialForView) {
            setApiProducts(productsOnly);
          }
          setLoadingProducts(false);
        }
      })
      .catch((err) => {
        console.warn('[CategoryDetailWidget] API fetch error:', err);
        if (isMounted) {
          if (!hasInitialForView) setApiProducts([]);
          setLoadingProducts(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [categoryTitle, searchQuery]);

  // Extract subcategories array strictly from API category object
  const subCategoriesList = useMemo(() => {
    if (!currentCategory) return [];
    const subs = currentCategory.subcategories || currentCategory.sub_categories || [];
    return subs
      .map((s: any) => (typeof s === 'string' ? s : s?.name || s?.title || ''))
      .filter(Boolean);
  }, [currentCategory]);

  // Sync optional ?sub= query param with API subcategories
  useEffect(() => {
    if (typeof window === 'undefined' || subCategoriesList.length === 0) return;
    const subParam = new URLSearchParams(window.location.search).get('sub')?.toLowerCase().trim();
    if (!subParam) return;
    const matchedSub = subCategoriesList.find((name) => {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      return slug === subParam || name.toLowerCase() === subParam.replace(/-/g, ' ');
    });
    if (matchedSub) {
      setSelectedSubCategory(matchedSub);
    }
  }, [subCategoriesList]);

  // Derive Region, Condition, and Brand filter options dynamically from loaded category products
  const regionOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of apiProducts) {
      const reg = resolveProductRegion(p);
      if (!reg) continue;
      counts.set(reg, (counts.get(reg) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({
        name,
        shortLabel: getShortRegionLabel(name),
        count,
      }));
  }, [apiProducts]);

  const conditionOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of apiProducts) {
      const cond = (p.condition || '').trim();
      if (!cond) continue;
      counts.set(cond, (counts.get(cond) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }, [apiProducts]);

  const brandOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of apiProducts) {
      const brand = (p.brand || '').trim();
      if (!brand || brand === '-') continue;
      counts.set(brand, (counts.get(brand) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }, [apiProducts]);

  const maxCategoryPrice = useMemo(() => {
    let maxVal = 0;
    for (const p of apiProducts) {
      const price = Number(p.price || 0);
      if (Number.isFinite(price) && price > maxVal) maxVal = price;
    }
    return maxVal > 0 ? maxVal : 10000;
  }, [apiProducts]);

  const activeAdvancedFilterCount = useMemo(() => {
    let count = 0;
    if (minPrice.trim() !== '') count += 1;
    if (maxPrice.trim() !== '') count += 1;
    if (minDiscount > 0) count += 1;
    if (certifiedOnly) count += 1;
    return count;
  }, [minPrice, maxPrice, minDiscount, certifiedOnly]);

  const hasAnyActiveFilter =
    selectedSubCategory !== 'all' ||
    selectedRegion !== 'all' ||
    selectedCondition !== 'all' ||
    selectedBrand !== 'all' ||
    activeAdvancedFilterCount > 0 ||
    searchQuery.trim() !== '';

  const handleResetAllFilters = () => {
    setSelectedSubCategory('all');
    setSelectedRegion('all');
    setSelectedCondition('all');
    setSelectedBrand('all');
    setMinPrice('');
    setMaxPrice('');
    setMinDiscount(0);
    setCertifiedOnly(false);
    setSearchQuery('');
    setSortBy('newest');
  };

  // Apply all filters + sorting
  const filteredProducts = useMemo(() => {
    const minP = minPrice.trim() !== '' ? parseFloat(minPrice) : null;
    const maxP = maxPrice.trim() !== '' ? parseFloat(maxPrice) : null;

    const list = apiProducts.filter((prod) => {
      if (selectedSubCategory !== 'all') {
        const subCat = (prod.subCategory || '').toLowerCase();
        const mainCat = (prod.category || '').toLowerCase();
        const selected = selectedSubCategory.toLowerCase();
        if (subCat !== selected && mainCat !== selected) {
          return false;
        }
      }

      if (selectedRegion !== 'all') {
        if (resolveProductRegion(prod).toLowerCase() !== selectedRegion.toLowerCase()) {
          return false;
        }
      }

      if (selectedCondition !== 'all') {
        if ((prod.condition || '').trim().toLowerCase() !== selectedCondition.toLowerCase()) {
          return false;
        }
      }

      if (selectedBrand !== 'all') {
        if ((prod.brand || '').trim().toLowerCase() !== selectedBrand.toLowerCase()) {
          return false;
        }
      }

      const prodPrice = Number(prod.price || 0);
      if (minP !== null && !isNaN(minP) && prodPrice < minP) return false;
      if (maxP !== null && !isNaN(maxP) && prodPrice > maxP) return false;

      if (minDiscount > 0 && getProductDiscountPct(prod) < minDiscount) return false;

      if (certifiedOnly && !prod.isCertified) return false;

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
      sorted.sort((a, b) => getProductDiscountPct(b) - getProductDiscountPct(a));
    } else if (sortBy === 'price_asc') {
      sorted.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else if (sortBy === 'qty_desc') {
      sorted.sort((a, b) => Number(b.quantity || b.estQty || 0) - Number(a.quantity || a.estQty || 0));
    }

    return sorted;
  }, [
    apiProducts,
    selectedSubCategory,
    selectedRegion,
    selectedCondition,
    selectedBrand,
    minPrice,
    maxPrice,
    minDiscount,
    certifiedOnly,
    sortBy,
  ]);

  const activeRegionOption = regionOptions.find((r) => r.name === selectedRegion);
  const activeSortOption = SORT_OPTIONS.find((s) => s.key === sortBy) || SORT_OPTIONS[0];

  return (
    <div className="w-full flex flex-col">
      <div className="w-full bg-[#f8faf9] py-10 lg:py-16">
        <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
        
        {/* Navigation Breadcrumb & Title */}
        <div className="mb-6">
          <Link
            href="/categories"
            className="inline-flex items-center text-xs font-bold text-[#0f7a61] hover:underline mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to All Categories
          </Link>
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="!text-3xl lg:!text-4xl font-extrabold !text-black text-black tracking-tight capitalize">
                {normalizedSlug === 'apparel-footwear-accessories'
                  ? 'Apparel, Footwear & Accessories Wholesale'
                  : normalizedSlug === 'automotive' || normalizedSlug === 'automotive-surplus'
                  ? 'Automotive Surplus Products & Accessories'
                  : normalizedSlug === 'books-stationery-office-supplies'
                  ? 'Books and Stationery Surplus'
                  : categoryTitle}
              </h1>
              {normalizedSlug === 'apparel-footwear-accessories' && (
                <p className="text-sm sm:text-[15px] text-gray-600 mt-1.5 leading-relaxed">
                  Apparel, footwear &amp; accessories wholesale overstock?{' '}
                  <Link href="/" className="text-[#0f7a61] font-semibold hover:underline">
                    Buy &amp; sell excess inventory &amp; overstock items
                  </Link>{' '}
                  with Surplus Market.
                </p>
              )}
              {(normalizedSlug === 'automotive' || normalizedSlug === 'automotive-surplus') && (
                <p className="text-sm sm:text-[15px] text-gray-600 mt-1.5 leading-relaxed">
                  Source quality automotive surplus, liquidation auto parts, and wholesale vehicle accessories at competitive prices across global markets.
                </p>
              )}
              {normalizedSlug === 'books-stationery-office-supplies' && (
                <p className="text-sm sm:text-[15px] text-gray-600 mt-1.5 leading-relaxed">
                  Source bulk books and stationery surplus or clear excess stock fast with Surplus Market.
                </p>
              )}
            </div>

            {/* Search Bar Input */}
            <div className="relative w-full md:w-[360px]">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <Search className="w-4 h-4 text-[#0f7a61]" />
              </div>
              <input
                type="text"
                placeholder={`Search in ${categoryTitle}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-9 py-2.5 bg-white border border-gray-200 rounded-full text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0f7a61]/20 focus:border-[#0f7a61] transition-all shadow-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-xs font-bold text-gray-400 hover:text-gray-600 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Subcategories Pills Row */}
        {subCategoriesList.length > 0 && (
          <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-gray-200">
            <button
              type="button"
              onClick={() => setSelectedSubCategory('all')}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer shrink-0 ${
                selectedSubCategory === 'all'
                  ? 'bg-[#0f6b47] text-white border-[#0f6b47] shadow-2xs'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-[#0f6b47]/50 hover:text-[#0f6b47]'
              }`}
            >
              All ({subCategoriesList.length})
            </button>

            {subCategoriesList.map((subName: string, idx: number) => {
              const isActive = selectedSubCategory.toLowerCase() === subName.toLowerCase();
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedSubCategory(isActive ? 'all' : subName)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-[#0f6b47] text-white border-[#0f6b47] shadow-2xs'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-[#0f6b47]/50 hover:text-[#0f6b47]'
                  }`}
                >
                  {subName}
                </button>
              );
            })}
          </div>
        )}

        {/* Filter & Sort Toolbar */}
        <div
          ref={filterBarRef}
          className="bg-white rounded-2xl border border-gray-200/90 p-3 sm:p-4 mb-6 shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Left Filter Dropdowns */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Region Dropdown */}
              {regionOptions.length > 0 && (
                <div className="relative" data-filter-dropdown>
                  <button
                    type="button"
                    onClick={() => setOpenMenu((prev) => (prev === 'region' ? null : 'region'))}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border text-xs transition-colors cursor-pointer whitespace-nowrap ${
                      openMenu === 'region' || selectedRegion !== 'all'
                        ? 'border-[#0f6b47]/60 text-gray-900'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                    }`}
                    aria-expanded={openMenu === 'region'}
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
                        <span>All Regions ({apiProducts.length})</span>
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
                <div className="relative" data-filter-dropdown>
                  <button
                    type="button"
                    onClick={() => setOpenMenu((prev) => (prev === 'condition' ? null : 'condition'))}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border text-xs transition-colors cursor-pointer whitespace-nowrap ${
                      openMenu === 'condition' || selectedCondition !== 'all'
                        ? 'border-[#0f6b47]/60 text-gray-900'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                    }`}
                    aria-expanded={openMenu === 'condition'}
                  >
                    <span className="text-gray-500">Condition:</span>
                    <span className="font-semibold text-gray-900 max-w-[130px] truncate">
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

              {/* Brand Dropdown */}
              {brandOptions.length > 0 && (
                <div className="relative" data-filter-dropdown>
                  <button
                    type="button"
                    onClick={() => setOpenMenu((prev) => (prev === 'brand' ? null : 'brand'))}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border text-xs transition-colors cursor-pointer whitespace-nowrap ${
                      openMenu === 'brand' || selectedBrand !== 'all'
                        ? 'border-[#0f6b47]/60 text-gray-900'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                    }`}
                    aria-expanded={openMenu === 'brand'}
                  >
                    <span className="text-gray-500">Brand:</span>
                    <span className="font-semibold text-gray-900 max-w-[130px] truncate">
                      {selectedBrand === 'all' ? 'All' : selectedBrand}
                    </span>
                    <span className={`text-[9px] text-gray-500 transition-transform ${openMenu === 'brand' ? 'rotate-180' : ''}`}>▾</span>
                  </button>

                  {openMenu === 'brand' && (
                    <div className="absolute left-0 top-full mt-1.5 w-60 bg-white rounded-xl border border-gray-200/90 shadow-[0_12px_32px_rgba(0,0,0,0.12)] py-1.5 z-40 max-h-64 overflow-y-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBrand('all');
                          setOpenMenu(null);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2 text-xs transition-colors cursor-pointer ${
                          selectedBrand === 'all'
                            ? 'bg-[#e6f5ee] text-[#0f6b47] font-bold'
                            : 'text-gray-700 hover:bg-gray-50 font-medium'
                        }`}
                      >
                        <span>All Brands</span>
                        {selectedBrand === 'all' && <Check className="w-3.5 h-3.5 text-[#0f6b47]" />}
                      </button>
                      {brandOptions.map((brand) => {
                        const isSelected = selectedBrand === brand.name;
                        return (
                          <button
                            key={brand.name}
                            type="button"
                            onClick={() => {
                              setSelectedBrand(brand.name);
                              setOpenMenu(null);
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs transition-colors cursor-pointer text-left ${
                              isSelected
                                ? 'bg-[#e6f5ee] text-[#0f6b47] font-bold'
                                : 'text-gray-700 hover:bg-gray-50 font-medium'
                            }`}
                          >
                            <span className="truncate">{brand.name} ({brand.count})</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-[#0f6b47] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* More Filters Toggle (Price Range, Discount, Certified) */}
              <button
                type="button"
                onClick={() => setIsMoreFiltersOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isMoreFiltersOpen || activeAdvancedFilterCount > 0
                    ? 'bg-[#0f6b47] text-white border-[#0f6b47]'
                    : 'bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
                {activeAdvancedFilterCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-white text-[#0f6b47] text-[10px] font-bold leading-none">
                    {activeAdvancedFilterCount}
                  </span>
                )}
              </button>

              {hasAnyActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetAllFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold text-gray-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear all</span>
                </button>
              )}
            </div>

            {/* Right: Count + Sort Dropdown */}
            <div className="flex items-center gap-3 ml-auto">
              <span className="text-xs text-gray-500 font-medium whitespace-nowrap hidden sm:inline">
                <strong className="text-gray-900">{filteredProducts.length}</strong> products
              </span>

              <div className="relative" data-filter-dropdown>
                <button
                  type="button"
                  onClick={() => setOpenMenu((prev) => (prev === 'sort' ? null : 'sort'))}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border text-xs transition-colors cursor-pointer whitespace-nowrap ${
                    openMenu === 'sort'
                      ? 'border-[#0f6b47]/60 text-gray-900'
                      : 'border-gray-200 hover:border-gray-300 text-gray-700'
                  }`}
                  aria-expanded={openMenu === 'sort'}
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

          {/* Expandable Advanced Filters Row */}
          {isMoreFiltersOpen && (
            <div className="mt-3.5 pt-3.5 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
              {/* Price Range (USD) */}
              <PriceRangeSlider
                compact
                maxBound={maxCategoryPrice}
                minValue={minPrice}
                maxValue={maxPrice}
                onChange={(nextMin, nextMax) => {
                  setMinPrice(nextMin);
                  setMaxPrice(nextMax);
                }}
                onReset={() => {
                  setMinPrice('');
                  setMaxPrice('');
                }}
              />

              {/* Minimum Discount */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                  Minimum Savings
                </label>
                <select
                  value={minDiscount}
                  onChange={(e) => setMinDiscount(Number(e.target.value))}
                  className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-gray-800 focus:bg-white focus:outline-none focus:border-[#0f6b47] cursor-pointer"
                >
                  <option value={0}>Any savings</option>
                  <option value={20}>20% off or more</option>
                  <option value={40}>40% off or more</option>
                  <option value={60}>60% off or more</option>
                </select>
              </div>

              {/* Certified Toggle */}
              <div className="flex items-center h-[34px]">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={certifiedOnly}
                    onChange={(e) => setCertifiedOnly(e.target.checked)}
                    className="w-4 h-4 rounded border-gray-300 text-[#0f6b47] focus:ring-[#0f6b47] cursor-pointer"
                  />
                  <span>Third-party certified only</span>
                </label>
              </div>

              {/* Quick Reset */}
              <div className="flex sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setMinPrice('');
                    setMaxPrice('');
                    setMinDiscount(0);
                    setCertifiedOnly(false);
                  }}
                  className="px-3.5 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors cursor-pointer"
                >
                  Reset extra filters
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Products Grid */}
        <div className="space-y-4">
          <div className="flex justify-between items-center text-sm sm:hidden">
            <span className="font-bold text-gray-900">
              {filteredProducts.length} <span className="text-gray-500 font-normal">products found</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {loadingProducts ? (
              Array.from({ length: 8 }).map((_, idx) => (
                <ProductCard
                  key={`skeleton-${idx}`}
                  image=""
                  category=""
                  title=""
                  moq={0}
                  estQty={0}
                  price={0}
                  isLoading={true}
                />
              ))
            ) : filteredProducts.length > 0 ? (
              filteredProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  {...product}
                  priority={idx < 4}
                  isLoading={false}
                />
              ))
            ) : (
              <div className="col-span-full py-20 bg-white rounded-3xl border border-gray-200 text-center p-8 shadow-xs">
                <SearchX className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <h3 className="text-lg font-bold !text-black text-black mb-1">No products available</h3>
                <p className="text-gray-500 text-sm mb-4">
                  No products are currently available matching your selected filters.
                </p>
                <button
                  type="button"
                  onClick={handleResetAllFilters}
                  className="bg-[#0f6b47] text-white font-bold text-xs px-5 py-2.5 rounded-full hover:bg-[#0b5638] cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        </div>

        </div>
      </div>

      <CategoryAboutSection
        categorySlug={normalizedSlug}
        categoryTitle={categoryTitle}
        subCategories={subCategoriesList}
      />
    </div>
  );
}

