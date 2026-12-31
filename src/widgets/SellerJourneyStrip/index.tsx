"use client";

import React from 'react';

const JOURNEY_STEPS = [
  {
    num: '1',
    title: 'List',
    description:
      'Open a form, add your items or drop a spreadsheet. AI drafts the title, category, condition and specs for you to review.',
  },
  {
    num: '2',
    title: 'We verify & find buyers',
    description:
      'Our team verifies your listing, then negotiates with buyers from our global network. You never deal with them.',
  },
  {
    num: '3',
    title: 'Get paid',
    description:
      'We collect payment and coordinate delivery. Track offers and payouts in your seller dashboard.',
  },
];

export default function SellerJourneyStrip() {
  const handleScrollToListing = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById('listing-options');
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="w-full bg-[#f8fafc] border-y border-gray-200/70 py-10 sm:py-12">
      <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr_auto] xl:grid-cols-[260px_1fr_auto] gap-8 lg:gap-10 items-start lg:items-center">
          {/* Left Column: Intro */}
          <div>
            <span className="block text-[11px] font-bold tracking-[0.1em] uppercase text-[#0f6b47] mb-2">
              THE SELLER JOURNEY
            </span>
            <h2 className="!text-xl sm:!text-[23px] font-extrabold !text-[#0f172a] text-slate-900 tracking-tight leading-[1.2] mb-2.5">
              List. We handle the rest. Get paid.
            </h2>
            <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">
              No long forms upfront. AI drafts your listing, and our team verifies every one before it goes live.
            </p>
          </div>

          {/* Center Column: 3 Numbered Steps */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 lg:gap-7">
            {JOURNEY_STEPS.map((step) => (
              <div key={step.num} className="min-w-0">
                <div className="flex items-center gap-2.5 mb-2">
                  <span className="w-6 h-6 rounded-full bg-[#0f6b47] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {step.num}
                  </span>
                  <h3 className="!text-sm sm:!text-[15px] font-bold !text-[#0f172a] text-slate-900 leading-snug">
                    {step.title}
                  </h3>
                </div>
                <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          {/* Right Column: Primary CTA */}
          <div className="w-full sm:w-auto shrink-0">
            <a
              href="#listing-options"
              onClick={handleScrollToListing}
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-lg bg-[#0f6b47] hover:bg-[#0a5c48] text-white font-bold text-xs sm:text-sm transition-colors shadow-xs whitespace-nowrap cursor-pointer"
            >
              Start your first listing
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
