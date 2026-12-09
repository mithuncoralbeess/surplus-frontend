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
  howItWorksHeadline: string;
}

const CATEGORY_EDITORIAL_MAP: Record<string, CategoryEditorialContent> = {
  automotive: {
    headline: 'Buy surplus automotive parts, tyres & accessories at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, excess and liquidation stock in automotive parts, tyres, batteries, lubricants and workshop equipment. Browse single items or full wholesale lots and pallets, with clear listing details so you can buy with confidence.',
    secondaryParagraph:
      'Whether you operate service centres, fleet maintenance workshops, automotive spare parts retail counters, or source for export, our marketplace helps you access genuine OEM and aftermarket inventory well below standard wholesale cost, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus automotive parts and stock in four steps',
  },
  'apparel-footwear-accessories': {
    headline: 'Buy surplus apparel, footwear & accessories at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, excess and liquidation stock in apparel, footwear and accessories. Browse single items or full wholesale lots and pallets, with clear listing details so you can buy with confidence.',
    secondaryParagraph:
      'Whether you resell through retail stores and online channels, supply uniforms and workwear, or source for export, our marketplace helps you reach brand-quality inventory well below standard wholesale cost, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus apparel and footwear in four steps',
  },
  'industrial-machinery-equipment': {
    headline: 'Buy surplus industrial machinery & equipment at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, excess and project-surplus stock in industrial machinery, fabrication tools, compressors, generators and plant hardware. Browse single units or bundled industrial lots with transparent technical specs.',
    secondaryParagraph:
      'Whether you equip manufacturing facilities, EPC contractors, rental fleets or industrial resellers, our marketplace helps you procure reliable equipment well below OEM replacement cost, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus industrial machinery in four steps',
  },
  'electronics-ict': {
    headline: 'Buy surplus electronics & ICT hardware at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, end-of-line and liquidation stock in consumer electronics, enterprise IT hardware, networking gear and accessories. Browse single SKUs or manifested wholesale pallets with clear condition grading.',
    secondaryParagraph:
      'Whether you supply electronics retailers, system integrators, refurbishment specialists or export distributors, our marketplace helps you source high-demand tech inventory below standard distribution cost, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus electronics and ICT stock in four steps',
  },
  'consumer-electronics': {
    headline: 'Buy surplus consumer electronics & devices at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, clearance and liquidation stock in consumer electronics, appliances, audio and smart devices. Browse single items or manifested bulk pallets with verified specifications.',
    secondaryParagraph:
      'Whether you trade across brick-and-mortar outlets, e-commerce marketplaces or regional export channels, our marketplace helps you access quality branded electronics well below standard wholesale cost, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus consumer electronics in four steps',
  },
  'electrical-lighting': {
    headline: 'Buy surplus electrical & lighting supplies at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, excess project material and clearance stock in cabling, switchgear, industrial fixtures and LED lighting. Browse single lots or full pallets with clear datasheets and quantities.',
    secondaryParagraph:
      'Whether you supply MEP contractors, commercial fit-out projects, electrical wholesalers or export buyers, our marketplace delivers genuine electrical inventory well below standard trade pricing, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus electrical and lighting stock in four steps',
  },
  electricals: {
    headline: 'Buy surplus electrical components & systems at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock and unused project inventory in switchgear, breakers, cabling, transformers and control panels. Browse individual items or full bulk lots with verified listing details.',
    secondaryParagraph:
      'Whether you manage facility upgrades, contracting projects or wholesale distribution, our marketplace helps you procure dependable electrical stock at significant savings, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus electrical stock in four steps',
  },
  'construction-hardware-mro': {
    headline: 'Buy surplus construction, hardware & MRO stock at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, excess site stock and liquidation inventory across fasteners, power tools, plumbing, steel consumables and MRO supplies. Browse single items or container-scale lots with accurate counts.',
    secondaryParagraph:
      'Whether you support active civil sites, hardware retail yards, maintenance teams or international trade, our marketplace helps you source durable construction and MRO materials below wholesale rates, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus construction and MRO stock in four steps',
  },
  'oil-gas-equipment-mro': {
    headline: 'Buy surplus oil & gas equipment and MRO stock at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified unused project surplus in valves, fittings, flanges, instrumentation, safety gear and upstream/downstream MRO spares. Review batch details and quantities before sending an enquiry.',
    secondaryParagraph:
      'Whether you serve energy contractors, refinery maintenance teams, marine engineering firms or export yards, our marketplace unlocks precision oilfield and industrial spares at competitive clearance value, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus oil and gas equipment in four steps',
  },
  'medical-laboratory-scientific-equipment': {
    headline: 'Buy surplus medical, lab & scientific equipment at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock and excess inventory in diagnostic devices, laboratory instruments, clinical consumables and analytical supplies. Inspect specifications and lot breakdowns prior to purchase.',
    secondaryParagraph:
      'Whether you supply clinics, research labs, healthcare distributors or regional facilities, our marketplace provides vetted medical and scientific stock well below standard procurement cost, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus medical and lab equipment in four steps',
  },
  'books-stationery-office-supplies': {
    headline: 'Buy surplus stationery & office supplies at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock and clearance stock across office paper, writing instruments, filing systems, furniture consumables and educational stationery. Source single cartons or full wholesale pallets.',
    secondaryParagraph:
      'Whether you stock retail bookstores, corporate procurement desks, schools or wholesale exporters, our marketplace makes quality office and stationery goods accessible below standard trade prices, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus stationery and office supplies in four steps',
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

const HOW_IT_WORKS_STEPS = [
  {
    step: 'STEP 1',
    title: 'Browse inventory',
    description:
      'Filter single items or wholesale lots and pallets by product type, quantity and location.',
  },
  {
    step: 'STEP 2',
    title: 'Review the details',
    description:
      'Open the listing to check the manifest, condition and pricing before you commit.',
  },
  {
    step: 'STEP 3',
    title: 'Add to RFQ',
    description:
      'Add the items or lots you want to your request for quotation (RFQ) and submit it. Your identity stays confidential throughout.',
  },
  {
    step: 'STEP 4',
    title: 'Receive your quote & complete the purchase',
    description:
      'Review the quote, confirm the order and arrange delivery with support from the Surplus Market team.',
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
    howItWorksHeadline: `How to buy surplus ${lowerTitle} in four steps`,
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
    <>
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

    {/* How It Works */}
    <section
      aria-labelledby="how-it-works-category-heading"
      className="w-full bg-[#f8faf9] border-t border-gray-200/80 py-12 sm:py-16 lg:py-20"
    >
      <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
        <div className="mb-10 sm:mb-12 max-w-2xl">
          <span className="block text-[11px] sm:text-xs font-extrabold tracking-widest uppercase text-[#0f7a61] mb-3">
            HOW IT WORKS
          </span>
          <h2
            id="how-it-works-category-heading"
            className="!text-2xl sm:!text-3xl lg:!text-[34px] font-extrabold !text-[#0f172a] text-slate-900 tracking-tight leading-[1.15]"
          >
            {editorial.howItWorksHeadline}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <div key={item.step} className="border-t-2 border-[#0f7a61]/70 pt-5">
              <span className="block text-[11px] font-extrabold tracking-widest uppercase text-[#0f7a61] mb-2">
                {item.step}
              </span>
              <h3 className="!text-base sm:!text-[17px] font-extrabold !text-[#0f172a] text-slate-900 leading-snug mb-2">
                {item.title}
              </h3>
              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  </>
  );
}
