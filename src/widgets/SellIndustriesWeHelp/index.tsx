"use client";

import React from 'react';
import Link from 'next/link';
import {
  Shirt,
  Factory,
  Car,
  Laptop,
  FlaskConical,
  Package,
  Lightbulb,
  Wrench,
  BookOpen,
} from 'lucide-react';

const INDUSTRIES = [
  {
    name: 'Apparel, Footwear & Accessories',
    href: '/buy/apparel-footwear-accessories',
    icon: Shirt,
  },
  {
    name: 'Industrial Machinery & Equipment',
    href: '/buy/industrial-machinery-equipment',
    icon: Factory,
  },
  {
    name: 'Automotive & Auto Parts',
    href: '/buy/automotive',
    icon: Car,
  },
  {
    name: 'Electronics & ICT',
    href: '/buy/electronics-ict',
    icon: Laptop,
  },
  {
    name: 'Medical, Lab & Scientific Equipment',
    href: '/buy/medical-laboratory-scientific-equipment',
    icon: FlaskConical,
  },
  {
    name: 'Packaging & Industrial Consumables',
    href: '/buy/packaging-industrial-consumables',
    icon: Package,
  },
  {
    name: 'Electrical & Lighting',
    href: '/buy/electrical-lighting',
    icon: Lightbulb,
  },
  {
    name: 'Construction, Hardware & MRO',
    href: '/buy/construction-hardware-mro',
    icon: Wrench,
  },
  {
    name: 'Books, Stationery & Office Supplies',
    href: '/buy/books-stationery-office-supplies',
    icon: BookOpen,
  },
];

export default function SellIndustriesWeHelp() {
  return (
    <section className="w-full bg-white py-12 sm:py-14 md:py-16 border-b border-gray-200/60">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        {/* Header */}
        <div className="mb-8 sm:mb-9">
          <span className="block text-[11px] font-bold tracking-[0.1em] uppercase text-[#0f6b47] mb-2">
            INDUSTRIES WE HELP
          </span>
          <h2 className="!text-2xl sm:!text-3xl font-extrabold !text-[#0f172a] text-slate-900 tracking-tight leading-[1.2] mb-2.5">
            Your industry. Your surplus. Our buyers.
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed max-w-3xl">
            From apparel to industrial machinery, list your excess stock and reach verified B2B buyers. We handle the rest.
          </p>
        </div>

        {/* 9 Industry Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-3">
          {INDUSTRIES.map((industry) => {
            const Icon = industry.icon;
            return (
              <Link
                key={industry.name}
                href={industry.href}
                className="group flex flex-col items-center justify-start text-center rounded-xl border border-gray-200/80 bg-white px-2.5 py-5 transition-all duration-200 hover:border-[#0f6b47]/40 hover:shadow-sm hover:-translate-y-0.5"
              >
                <Icon
                  className="w-7 h-7 text-[#0f6b47] group-hover:text-[#0a5c48] mb-3 shrink-0 transition-colors"
                  strokeWidth={1.75}
                />
                <span className="text-[11.5px] sm:text-xs font-bold text-slate-800 leading-snug">
                  {industry.name}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
