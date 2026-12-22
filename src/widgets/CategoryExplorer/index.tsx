"use client";

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Search, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store';
import { Category, fetchCategories, setCategories } from '../../store/slices/categorySlice';
import { useLanguage } from '../../context/LanguageContext';
import { getCategoryIconPath } from '../../data/categoryIcons';
import { catalogService, ProductItem, LotItem } from '../../services/catalogService';
import ProductCard from '../../components/ProductCard';
import LotCard from '../../components/LotCard';

interface CategoryExplorerProps {
  initialCategories?: Category[];
  initialProducts?: ProductItem[];
  initialLots?: LotItem[];
}

export default function CategoryExplorer({
  initialCategories = [],
  initialProducts = [],
  initialLots = [],
}: CategoryExplorerProps) {
  const { t, tCategory } = useLanguage();
  const dispatch = useAppDispatch();

  const [categoryFilter, setCategoryFilter] = useState('');
  const [inventoryTab, setInventoryTab] = useState<'products' | 'lots'>('products');
  const [products, setProducts] = useState<ProductItem[]>(initialProducts);
  const [lots, setLots] = useState<LotItem[]>(initialLots);
  const [loadingInventory, setLoadingInventory] = useState<boolean>(
    initialProducts.length === 0 && initialLots.length === 0
  );

  // Strictly use categories & subcategories from backend API (no static/fallback lists)
  const { categories: reduxCategories, loading } = useAppSelector((state) => state.categories);

  useEffect(() => {
    if (initialCategories.length > 0) {
      dispatch(setCategories(initialCategories));
    } else if (reduxCategories.length === 0) {
      dispatch(fetchCategories());
    }
  }, [dispatch, initialCategories, reduxCategories.length]);

  // Fallback client load only if SSR did not receive products/lots
  useEffect(() => {
    if (initialProducts.length > 0 || initialLots.length > 0) return;
    let isCancelled = false;
    setLoadingInventory(true);
    Promise.allSettled([
      catalogService.getProducts({ limit: 8 }),
      catalogService.getLots({ limit: 4 }),
    ]).then(([pRes, lRes]) => {
      if (isCancelled) return;
      if (pRes.status === 'fulfilled' && pRes.value.length > 0) setProducts(pRes.value.slice(0, 8));
      if (lRes.status === 'fulfilled' && lRes.value.length > 0) setLots(lRes.value.slice(0, 4));
      setLoadingInventory(false);
    });
    return () => {
      isCancelled = true;
    };
  }, [initialProducts.length, initialLots.length]);

  const categories = reduxCategories.length > 0 ? reduxCategories : initialCategories;

  const normalizeSubName = (sub: any): string =>
    typeof sub === 'string' ? sub : String(sub?.name || sub?.title || '');

  const normalizeSubSlug = (sub: any): string => {
    if (typeof sub === 'object' && sub?.slug) return String(sub.slug);
    return normalizeSubName(sub).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  };

  const totalCategories = categories.length;

  const filteredCategories = useMemo(() => {
    const q = categoryFilter.toLowerCase().trim();

    return categories
      .filter((cat) => {
        if (!q) return true;
        const catMatch = (cat.name || '').toLowerCase().includes(q);
        const subs = cat.subcategories || cat.sub_categories || [];
        const subMatch = subs.some((s: any) => normalizeSubName(s).toLowerCase().includes(q));
        return catMatch || subMatch;
      })
      .map((cat) => {
        const subs = cat.subcategories || cat.sub_categories || [];
        if (!q) return { ...cat, displaySubs: subs };
        const filteredSubs = subs.filter(
          (s: any) =>
            normalizeSubName(s).toLowerCase().includes(q) ||
            (cat.name || '').toLowerCase().includes(q)
        );
        return {
          ...cat,
          displaySubs: filteredSubs.length > 0 ? filteredSubs : subs,
        };
      });
  }, [categories, categoryFilter]);

  return (
    <div className="w-full flex flex-col bg-[#f8faf9]">
      {/* 1. SIMPLE COMPACT BANNER */}
      <section className="w-full bg-[#0d261a] text-white border-b border-emerald-950/60">
        <div className="container mx-auto px-4 lg:px-8 max-w-7xl py-8 sm:py-11">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-white/65 mb-3">
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-white font-medium">Buy</span>
          </nav>

          <div className="max-w-2xl">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[2.9rem] xl:text-[3.4rem] font-extrabold !text-white tracking-tight leading-[1.12] mb-3">
              Buy Surplus Inventory
            </h1>
            <p className="text-emerald-50/80 text-sm sm:text-base leading-relaxed mb-6">
              Source verified overstock, factory excess, and manifested wholesale liquidation lots across{' '}
              {totalCategories > 0 ? `${totalCategories} industrial categories` : 'all industrial categories'}.
              Direct B2B wholesale pricing with full manifest transparency, escrow protection, and coordinated freight dispatch.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/buy/product"
                className="inline-flex items-center justify-center h-11 px-6 rounded-full bg-[#14b875] hover:bg-[#119e64] text-[#051c14] font-bold text-xs sm:text-sm transition-colors whitespace-nowrap"
              >
                Browse Products
              </Link>
              <Link
                href="/buy/lot"
                className="inline-flex items-center justify-center h-11 px-6 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/25 font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap"
              >
                Wholesale Lots
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SHOP BY CATEGORY GRID */}
      <section className="w-full py-9 lg:py-11">
        <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div className="flex items-baseline gap-2.5">
              <h2 className="!text-xl sm:!text-2xl font-bold !text-gray-900 tracking-tight">
                {categoryFilter ? `Results for "${categoryFilter}"` : 'Shop by Category'}
              </h2>
              {totalCategories > 0 && (
                <span className="text-xs font-medium text-gray-500">
                  ({filteredCategories.length})
                </span>
              )}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                placeholder="Filter categories..."
                className="w-full pl-9 pr-8 py-2 bg-white text-xs sm:text-sm text-gray-900 placeholder-gray-400 rounded-xl border border-gray-200 focus:outline-none focus:border-[#0f6b47] transition-colors"
              />
              {categoryFilter && (
                <button
                  type="button"
                  onClick={() => setCategoryFilter('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5 cursor-pointer"
                  aria-label="Clear filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {loading && categories.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl p-5 border border-gray-200/80 animate-pulse h-[250px] flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-gray-200 rounded-xl shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-3/4" />
                        <div className="h-3 bg-gray-100 rounded w-1/2" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="h-3.5 bg-gray-100 rounded w-full" />
                      <div className="h-3.5 bg-gray-100 rounded w-5/6" />
                      <div className="h-3.5 bg-gray-100 rounded w-4/5" />
                      <div className="h-3.5 bg-gray-100 rounded w-2/3" />
                    </div>
                  </div>
                  <div className="h-3.5 bg-gray-100 rounded w-1/4 pt-3 border-t border-gray-100" />
                </div>
              ))}
            </div>
          ) : filteredCategories.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
              {filteredCategories.map((cat) => {
                const iconPath = getCategoryIconPath(cat.slug || cat.name);
                const subs = cat.displaySubs || [];
                const catSlug = cat.slug || cat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                const categoryUrl = `/buy/${catSlug}`;

                return (
                  <div
                    key={cat.id}
                    className="bg-white rounded-2xl p-5 border border-gray-200/90 hover:border-[#0f6b47]/50 hover:shadow-sm transition-all flex flex-col justify-between group"
                  >
                    <div>
                      <Link href={categoryUrl} className="flex items-start gap-3 mb-3.5">
                        <div className="w-10 h-10 rounded-xl bg-[#f3f8f5] border border-emerald-200/60 flex items-center justify-center shrink-0">
                          <Image
                            src={iconPath}
                            alt={cat.name}
                            width={22}
                            height={22}
                            className="w-5 h-5 object-contain"
                            unoptimized
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="!text-[15px] font-bold !text-gray-900 group-hover:!text-[#0f6b47] leading-snug line-clamp-2 transition-colors">
                            {tCategory(cat.name)}
                          </h3>
                          <span className="text-[11px] text-gray-500 mt-0.5 block">
                            {subs.length} {t('megamenu.subcategories', 'subcategories')}
                          </span>
                        </div>
                      </Link>

                      <ul className="space-y-1 mb-4 border-t border-gray-100 pt-3">
                        {subs.slice(0, 5).map((sub: any, sIdx: number) => {
                          const subName = normalizeSubName(sub);
                          const subSlug = normalizeSubSlug(sub);
                          if (!subName) return null;
                          return (
                            <li key={(typeof sub === 'object' && sub?.id) || sIdx}>
                              <Link
                                href={`${categoryUrl}?sub=${subSlug}`}
                                className="block py-1 text-xs text-gray-600 hover:text-[#0f6b47] truncate transition-colors"
                              >
                                {tCategory(subName)}
                              </Link>
                            </li>
                          );
                        })}
                        {subs.length > 5 && (
                          <li className="pt-1">
                            <Link
                              href={categoryUrl}
                              className="text-[11.5px] font-semibold text-[#0f6b47] hover:underline"
                            >
                              +{subs.length - 5} more
                            </Link>
                          </li>
                        )}
                      </ul>
                    </div>

                    <Link
                      href={categoryUrl}
                      className="text-xs font-semibold text-[#0f6b47] hover:underline pt-3 border-t border-gray-100"
                    >
                      View all
                    </Link>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 bg-white rounded-2xl border border-gray-200/80 text-center max-w-md mx-auto px-6">
              <p className="text-sm font-semibold text-gray-900 mb-1">
                {categoryFilter ? `No categories matching "${categoryFilter}"` : 'No categories available'}
              </p>
              {categoryFilter && (
                <button
                  type="button"
                  onClick={() => setCategoryFilter('')}
                  className="mt-3 bg-[#0f6b47] hover:bg-[#0b5638] text-white font-semibold text-xs px-5 py-2 rounded-full transition-colors cursor-pointer"
                >
                  Reset filter
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 3. FEATURED INVENTORY (PRODUCTS & LOTS) */}
      {(loadingInventory || products.length > 0 || lots.length > 0) && (
        <section className="w-full bg-white border-t border-gray-200/80 py-10 lg:py-12">
          <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h2 className="!text-xl sm:!text-2xl font-bold !text-gray-900 tracking-tight">
                Featured Inventory
              </h2>

              <div className="flex items-center gap-4 flex-wrap">
                <div className="inline-flex items-center p-1 bg-gray-100 rounded-xl border border-gray-200/70">
                  <button
                    type="button"
                    onClick={() => setInventoryTab('products')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      inventoryTab === 'products'
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Products
                  </button>
                  <button
                    type="button"
                    onClick={() => setInventoryTab('lots')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      inventoryTab === 'lots'
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Wholesale Lots
                  </button>
                </div>

                <Link
                  href={inventoryTab === 'products' ? '/buy/product' : '/buy/lot'}
                  className="text-xs font-semibold text-[#0f6b47] hover:underline"
                >
                  View all
                </Link>
              </div>
            </div>

            {loadingInventory ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <ProductCard
                    key={idx}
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
            ) : inventoryTab === 'products' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {products.map((product, idx) => (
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
                {lots.map((lot, idx) => (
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
        </section>
      )}
    </div>
  );
}
