import React from 'react';
import Image from 'next/image';
import {
  Box,
  Ban,
  ArrowRight,
  ArrowDown,
  Package,
  HardHat,
  ShoppingBag,
  ArrowLeftRight,
  Wrench,
  Globe,
} from 'lucide-react';

const SUPPLY_SOURCES = [
  {
    icon: Box,
    title: 'Overstock',
    desc: 'Ordered too much',
  },
  {
    icon: Ban,
    title: 'Cancelled orders',
    desc: 'Buyer pulled out',
  },
  {
    icon: ArrowRight,
    title: 'End of line',
    desc: 'New model launched',
  },
  {
    icon: Package,
    title: 'Packaging change',
    desc: 'Old labels, same product',
  },
  {
    icon: HardHat,
    title: 'Project leftovers',
    desc: 'Unused site material',
  },
];

const BUYER_SEGMENTS = [
  {
    icon: ShoppingBag,
    title: 'Retailers',
    desc: 'Stock shelves for less',
  },
  {
    icon: ArrowLeftRight,
    title: 'Traders',
    desc: 'Resell at a margin',
  },
  {
    icon: Wrench,
    title: 'Contractors',
    desc: 'Materials for projects',
  },
  {
    icon: Globe,
    title: 'Exporters',
    desc: 'Ship to new markets',
  },
];

const JourneySection = () => {
  return (
    <section className="w-full bg-white py-16 md:py-24">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        {/* Centered Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <div className="text-[11px] sm:text-xs font-bold tracking-[0.14em] uppercase text-[#0f6b47] mb-3">
            WHY SURPLUS MARKET
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold !text-black text-black tracking-tight leading-[1.12]">
            The on-ramp and off-ramp{' '}
            <span className="text-[#0f6b47]">for surplus stock.</span>
          </h2>
        </div>

        {/* Soft Mint-Tinted Flow Container */}
        <div className="bg-[#f4f8f5] rounded-[28px] p-5 sm:p-8 lg:p-10 border border-emerald-950/[0.04]">
          {/* Desktop Column Labels */}
          <div className="hidden lg:flex items-center justify-between mb-4 px-1">
            <span className="text-[11px] font-bold tracking-[0.12em] uppercase text-slate-500">
              WHERE IT COMES FROM
            </span>
            <span className="text-[11px] font-bold tracking-[0.12em] uppercase text-slate-500">
              WHO BUYS IT
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-5 lg:gap-6">
            {/* Left Column: WHERE IT COMES FROM */}
            <div>
              <div className="lg:hidden text-[11px] font-bold tracking-[0.12em] uppercase text-slate-500 mb-3 px-1">
                WHERE IT COMES FROM
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                {SUPPLY_SOURCES.map((item, idx) => {
                  const Icon = item.icon;
                  const isOddLast =
                    SUPPLY_SOURCES.length % 2 === 1 && idx === SUPPLY_SOURCES.length - 1;
                  return (
                    <div
                      key={item.title}
                      className={`bg-white rounded-2xl border border-gray-200/75 px-4 py-3.5 flex items-center gap-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${
                        isOddLast ? 'sm:col-span-2 lg:col-span-1' : ''
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-[#e6f5ee] text-[#0f6b47] flex items-center justify-center shrink-0">
                        <Icon className="w-[18px] h-[18px]" strokeWidth={1.9} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-gray-900 text-sm sm:text-[15px] leading-snug">
                          {item.title}
                        </div>
                        <div className="text-xs text-slate-500 leading-snug mt-0.5">
                          {item.desc}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Center Hub + Directional Arrows */}
            <div className="flex flex-col lg:flex-row items-center justify-center gap-4 lg:gap-5 py-2 lg:py-0">
              <ArrowDown className="w-5 h-5 text-[#0f6b47] lg:hidden shrink-0" />
              <ArrowRight className="w-5 h-5 text-[#0f6b47] hidden lg:block shrink-0" />

              <div className="bg-[#0e5f40] text-white rounded-2xl px-7 py-8 sm:px-8 sm:py-9 text-center w-full max-w-[240px] lg:w-[220px] shadow-md flex flex-col items-center">
                <div className="w-20 h-[70px] rounded-2xl bg-white p-2.5 shadow-sm flex items-center justify-center mb-4">
                  <Image
                    src="/sm-logo-icon.png"
                    alt="Surplus Market logo"
                    width={60}
                    height={52}
                    className="w-full h-full object-contain"
                  />
                </div>
                <p className="text-xs text-emerald-50/90 leading-relaxed">
                  Checked, valued and
                  <br />
                  matched by our deal desk
                </p>
              </div>

              <ArrowDown className="w-5 h-5 text-[#0f6b47] lg:hidden shrink-0" />
              <ArrowRight className="w-5 h-5 text-[#0f6b47] hidden lg:block shrink-0" />
            </div>

            {/* Right Column: WHO BUYS IT */}
            <div>
              <div className="lg:hidden text-[11px] font-bold tracking-[0.12em] uppercase text-slate-500 mb-3 px-1">
                WHO BUYS IT
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                {BUYER_SEGMENTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="bg-white rounded-2xl border border-gray-200/75 px-4 py-3.5 flex items-center gap-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                    >
                      <div className="w-10 h-10 rounded-xl bg-[#e6f5ee] text-[#0f6b47] flex items-center justify-center shrink-0">
                        <Icon className="w-[18px] h-[18px]" strokeWidth={1.9} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-gray-900 text-sm sm:text-[15px] leading-snug">
                          {item.title}
                        </div>
                        <div className="text-xs text-slate-500 leading-snug mt-0.5">
                          {item.desc}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default JourneySection;
