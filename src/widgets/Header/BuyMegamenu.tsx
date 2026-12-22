'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Search,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store';
import { fetchCategories } from '../../store/slices/categorySlice';
import { useLanguage } from '../../context/LanguageContext';
import { getCategoryIconPath } from '../../data/categoryIcons';

const BuyMegamenu = () => {
  const pathname = usePathname();
  const { t, tCategory } = useLanguage();
  const dispatch = useAppDispatch();
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [expandedCatId, setExpandedCatId] = useState<string | number | null>(null);
  const [prevPathname, setPrevPathname] = useState(pathname);
  const { categories, loading, fetched } = useAppSelector((state) => state.categories);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Always ensure all live API categories are loaded when the offcanvas opens
  useEffect(() => {
    if (isOpen && categories.length === 0 && !loading) {
      dispatch(fetchCategories());
    }
  }, [isOpen, categories.length, loading, dispatch]);

  // Close the offcanvas whenever the route changes
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setIsOpen(false);
  }

  // Lock body scroll and close on Escape while offcanvas is open
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const isBuyActive =
    pathname === '/buy' ||
    pathname.startsWith('/buy/') ||
    pathname === '/shop-by-category' ||
    pathname.startsWith('/category');

  // Strictly use categories & subcategories from API (no static/fallback list)
  const normalizedCategories = useMemo(() => {
    if (!categories || categories.length === 0) return [];
    return categories.map((cat) => {
      const rawSubs = cat.subcategories || cat.sub_categories || [];
      const subs = rawSubs
        .map((sub: any) => {
          const name = typeof sub === 'string' ? sub : String(sub?.name || sub?.title || '');
          const slug =
            typeof sub === 'object' && sub?.slug
              ? String(sub.slug)
              : name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
          return { id: (typeof sub === 'object' && sub?.id) || slug, name, slug };
        })
        .filter((s) => Boolean(s.name));

      return {
        id: cat.id,
        name: cat.name,
        slug: cat.slug || cat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        icon: getCategoryIconPath(cat.slug || cat.name),
        subs,
      };
    });
  }, [categories]);

  const filteredCategories = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return normalizedCategories;
    return normalizedCategories
      .filter(
        (cat) =>
          cat.name.toLowerCase().includes(q) ||
          cat.subs.some((s) => s.name.toLowerCase().includes(q))
      )
      .map((cat) => {
        const matchedSubs = cat.subs.filter((s) => s.name.toLowerCase().includes(q));
        return {
          ...cat,
          subs: matchedSubs.length > 0 ? matchedSubs : cat.subs,
        };
      });
  }, [normalizedCategories, searchFilter]);

  const offcanvasDrawer =
    mounted && isOpen
      ? createPortal(
          <div
            data-lenis-prevent
            className="fixed inset-0 z-[100] flex"
            role="dialog"
            aria-modal="true"
            aria-label="All Categories Navigation"
          >
            {/* Dark Backdrop */}
            <div
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px] animate-in fade-in duration-200"
            />

            {/* Left Offcanvas Panel */}
            <aside
              data-lenis-prevent
              onWheel={(e) => e.stopPropagation()}
              className="relative z-10 w-[88vw] max-w-[390px] h-dvh max-h-screen bg-white shadow-2xl flex flex-col animate-in slide-in-from-left duration-200 border-r border-gray-200/80"
            >
              {/* Offcanvas Top Header */}
              <div className="bg-[#0d261a] text-white px-5 py-4 flex items-center justify-between shrink-0">
                <div>
                  <div className="flex items-center gap-2">
                    <Menu className="w-4 h-4 text-emerald-300" />
                    <h2 className="!text-base font-extrabold !text-white tracking-tight">
                      {t('megamenu.allCategories', 'All Categories')}
                    </h2>
                  </div>
                  {normalizedCategories.length > 0 && (
                    <p className="text-[11px] text-emerald-200/80 mt-0.5">
                      {normalizedCategories.length} categories available
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Close categories menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Filter Input */}
              <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 shrink-0">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder="Filter categories or subcategories..."
                    className="w-full pl-8 pr-8 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#0f6b47] focus:ring-2 focus:ring-[#0f6b47]/15 transition-all"
                  />
                  {searchFilter && (
                    <button
                      type="button"
                      onClick={() => setSearchFilter('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                      aria-label="Clear filter"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Scrollable All Categories List */}
              <div
                data-lenis-prevent
                className="flex-1 min-h-0 overflow-y-auto divide-y divide-gray-100 px-3 py-1.5"
              >
                {filteredCategories.length > 0 ? (
                  filteredCategories.map((cat) => {
                    const isExpanded =
                      Boolean(searchFilter.trim()) || expandedCatId === cat.id;
                    return (
                      <div key={cat.id} className="py-1">
                        <div className="flex items-center justify-between gap-1 rounded-xl hover:bg-[#f3f9f6] transition-colors">
                          <Link
                            href={`/buy/${cat.slug}`}
                            onClick={() => setIsOpen(false)}
                            className="flex items-center gap-3 flex-1 min-w-0 py-2.5 pl-2.5 pr-1 group"
                          >
                            <div className="w-9 h-9 rounded-xl bg-white border border-emerald-200/80 group-hover:bg-[#0f6b47] group-hover:border-[#0f6b47] flex items-center justify-center shrink-0 shadow-2xs transition-colors">
                              <Image
                                src={cat.icon}
                                alt={cat.name}
                                width={20}
                                height={20}
                                className="w-5 h-5 object-contain transition-all group-hover:brightness-0 group-hover:invert"
                                unoptimized
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-[13px] font-bold text-gray-900 group-hover:text-[#0f6b47] truncate transition-colors">
                                {tCategory(cat.name)}
                              </div>
                              {cat.subs.length > 0 && (
                                <div className="text-[11px] text-gray-500">
                                  {cat.subs.length} {t('megamenu.subcategories', 'subcategories')}
                                </div>
                              )}
                            </div>
                          </Link>

                          {cat.subs.length > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedCatId((prev) => (prev === cat.id ? null : cat.id))
                              }
                              className="p-2 mr-1 rounded-lg text-gray-400 hover:text-[#0f6b47] hover:bg-emerald-100/60 transition-colors cursor-pointer shrink-0"
                              aria-label={`Toggle ${cat.name} subcategories`}
                              aria-expanded={isExpanded}
                            >
                              <ChevronDown
                                className={`w-4 h-4 transition-transform duration-200 ${
                                  isExpanded ? 'rotate-180 text-[#0f6b47]' : ''
                                }`}
                              />
                            </button>
                          ) : (
                            <Link
                              href={`/buy/${cat.slug}`}
                              onClick={() => setIsOpen(false)}
                              className="p-2 mr-1 text-gray-400 hover:text-[#0f6b47]"
                              aria-label={`View ${cat.name}`}
                            >
                              <ChevronRight className="w-4 h-4" />
                            </Link>
                          )}
                        </div>

                        {/* Expandable Subcategories */}
                        {isExpanded && cat.subs.length > 0 && (
                          <div className="ml-12 mr-2 mb-2 mt-0.5 pl-3 border-l-2 border-emerald-100 space-y-0.5">
                            {cat.subs.map((sub) => (
                              <Link
                                key={sub.id}
                                href={`/buy/${cat.slug}?sub=${sub.slug}`}
                                onClick={() => setIsOpen(false)}
                                className="flex items-center justify-between py-1.5 px-2.5 rounded-lg text-xs font-medium text-gray-600 hover:text-[#0f6b47] hover:bg-[#e6f5ee]/60 transition-colors"
                              >
                                <span className="truncate">{tCategory(sub.name)}</span>
                                <ChevronRight className="w-3 h-3 text-gray-300 shrink-0 ml-2" />
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : loading || !fetched ? (
                  <div className="space-y-2.5 py-2 px-1">
                    {Array.from({ length: 8 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-2.5 rounded-xl bg-gray-50 animate-pulse"
                      >
                        <div className="w-9 h-9 rounded-xl bg-gray-200 shrink-0" />
                        <div className="flex-1 space-y-1.5">
                          <div className="h-3.5 w-3/4 bg-gray-200 rounded" />
                          <div className="h-2.5 w-1/3 bg-gray-100 rounded" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center text-xs text-gray-500 px-4 space-y-3">
                    <p>
                      {searchFilter
                        ? `No categories match "${searchFilter}".`
                        : 'No categories loaded yet.'}
                    </p>
                    {!searchFilter && (
                      <button
                        type="button"
                        onClick={() => dispatch(fetchCategories())}
                        className="px-4 py-1.5 rounded-full bg-[#0f6b47] text-white font-semibold text-xs hover:bg-[#0b5638] transition-colors cursor-pointer"
                      >
                        Reload Categories
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Sticky Drawer Footer */}
              <div className="p-4 border-t border-gray-200/80 bg-gray-50/70 shrink-0">
                <Link
                  href="/categories"
                  onClick={() => setIsOpen(false)}
                  className="w-full py-2.5 px-4 rounded-full bg-[#0f6b47] hover:bg-[#0b5638] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-xs"
                >
                  <span>{t('megamenu.allCategories', 'View All Categories Directory')}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </Link>
              </div>
            </aside>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="h-full flex items-center">
      {/* Trigger Button: ≡ All categories ▾ (Opens Left Offcanvas on Click) */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`flex items-center gap-1.5 font-semibold text-[13.5px] xl:text-[14px] transition-colors py-1.5 px-2 rounded-lg whitespace-nowrap cursor-pointer ${
          isBuyActive || isOpen
            ? 'text-[#0a5c48]'
            : 'text-[#0f6b47] hover:text-[#0a5c48]'
        }`}
      >
        <Menu className="w-4 h-4 stroke-[2.2] shrink-0" />
        <span>{t('megamenu.allCategories', 'All categories')}</span>
        <span
          aria-hidden="true"
          className={`text-[9px] leading-none transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        >
          ▾
        </span>
      </button>

      {offcanvasDrawer}
    </div>
  );
};

export default BuyMegamenu;
