"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { PackageSearch, ArrowRight, SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '../../components/ProductCard';
import { catalogService, ProductItem, ProductCategoryOption } from '../../services/catalogService';
import { useLanguage } from '../../context/LanguageContext';

const TABS = ['New Arrivals', 'Featured Deals'];

const getCachedCuratedProducts = (tab: string, category: string): ProductItem[] => {
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.removeItem(`surplus_curated_${tab}`);
      sessionStorage.removeItem(`surplus_curated_v2_${tab}`);
      sessionStorage.removeItem(`surplus_curated_v3_${tab}`);
      const key = category === 'All'
        ? `surplus_curated_v4_${tab}`
        : `surplus_curated_v5_${tab}_${category}`;
      const saved = sessionStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
  }
  return [];
};

const deriveCategoriesFromProducts = (list: ProductItem[]): ProductCategoryOption[] => {
  const counts = new Map<string, number>();
  for (const item of list) {
    const name = (item.category || '').trim();
    if (name && name.toLowerCase() !== 'uncategorized') {
      counts.set(name, (counts.get(name) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, slug: name, count }));
};

interface CuratedProductsProps {
  initialProducts?: ProductItem[];
  initialCategories?: ProductCategoryOption[];
  isRegional?: boolean;
}

const CuratedProducts: React.FC<CuratedProductsProps> = ({
  initialProducts = [],
  initialCategories = [],
  isRegional = false,
}) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('New Arrivals');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [categories, setCategories] = useState<ProductCategoryOption[]>(
    initialCategories.length > 0 ? initialCategories : deriveCategoriesFromProducts(initialProducts)
  );
  const [products, setProducts] = useState<ProductItem[]>(initialProducts);
  const [loading, setLoading] = useState<boolean>(initialProducts.length === 0);
  const cacheRef = useRef<Record<string, ProductItem[]>>(
    initialProducts.length > 0 ? { 'New Arrivals::All': initialProducts } : {}
  );
  const categoriesCacheRef = useRef<Record<string, ProductCategoryOption[]>>(
    initialCategories.length > 0 ? { 'New Arrivals': initialCategories } : {}
  );

  // Load available categories for the active tab (uses cached metadata when available)
  useEffect(() => {
    let isMounted = true;
    const collectionParam = activeTab === 'New Arrivals' ? 'new_arrivals' : 'featured';

    if (categoriesCacheRef.current[activeTab] && categoriesCacheRef.current[activeTab].length > 0) {
      setCategories(categoriesCacheRef.current[activeTab]);
      return;
    }

    catalogService
      .getProductCategories(collectionParam)
      .then((list) => {
        if (!isMounted || !Array.isArray(list) || list.length === 0) return;
        categoriesCacheRef.current[activeTab] = list;
        setCategories(list);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [activeTab]);

  // Fetch products whenever activeTab or selectedCategory changes
  useEffect(() => {
    let isMounted = true;
    const cacheKey = `${activeTab}::${selectedCategory}`;

    // Check in-memory cache first for instant switching (0ms delay)
    if (cacheRef.current[cacheKey] && cacheRef.current[cacheKey].length > 0) {
      const cached = cacheRef.current[cacheKey];
      if (products !== cached) {
        React.startTransition(() => {
          setProducts(cached);
          setLoading(false);
        });
      } else if (loading) {
        setLoading(false);
      }
      return;
    }

    // Check sessionStorage cache on client mount
    const localCached = getCachedCuratedProducts(activeTab, selectedCategory);
    if (localCached.length > 0) {
      cacheRef.current[cacheKey] = localCached;
      React.startTransition(() => {
        setProducts(localCached);
        setLoading(false);
      });
      return;
    }

    setLoading(true);

    const collectionParam =
      activeTab === 'New Arrivals' ? 'new_arrivals' : 'featured';
    const categoryParam = selectedCategory !== 'All' ? selectedCategory : undefined;

    catalogService.getProducts({ collection: collectionParam, category: categoryParam, limit: 12 })
      .then((data) => {
        if (isMounted) {
          // Filter out lot items (display single products only)
          let singleProducts = data.filter((item) => item.type !== 'lot');

          if (activeTab === 'New Arrivals') {
            // Sort New Arrivals strictly by approved date descending (fallback to createdAt)
            singleProducts = [...singleProducts].sort((a, b) => {
              const tA = a.dateApproved ? new Date(a.dateApproved).getTime() : (a.createdAt ? new Date(a.createdAt).getTime() : 0);
              const tB = b.dateApproved ? new Date(b.dateApproved).getTime() : (b.createdAt ? new Date(b.createdAt).getTime() : 0);
              return (isNaN(tB) ? 0 : tB) - (isNaN(tA) ? 0 : tA);
            });
          } else if (activeTab === 'Featured Deals') {
            const feat = singleProducts.filter(item => item.isFeatured);
            if (feat.length > 0) singleProducts = feat;
          }

          // If categories weren't populated yet, derive them from the fetched results
          if (selectedCategory === 'All' && (!categoriesCacheRef.current[activeTab] || categoriesCacheRef.current[activeTab].length === 0)) {
            catalogService.getProductCategories(collectionParam).then((apiCats) => {
              if (!isMounted) return;
              const resolved = apiCats.length > 0 ? apiCats : deriveCategoriesFromProducts(singleProducts);
              if (resolved.length > 0) {
                categoriesCacheRef.current[activeTab] = resolved;
                setCategories(resolved);
              }
            }).catch(() => {});
          }

          // Limit to maximum 8 items per view
          const curatedList = singleProducts.slice(0, 8);
          const storageKey = selectedCategory === 'All'
            ? `surplus_curated_v4_${activeTab}`
            : `surplus_curated_v5_${activeTab}_${selectedCategory}`;
          if (curatedList.length > 0) {
            cacheRef.current[cacheKey] = curatedList;
            if (typeof window !== 'undefined') {
              setTimeout(() => {
                try {
                  sessionStorage.setItem(storageKey, JSON.stringify(curatedList));
                } catch {}
              }, 0);
            }
          } else if (typeof window !== 'undefined') {
            try {
              sessionStorage.removeItem(storageKey);
            } catch {}
          }
          React.startTransition(() => {
            setProducts(curatedList);
            setLoading(false);
          });
        }
      })
      .catch((err) => {
        console.warn('[CuratedProducts] API fetch error:', err);
        if (isMounted) {
          setProducts([]);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [activeTab, selectedCategory]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSelectedCategory('All');
  };

  const activeCategoryObj = categories.find(
    (c) => c.slug === selectedCategory || c.name === selectedCategory
  );
  const viewAllHref =
    selectedCategory !== 'All'
      ? `/buy/product?category=${encodeURIComponent(activeCategoryObj?.name || selectedCategory)}`
      : '/buy/product';

  const content = (
    <>
      {/* Header Area */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5 sm:mb-6">
        <div>
          <span className="inline-block bg-[#e8f5f1] text-[#0f7a61] text-xs font-bold px-3 py-1 rounded-full mb-2">
            {t('curated.badge', 'Verified Surplus')}
          </span>
          <h2 className="text-4xl md:text-5xl font-bold !text-black text-black tracking-tight">
            {t('curated.title', 'Top Liquidated Inventory Products')}
          </h2>
        </div>

        {/* Tabs */}
        <div className="flex items-center bg-[#f1f5f9] border border-slate-200/60 rounded-xl p-1 self-start lg:self-auto shrink-0 max-w-full overflow-x-auto no-scrollbar">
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
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter Bar (Pills + Dropdown) */}
      {categories.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 sm:mb-8 pb-4 border-b border-slate-200/70">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 shrink-0 mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#0f7a61]" />
              <span>{t('curated.filterLabel', 'Category')}:</span>
            </span>

            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                selectedCategory === 'All'
                  ? 'bg-[#0f7a61] text-white border-[#0f7a61] shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-[#0f7a61]/40 hover:text-[#0f7a61]'
              }`}
            >
              {t('curated.allCategories', 'All')}
            </button>

            {categories.slice(0, 8).map((cat) => {
              const value = cat.slug || cat.name;
              const isSelected = selectedCategory === value || selectedCategory === cat.name;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setSelectedCategory(value)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 border inline-flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-[#0f7a61] text-white border-[#0f7a61] shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-[#0f7a61]/40 hover:text-[#0f7a61]'
                  }`}
                >
                  <span>{cat.name}</span>
                  {typeof cat.count === 'number' && cat.count > 0 && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full leading-none ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {cat.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Dropdown selector (shows all categories cleanly) + Clear Filter */}
          <div className="flex items-center gap-2 shrink-0">
            <select
              aria-label="Filter products by category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#0f7a61]/25 focus:border-[#0f7a61] cursor-pointer max-w-[220px]"
            >
              <option value="All">{t('curated.allCategoriesDropdown', 'All Categories')}</option>
              {categories.map((cat) => {
                const value = cat.slug || cat.name;
                return (
                  <option key={value} value={value}>
                    {cat.name}{typeof cat.count === 'number' && cat.count > 0 ? ` (${cat.count})` : ''}
                  </option>
                );
              })}
            </select>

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
        </div>
      )}

      {/* Product Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {loading ? (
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
        ) : products.length > 0 ? (
          products.slice(0, 8).map((product, idx) => (
            <ProductCard
              key={product.id}
              {...product}
              priority={idx < 4}
              isLoading={false}
            />
          ))
        ) : (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-center bg-white rounded-2xl border border-gray-100 shadow-sm">
            <PackageSearch className="w-16 h-16 text-gray-300 mb-4" />
            <h3 className="text-xl font-bold !text-black text-black mb-2">
              No {activeTab.toLowerCase()} products found{activeCategoryObj ? ` in ${activeCategoryObj.name}` : ''}
            </h3>
            <p className="text-gray-500 text-sm max-w-sm mb-4">
              No products currently match this filter. Try another category or explore our full marketplace catalog.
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
            {activeCategoryObj
              ? `View All ${activeCategoryObj.name}`
              : t('curated.viewAll', 'View All Inventory')}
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

export default CuratedProducts;

