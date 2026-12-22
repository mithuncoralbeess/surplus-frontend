"use client";

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Search, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store';
import { Category, fetchCategories, setCategories } from '../../store/slices/categorySlice';
import { useLanguage } from '../../context/LanguageContext';
import { getCategoryIconPath } from '../../data/categoryIcons';

interface CategoryExplorerProps {
  initialCategories?: Category[];
}

export default function CategoryExplorer({
  initialCategories = [],
}: CategoryExplorerProps) {
  const { t, tCategory } = useLanguage();
  const dispatch = useAppDispatch();
  const [categoryFilter, setCategoryFilter] = useState('');

  // Strictly use categories & subcategories from backend API (no static/fallback lists)
  const { categories: reduxCategories, loading } = useAppSelector((state) => state.categories);

  useEffect(() => {
    if (initialCategories.length > 0) {
      dispatch(setCategories(initialCategories));
    } else if (reduxCategories.length === 0) {
      dispatch(fetchCategories());
    }
  }, [dispatch, initialCategories, reduxCategories.length]);

  const categories = reduxCategories.length > 0 ? reduxCategories : initialCategories;

  const normalizeSubName = (sub: any): string =>
    typeof sub === 'string' ? sub : String(sub?.name || sub?.title || '');

  const normalizeSubSlug = (sub: any): string => {
    if (typeof sub === 'object' && sub?.slug) return String(sub.slug);
    return normalizeSubName(sub).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  };

  const totalCategories = categories.length;
  const totalSubcategories = useMemo(() => {
    return categories.reduce((acc, cat) => {
      const subs = cat.subcategories || cat.sub_categories || [];
      return acc + subs.length;
    }, 0);
  }, [categories]);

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
      {/* Page Header & Search */}
      <section className="w-full bg-white border-b border-gray-200/80 py-8 sm:py-10">
        <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-gray-500 mb-3">
            <Link href="/" className="hover:text-[#0f6b47] transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link href="/buy" className="hover:text-[#0f6b47] transition-colors">
              Buy
            </Link>
            <span>/</span>
            <span className="text-gray-900 font-semibold">Categories</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="!text-3xl sm:!text-4xl font-extrabold !text-black text-black tracking-tight mb-1.5">
                All Categories &amp; Subcategories
              </h1>
              <p className="text-sm text-gray-500">
                {totalCategories > 0
                  ? `${totalCategories} categories and ${totalSubcategories} subcategories available`
                  : 'Explore every surplus category and subcategory'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  placeholder="Filter categories or subcategories..."
                  className="w-full pl-9 pr-8 py-2.5 bg-gray-50 text-xs sm:text-sm text-gray-900 placeholder-gray-400 rounded-xl border border-gray-200 focus:bg-white focus:outline-none focus:border-[#0f6b47] transition-colors"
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

              <Link
                href="/buy"
                className="inline-flex items-center justify-center h-[42px] px-5 rounded-xl bg-[#0f6b47] hover:bg-[#0b5638] text-white font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap"
              >
                View All Stock
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* All Categories & Complete Subcategory Lists */}
      <section className="w-full py-9 lg:py-12">
        <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
          {loading && categories.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl p-6 border border-gray-200/80 animate-pulse space-y-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-gray-200 rounded-xl shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-3/4" />
                      <div className="h-3 bg-gray-100 rounded w-1/3" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-3 border-t border-gray-100">
                    {Array.from({ length: 6 }).map((__, sIdx) => (
                      <div key={sIdx} className="h-3.5 bg-gray-100 rounded w-5/6" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : filteredCategories.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCategories.map((cat) => {
                const iconPath = getCategoryIconPath(cat.slug || cat.name);
                const subs = cat.displaySubs || [];
                const catSlug = cat.slug || cat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                const categoryUrl = `/buy/${catSlug}`;

                return (
                  <div
                    key={cat.id}
                    className="bg-white rounded-2xl p-6 border border-gray-200/90 hover:border-[#0f6b47]/50 hover:shadow-sm transition-all flex flex-col justify-between group"
                  >
                    <div>
                      <Link href={categoryUrl} className="flex items-start gap-3.5 mb-4">
                        <div className="w-11 h-11 rounded-xl bg-[#f3f8f5] border border-emerald-200/60 flex items-center justify-center shrink-0">
                          <Image
                            src={iconPath}
                            alt={cat.name}
                            width={24}
                            height={24}
                            className="w-6 h-6 object-contain"
                            unoptimized
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h2 className="!text-base font-bold !text-gray-900 group-hover:!text-[#0f6b47] leading-snug transition-colors">
                            {tCategory(cat.name)}
                          </h2>
                          <span className="text-xs text-gray-500 mt-0.5 block">
                            {subs.length} {t('megamenu.subcategories', 'subcategories')}
                          </span>
                        </div>
                      </Link>

                      {subs.length > 0 ? (
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 border-t border-gray-100 pt-4 mb-4">
                          {subs.map((sub: any, sIdx: number) => {
                            const subName = normalizeSubName(sub);
                            const subSlug = normalizeSubSlug(sub);
                            if (!subName) return null;
                            return (
                              <li key={(typeof sub === 'object' && sub?.id) || sIdx} className="min-w-0">
                                <Link
                                  href={`${categoryUrl}?sub=${subSlug}`}
                                  className="block py-0.5 text-xs text-gray-600 hover:text-[#0f6b47] hover:underline truncate transition-colors"
                                  title={subName}
                                >
                                  {tCategory(subName)}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="text-xs text-gray-400 border-t border-gray-100 pt-4 mb-4">
                          View all listings in this category
                        </p>
                      )}
                    </div>

                    <Link
                      href={categoryUrl}
                      className="text-xs font-semibold text-[#0f6b47] hover:underline pt-3 border-t border-gray-100 inline-block"
                    >
                      Explore {tCategory(cat.name)}
                    </Link>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-14 bg-white rounded-2xl border border-gray-200/80 text-center max-w-md mx-auto px-6">
              <p className="text-sm font-semibold text-gray-900 mb-1">
                {categoryFilter
                  ? `No categories or subcategories matching "${categoryFilter}"`
                  : 'No categories available'}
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
    </div>
  );
}
