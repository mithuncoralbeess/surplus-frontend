"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Sparkles, PackageSearch, ArrowRight } from 'lucide-react';
import { motion } from '../../lib/motion';
import ProductCard from '../../components/ProductCard';
import { catalogService, ProductItem } from '../../services/catalogService';
import { useLanguage } from '../../context/LanguageContext';

const TABS = ['New Arrivals', 'Featured Deals'];

const getCachedTabProducts = (tab: string): ProductItem[] => {
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.removeItem(`surplus_curated_${tab}`);
      sessionStorage.removeItem(`surplus_curated_v2_${tab}`);
      sessionStorage.removeItem(`surplus_curated_v3_${tab}`);
      const saved = sessionStorage.getItem(`surplus_curated_v4_${tab}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
  }
  return [];
};

interface CuratedProductsProps {
  initialProducts?: ProductItem[];
  isRegional?: boolean;
}

const CuratedProducts: React.FC<CuratedProductsProps> = ({ initialProducts = [], isRegional = false }) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('New Arrivals');
  const [products, setProducts] = useState<ProductItem[]>(initialProducts);
  const [loading, setLoading] = useState<boolean>(initialProducts.length === 0);
  const cacheRef = useRef<Record<string, ProductItem[]>>(
    initialProducts.length > 0 ? { 'New Arrivals': initialProducts } : {}
  );

  useEffect(() => {
    let isMounted = true;
    const cacheKey = activeTab;

    // Check in-memory cache first for instant tab switching (0ms delay)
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
    const localCached = getCachedTabProducts(activeTab);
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

    catalogService.getProducts({ collection: collectionParam, limit: 12 })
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

          // Limit to maximum 8 items per tab
          const curatedList = singleProducts.slice(0, 8);
          if (curatedList.length > 0) {
            cacheRef.current[cacheKey] = curatedList;
            if (typeof window !== 'undefined') {
              setTimeout(() => {
                try {
                  sessionStorage.setItem(`surplus_curated_v4_${activeTab}`, JSON.stringify(curatedList));
                } catch {}
              }, 0);
            }
          } else if (typeof window !== 'undefined') {
            try {
              sessionStorage.removeItem(`surplus_curated_v4_${activeTab}`);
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
  }, [activeTab]);

  const content = (
    <>
      {/* Header Area */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6 sm:mb-8">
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
              onClick={() => setActiveTab(tab)}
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
            <h3 className="text-xl font-bold !text-black !text-black text-black mb-2">No {activeTab.toLowerCase()} products found</h3>
            <p className="text-gray-500 text-sm max-w-sm">No products currently match this curation filter. Please check back later or explore our full marketplace catalog.</p>
          </div>
        )}
      </div>

      {/* View All Action */}
      <div className="mt-10 sm:mt-12 flex justify-center">
        <Link
          href="/buy/product"
          className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-8 py-3.5 bg-[#0f7a61] hover:bg-[#0c6651] text-white rounded-xl font-bold text-sm transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer group"
        >
          <span>{t('curated.viewAll', 'View All Inventory')}</span>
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

