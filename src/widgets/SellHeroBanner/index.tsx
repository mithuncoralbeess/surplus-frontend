"use client";

import React from 'react';
import Link from 'next/link';
import AdaptiveImage from '../../components/AdaptiveImage';

export default function SellHeroBanner() {
  const handleScrollToListing = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById('listing-options');
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="relative w-full bg-[#fbfaf6] text-slate-900 py-14 sm:py-20 lg:py-24 lg:min-h-[540px] flex items-center border-b border-gray-200/70 overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Breadcrumb, H1, Description, CTAs, Key Metrics */}
          <div className="lg:col-span-7">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mb-4"
            >
              <Link href="/" className="hover:text-slate-900 transition-colors">
                Home
              </Link>
              <span className="text-slate-400">/</span>
              <span className="text-slate-800 font-semibold">Sell</span>
            </nav>

            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[2.9rem] xl:text-[3.4rem] font-extrabold !text-black text-black tracking-tight leading-[1.12] mb-4 sm:mb-5">
              Sell Your Surplus Stock &amp;{' '}
              <span className="text-[#0f6b47]">Excess Inventory</span>{' '}
              with Ease
            </h1>

            <p className="text-slate-600 text-sm sm:text-base md:text-[17px] leading-relaxed mb-7 max-w-xl">
              Convert unsold inventory into immediate working capital.{' '}
              <Link href="/" className="text-[#0f6b47] font-semibold hover:underline">
                Surplus Market
              </Link>{' '}
              connects you directly with vetted B2B buyers so you can clear slow-moving stock and regain financial control.
            </p>

            {/* Pill Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-8">
              <a
                href="#listing-options"
                onClick={handleScrollToListing}
                className="px-7 py-3.5 bg-[#0f6b47] hover:bg-[#0b5638] text-white font-bold text-sm sm:text-[15px] rounded-full transition-colors shadow-sm text-center inline-flex items-center justify-center cursor-pointer"
              >
                Sell Inventory
              </a>
              <Link
                href="/inventory-calculator"
                className="px-6 py-3.5 bg-white hover:bg-gray-50 text-slate-900 border border-slate-300 hover:border-slate-500 font-semibold text-sm sm:text-[15px] rounded-full transition-colors text-center inline-flex items-center justify-center cursor-pointer"
              >
                Get Your Inventory Valuation
              </Link>
            </div>

            {/* Clean Typographic Seller Highlights */}
            <div className="grid grid-cols-3 gap-4 sm:gap-8 pt-6 border-t border-gray-200/90 max-w-lg">
              <div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#0a5c48] tracking-tight">24 hrs</div>
                <div className="text-[11px] sm:text-xs text-slate-500 mt-0.5">Go-live review</div>
              </div>
              <div className="border-l border-gray-200/90 pl-4 sm:pl-6">
                <div className="text-xl sm:text-2xl font-extrabold text-[#0a5c48] tracking-tight">100%</div>
                <div className="text-[11px] sm:text-xs text-slate-500 mt-0.5">Brand privacy</div>
              </div>
              <div className="border-l border-gray-200/90 pl-4 sm:pl-6">
                <div className="text-xl sm:text-2xl font-extrabold text-[#0a5c48] tracking-tight">Free</div>
                <div className="text-[11px] sm:text-xs text-slate-500 mt-0.5">Upfront listing</div>
              </div>
            </div>
          </div>

          {/* Right Column: Framed Warehouse Visual */}
          <div className="lg:col-span-5 w-full">
            <div className="relative w-full aspect-[4/3] sm:aspect-[1.15/1] rounded-2xl overflow-hidden bg-[#e2e8e3] border border-gray-200/90 shadow-lg">
              <AdaptiveImage
                src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=80"
                alt="Warehouse with palletised surplus inventory"
                variant="banner"
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                priority
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md border border-gray-200/80 rounded-xl px-4 py-3 flex items-center justify-between gap-3 shadow-sm">
                <div>
                  <div className="text-xs font-bold text-gray-900">Private B2B Liquidation</div>
                  <div className="text-[11px] text-gray-500">
                    Escrow-protected payouts &bull; Coordinated freight
                  </div>
                </div>
                <span className="text-[11px] font-bold text-[#0f6b47] bg-[#e6f5ee] border border-emerald-200 px-2.5 py-1 rounded-full shrink-0">
                  Verified Buyers
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
