"use client";

import React from 'react';
import Link from 'next/link';

interface StoryItem {
  id: string;
  category: string;
  companyName: string;
  location?: string;
  recoveryRate: string;
  duration: string;
  loadVolume: string;
  stockValue: string;
  story: string;
}

const SELLER_STORIES: StoryItem[] = [
  {
    id: 'jcb-power-tools',
    category: 'INDUSTRIAL TOOLS',
    companyName: 'JCB power tools',
    location: 'Qatar',
    recoveryRate: '11.0%',
    duration: '6 weeks',
    loadVolume: '1 full trailer',
    stockValue: '$500,000',
    story:
      'JCB had high-volume surplus tools in Qatar. We matched them with vetted buyers and cleared the entire load in minimal time.',
  },
  {
    id: 'reema-home-decor',
    category: 'HOME DECOR',
    companyName: 'Reema',
    location: 'UAE',
    recoveryRate: '10.6%',
    duration: '2 weeks',
    loadVolume: '4 pallets',
    stockValue: '$50,000',
    story:
      'Sold four pallets of surplus home decor stock in just two weeks, turning idle inventory into a timely sale.',
  },
  {
    id: 'virgin-mega-store',
    category: 'MEGA STORE',
    companyName: 'Virgin',
    recoveryRate: '12.5%',
    duration: '2 months',
    loadVolume: '120 pallets',
    stockValue: '$2,000,000',
    story:
      'Virgin had 120 pallets of surplus retail stock, which we liquidated efficiently over two months to recover maximum value.',
  },
];

export default function SellerStories() {
  return (
    <section className="w-full bg-[#fbfaf6] py-14 sm:py-16 md:py-20 border-b border-gray-200/60 overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">

        {/* Header Row */}
        <div className="mb-8 sm:mb-10">
          <span className="block text-xs font-bold text-[#0f7a61] uppercase tracking-wider mb-2">
            SELLER STORIES
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black !text-black text-black tracking-tight leading-tight mb-2.5">
            How sellers turned excess stock into cash
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
            Through a{' '}
            <Link href="/partnership" className="text-[#0f7a61] font-semibold hover:underline">
              partnership with Surplus Market
            </Link>
            , businesses across industries can sell surplus inventory quickly and transparently. Explore how leading brands cleared bulk stock, reached verified buyers, recovered capital and supported{' '}
            <Link href="/sustainability" className="text-[#0f7a61] font-semibold hover:underline">
              sustainability at Surplus Market
            </Link>
            .
          </p>
        </div>

        {/* 3-Column Seller Stories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {SELLER_STORIES.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-7 border border-gray-200/90 shadow-xs flex flex-col justify-between hover:shadow-md hover:border-gray-300 transition-all duration-200"
            >
              <div>
                {/* Category Badge */}
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="inline-block px-2.5 py-1 rounded-full bg-[#e8f5e9] text-[#0f7a61] text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">
                    {item.category}
                  </span>
                </div>

                {/* Company Name & Location */}
                <h3 className="text-lg sm:text-xl font-bold !text-black text-black mb-0.5 tracking-tight">
                  {item.companyName}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mb-6 min-h-[20px]">
                  {item.location || '\u00A0'}
                </p>

                {/* Metrics: Recovery & Timeline/Load */}
                <div className="grid grid-cols-2 gap-3 items-start">
                  <div>
                    <div className="text-2xl sm:text-[26px] font-black text-[#0f7a61] tracking-tight leading-none mb-1.5">
                      {item.recoveryRate}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-500 font-medium">
                      Recovery
                    </div>
                  </div>

                  <div>
                    <div className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-tight mb-1">
                      {item.duration}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-500 font-medium">
                      {item.loadVolume}
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-100 my-5" />

                {/* Short Description */}
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-5">
                  {item.story}
                </p>
              </div>

              {/* Stock Value Footer Line */}
              <div className="pt-3 border-t border-gray-100/80 flex items-center justify-between text-xs sm:text-sm">
                <span className="text-slate-500 font-medium">Stock Value</span>
                <span className="font-extrabold text-slate-900">{item.stockValue}</span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
