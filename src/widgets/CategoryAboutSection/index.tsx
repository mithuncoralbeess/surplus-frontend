"use client";

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, FileText, Lock, Globe } from 'lucide-react';

export interface CategoryAboutSectionProps {
  categorySlug: string;
  categoryTitle: string;
  subCategories?: string[];
}

interface CategoryEditorialContent {
  headline: string;
  leadParagraph: string;
  secondaryParagraph: string;
}

const CATEGORY_EDITORIAL_MAP: Record<string, CategoryEditorialContent> = {
  automotive: {
    headline: 'Buy surplus automotive parts, tyres & accessories at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, excess and liquidation stock in automotive parts, tyres, batteries, lubricants and workshop equipment. Browse single items or full wholesale lots and pallets, with clear listing details so you can buy with confidence.',
    secondaryParagraph:
      'Whether you operate service centres, fleet maintenance workshops, automotive spare parts retail counters, or source for export, our marketplace helps you access genuine OEM and aftermarket inventory well below standard wholesale cost, across the GCC and India.',
  },
  'apparel-footwear-accessories': {
    headline: 'Buy surplus apparel, footwear & accessories at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, excess and liquidation stock in apparel, footwear and accessories. Browse single items or full wholesale lots and pallets, with clear listing details so you can buy with confidence.',
    secondaryParagraph:
      'Whether you resell through retail stores and online channels, supply uniforms and workwear, or source for export, our marketplace helps you reach brand-quality inventory well below standard wholesale cost, across the GCC and India.',
  },
  'industrial-machinery-equipment': {
    headline: 'Buy surplus industrial machinery & equipment at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, excess and project-surplus stock in industrial machinery, fabrication tools, compressors, generators and plant hardware. Browse single units or bundled industrial lots with transparent technical specs.',
    secondaryParagraph:
      'Whether you equip manufacturing facilities, EPC contractors, rental fleets or industrial resellers, our marketplace helps you procure reliable equipment well below OEM replacement cost, across the GCC and India.',
  },
  'electronics-ict': {
    headline: 'Buy surplus electronics & ICT hardware at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, end-of-line and liquidation stock in consumer electronics, enterprise IT hardware, networking gear and accessories. Browse single SKUs or manifested wholesale pallets with clear condition grading.',
    secondaryParagraph:
      'Whether you supply electronics retailers, system integrators, refurbishment specialists or export distributors, our marketplace helps you source high-demand tech inventory below standard distribution cost, across the GCC and India.',
  },
  'consumer-electronics': {
    headline: 'Buy surplus consumer electronics & devices at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, clearance and liquidation stock in consumer electronics, appliances, audio and smart devices. Browse single items or manifested bulk pallets with verified specifications.',
    secondaryParagraph:
      'Whether you trade across brick-and-mortar outlets, e-commerce marketplaces or regional export channels, our marketplace helps you access quality branded electronics well below standard wholesale cost, across the GCC and India.',
  },
  'electrical-lighting': {
    headline: 'Buy surplus electrical & lighting supplies at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, excess project material and clearance stock in cabling, switchgear, industrial fixtures and LED lighting. Browse single lots or full pallets with clear datasheets and quantities.',
    secondaryParagraph:
      'Whether you supply MEP contractors, commercial fit-out projects, electrical wholesalers or export buyers, our marketplace delivers genuine electrical inventory well below standard trade pricing, across the GCC and India.',
  },
  electricals: {
    headline: 'Buy surplus electrical components & systems at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock and unused project inventory in switchgear, breakers, cabling, transformers and control panels. Browse individual items or full bulk lots with verified listing details.',
    secondaryParagraph:
      'Whether you manage facility upgrades, contracting projects or wholesale distribution, our marketplace helps you procure dependable electrical stock at significant savings, across the GCC and India.',
  },
  'construction-hardware-mro': {
    headline: 'Buy surplus construction, hardware & MRO stock at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, excess site stock and liquidation inventory across fasteners, power tools, plumbing, steel consumables and MRO supplies. Browse single items or container-scale lots with accurate counts.',
    secondaryParagraph:
      'Whether you support active civil sites, hardware retail yards, maintenance teams or international trade, our marketplace helps you source durable construction and MRO materials below wholesale rates, across the GCC and India.',
  },
  'oil-gas-equipment-mro': {
    headline: 'Buy surplus oil & gas equipment and MRO stock at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified unused project surplus in valves, fittings, flanges, instrumentation, safety gear and upstream/downstream MRO spares. Review batch details and quantities before sending an enquiry.',
    secondaryParagraph:
      'Whether you serve energy contractors, refinery maintenance teams, marine engineering firms or export yards, our marketplace unlocks precision oilfield and industrial spares at competitive clearance value, across the GCC and India.',
  },
  'medical-laboratory-scientific-equipment': {
    headline: 'Buy surplus medical, lab & scientific equipment at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock and excess inventory in diagnostic devices, laboratory instruments, clinical consumables and analytical supplies. Inspect specifications and lot breakdowns prior to purchase.',
    secondaryParagraph:
      'Whether you supply clinics, research labs, healthcare distributors or regional facilities, our marketplace provides vetted medical and scientific stock well below standard procurement cost, across the GCC and India.',
  },
  'books-stationery-office-supplies': {
    headline: 'Buy surplus stationery & office supplies at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock and clearance stock across office paper, writing instruments, filing systems, furniture consumables and educational stationery. Source single cartons or full wholesale pallets.',
    secondaryParagraph:
      'Whether you stock retail bookstores, corporate procurement desks, schools or wholesale exporters, our marketplace makes quality office and stationery goods accessible below standard trade prices, across the GCC and India.',
  },
};

