"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';

interface StepItem {
  num: string;
  title: string;
  desc: string;
  pill: string;
}

const BUY_STEPS: StepItem[] = [
  {
    num: '1',
    title: 'Find a lot',
    desc: 'Browse verified full lots and bulk stock across the GCC and India, in your currency.',
    pill: 'Free to browse',
  },
  {
    num: '2',
    title: 'Request a quote',
    desc: 'Add lots to your quote list. We confirm price, condition and delivery.',
    pill: 'Reply within 24 hours',
  },
  {
    num: '3',
    title: 'Close the deal',
    desc: 'Make an offer or ask for samples. We coordinate payment and logistics.',
    pill: 'One account manager',
  },
];

const SELL_STEPS: StepItem[] = [
  {
    num: '1',
    title: 'List your stock',
    desc: 'Upload photos, spreadsheets or ERP feeds — from single SKUs to full warehouse lots.',
    pill: 'Free to list',
  },
  {
    num: '2',
    title: 'Compliance & pricing',
    desc: 'Our deal desk verifies your manifest and matches your stock with vetted B2B buyers.',
    pill: 'Live within 24 hours',
  },
  {
    num: '3',
    title: 'Get paid securely',
    desc: 'Buyer payment is secured in escrow before dispatch and settled to your bank account.',
    pill: 'Private by design',
  },
];

const BUY_TRUST = ['Verified sellers', 'Below retail prices', 'Raw materials to machinery'];
const SELL_TRUST = ['Brand identity protected', 'Zero upfront fees', 'Logistics coordinated'];

const HowItWorksSection: React.FC = () => {
  const [mode, setMode] = useState<'buy' | 'sell'>('buy');

  const steps = mode === 'buy' ? BUY_STEPS : SELL_STEPS;
  const trustItems = mode === 'buy' ? BUY_TRUST : SELL_TRUST;
  const ctaHref = mode === 'buy' ? '/buy' : '/sell';
  const ctaLabel = mode === 'buy' ? 'Find stock' : 'Sell stock';

  return (
    <section className="w-full bg-[#0e261b] text-white py-14 sm:py-18 lg:py-22 border-y border-emerald-950/60">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        {/* Header Row: Title + Segmented Mode Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-9 sm:mb-11">
          <div className="max-w-2xl">
            <div className="text-[11px] sm:text-xs font-bold tracking-[0.14em] uppercase text-[#86efac] mb-2.5">
              HOW IT WORKS
            </div>
            <h2 className="!text-2xl sm:!text-3xl md:!text-4xl font-extrabold !text-white tracking-tight leading-[1.15]">
              Three steps. Our deal desk does the heavy lifting.
            </h2>
          </div>

          {/* Segmented Toggle */}
          <div
            role="tablist"
            aria-label="How it works journey toggle"
            className="inline-flex items-center p-1 rounded-full bg-white/[0.06] border border-white/15 w-full sm:w-auto self-start lg:self-end shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'buy'}
              onClick={() => setMode('buy')}
              className={`flex-1 sm:flex-initial px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap text-center ${
                mode === 'buy'
                  ? 'bg-white text-[#0e261b] shadow-sm'
                  : 'text-emerald-100/80 hover:text-white font-medium'
              }`}
            >
              I want to buy stock
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'sell'}
              onClick={() => setMode('sell')}
              className={`flex-1 sm:flex-initial px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap text-center ${
                mode === 'sell'
                  ? 'bg-white text-[#0e261b] shadow-sm'
                  : 'text-emerald-100/80 hover:text-white font-medium'
              }`}
            >
              I have surplus to sell
            </button>
          </div>
        </div>

        {/* 3-Step Cards Grid with Subtle Dashed Connector Line on Desktop */}
        <div className="relative">
          {/* Connecting dashed line across step numbers (md+ screens) */}
          <div
            aria-hidden="true"
            className="hidden md:block absolute top-[48px] left-[64px] right-[64px] border-t border-dashed border-[#86efac]/30 pointer-events-none z-0"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 lg:gap-6 relative z-10">
            {steps.map((step) => (
              <div
                key={`${mode}-${step.num}`}
                className="bg-[#153124] border border-white/10 rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-colors hover:border-[#86efac]/30"
              >
                <div>
                  {/* Number Circle */}
                  <div className="w-10 h-10 rounded-full bg-[#86efac] text-[#0e261b] font-extrabold text-sm flex items-center justify-center ring-4 ring-[#86efac]/15 mb-5">
                    {step.num}
                  </div>

                  {/* Step Title */}
                  <h3 className="!text-lg sm:!text-xl font-bold !text-white leading-snug mb-2.5">
                    {step.title}
                  </h3>

                  {/* Step Description */}
                  <p className="text-xs sm:text-sm text-emerald-50/75 leading-relaxed mb-6">
                    {step.desc}
                  </p>
                </div>

                {/* Bottom Pill Badge */}
                <div>
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#1e4231] border border-emerald-400/20 text-[#86efac] text-[11px] font-semibold">
                    {step.pill}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Trust Strip + CTA Button */}
        <div className="mt-8 sm:mt-10 pt-6 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs sm:text-[13px] text-emerald-50/85">
            {trustItems.map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5 font-medium">
                <Check className="w-3.5 h-3.5 text-[#86efac] stroke-[2.5] shrink-0" />
                <span>{item}</span>
              </span>
            ))}
          </div>

          <Link
            href={ctaHref}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#86efac] hover:bg-[#6ee7b7] text-[#0e261b] font-bold text-sm transition-colors shadow-sm shrink-0 whitespace-nowrap"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
