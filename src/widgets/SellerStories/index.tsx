"use client";

import React from 'react';

interface ClearedStockCard {
  meta: string;
  title: string;
  stats: { value: string; label: string }[];
}

const CLEARED_STOCK_RESULTS: ClearedStockCard[] = [
  {
    meta: 'INDUSTRIAL TOOLS · QATAR',
    title: 'Global power-tools brand',
    stats: [
      { value: '$500K', label: 'stock value' },
      { value: '6 wks', label: 'to clear' },
      { value: '1', label: 'full trailer' },
    ],
  },
  {
    meta: 'HOME DECOR · UAE',
    title: 'Home decor retailer',
    stats: [
      { value: '$50K', label: 'stock value' },
      { value: '2 wks', label: 'to clear' },
      { value: '4', label: 'pallets' },
    ],
  },
  {
    meta: 'RETAIL · UAE',
    title: 'Regional mega store',
    stats: [
      { value: '$2M', label: 'stock value' },
      { value: '2 mo', label: 'to clear' },
      { value: '120', label: 'pallets' },
    ],
  },
];

export default function SellerStories() {
  return (
    <section className="w-full bg-white py-12 sm:py-16 lg:py-20 border-y border-gray-100">
      <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
        {/* Header */}
        <div className="mb-7 sm:mb-9">
          <span className="block text-[11px] font-bold tracking-[0.12em] uppercase text-[#0f6b47] mb-1.5">
            RESULTS
          </span>
          <h2 className="!text-3xl sm:!text-4xl font-extrabold !text-[#0f172a] text-slate-900 tracking-tight leading-tight mb-2">
            Stock we&apos;ve cleared
          </h2>
          <p className="text-sm sm:text-[15px] text-slate-500 leading-relaxed">
            Seller names kept private, as we promise every seller.
          </p>
        </div>

        {/* 3-Column Results Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {CLEARED_STOCK_RESULTS.map((item) => (
            <div
              key={item.title}
              className="bg-white border border-gray-200/90 rounded-2xl p-6 sm:p-7 hover:border-[#0f6b47]/35 hover:shadow-xs transition-all"
            >
              <span className="block text-[10.5px] font-semibold tracking-[0.08em] uppercase text-slate-400 mb-1">
                {item.meta}
              </span>
              <h3 className="!text-base sm:!text-[17px] font-bold !text-[#0f172a] text-slate-900 leading-snug">
                {item.title}
              </h3>

              <div className="mt-5 pt-4 border-t border-gray-100 grid grid-cols-3 gap-3">
                {item.stats.map((stat) => (
                  <div key={stat.label} className="min-w-0">
                    <div className="text-lg sm:text-xl font-extrabold text-[#0f6b47] tabular-nums leading-tight">
                      {stat.value}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