const BUYER_BENEFITS = [
  {
    icon: ShieldCheck,
    title: 'Certified inventory',
    description: 'Listings are reviewed and approved before they go live.',
  },
  {
    icon: FileText,
    title: 'Verified manifests',
    description: 'Check quantities and item details before you enquire.',
  },
  {
    icon: Lock,
    title: 'Confidential trading',
    description: 'Buyer and seller identities are never disclosed on the platform.',
  },
  {
    icon: Globe,
    title: 'Regional reach',
    description: 'Active across the UAE, Qatar, Saudi Arabia and India.',
  },
];

function getCategoryEditorial(
  categorySlug: string,
  categoryTitle: string,
  subCategories?: string[]
): CategoryEditorialContent {
  const normalizedSlug = categorySlug.toLowerCase().trim();
  const matched = CATEGORY_EDITORIAL_MAP[normalizedSlug];
  if (matched) {
    return matched;
  }

  const lowerTitle = categoryTitle.toLowerCase();
  const cleanSubs = (subCategories || [])
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);
  const subHighlight =
    cleanSubs.length > 1
      ? ` including ${cleanSubs.slice(0, -1).join(', ').toLowerCase()} and ${cleanSubs[cleanSubs.length - 1].toLowerCase()}`
      : cleanSubs.length === 1
      ? ` including ${cleanSubs[0].toLowerCase()}`
      : '';

  return {
    headline: `Buy surplus ${lowerTitle} at wholesale prices`,
    leadParagraph: `Surplus Market connects buyers with certified overstock, excess and liquidation stock in ${lowerTitle}${subHighlight}. Browse single items or full wholesale lots and pallets, with clear listing details so you can buy with confidence.`,
    secondaryParagraph: `Whether you resell through retail stores and online channels, fulfill commercial procurement needs, or source for export, our marketplace helps you reach quality ${lowerTitle} inventory well below standard wholesale cost, across the GCC and India.`,
  };
}

export default function CategoryAboutSection({
  categorySlug,
  categoryTitle,
  subCategories,
}: CategoryAboutSectionProps) {
  const editorial = getCategoryEditorial(categorySlug, categoryTitle, subCategories);
  const categoryQuery = encodeURIComponent(categoryTitle);

  return (
    <section
      aria-labelledby="about-category-heading"
      className="w-full bg-white border-t border-gray-200/80 py-12 sm:py-16 lg:py-20"
    >
      <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: About Copy & CTAs */}
          <div className="lg:col-span-7">
            <span className="block text-[11px] sm:text-xs font-extrabold tracking-widest uppercase text-[#0f7a61] mb-3">
              ABOUT THIS CATEGORY
            </span>

            <h2
              id="about-category-heading"
              className="!text-2xl sm:!text-3xl lg:!text-[36px] font-extrabold !text-[#0f172a] text-slate-900 tracking-tight leading-[1.15] mb-5"
            >
              {editorial.headline}
            </h2>

            <div className="space-y-4 text-sm sm:text-[15px] text-slate-600 leading-relaxed mb-7 max-w-2xl">
              <p>{editorial.leadParagraph}</p>
              <p>{editorial.secondaryParagraph}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/buy/lot?category=${categoryQuery}`}
                className="inline-flex items-center justify-center bg-[#0f7a61] hover:bg-[#0c6651] text-white font-bold text-xs sm:text-sm px-5 sm:px-6 py-3 rounded-lg shadow-xs transition-all"
              >
                Browse wholesale lots
              </Link>
              <Link
                href={`/buy/product?category=${categoryQuery}`}
                className="inline-flex items-center justify-center bg-white hover:bg-gray-50 text-slate-800 border border-gray-300 font-bold text-xs sm:text-sm px-5 sm:px-6 py-3 rounded-lg transition-all"
              >
                Shop single items
              </Link>
            </div>
          </div>

          {/* Right Column: Why Buyers Choose Surplus Market */}
          <div className="lg:col-span-5">
            <div className="bg-[#f8faf9] border border-gray-200/80 rounded-2xl p-6 sm:p-8">
              <h3 className="!text-base sm:!text-lg font-extrabold !text-[#0f172a] text-slate-900 mb-6">
                Why buyers choose Surplus Market
              </h3>

              <div className="space-y-5">
                {BUYER_BENEFITS.map((item) => {
                  const IconComp = item.icon;
                  return (
                    <div key={item.title} className="flex items-start gap-3.5">
                      <div className="w-6 h-6 flex items-center justify-center text-[#0f7a61] shrink-0 mt-0.5">
                        <IconComp className="w-5 h-5" strokeWidth={1.9} />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900 leading-snug mb-0.5">
                          {item.title}
                        </div>
                        <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                          {item.description}
                        </p>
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
}
