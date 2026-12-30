"use client";

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, FileText, Lock, Globe } from 'lucide-react';
import Accordion, { AccordionItemData } from '../../components/Accordion';

export interface CategoryAboutSectionProps {
  categorySlug: string;
  categoryTitle: string;
  subCategories?: string[];
}

interface CategoryStepItem {
  step: string;
  title: string;
  description: string;
}

interface CategoryEditorialContent {
  headline: string;
  leadParagraph: React.ReactNode;
  secondaryParagraph?: React.ReactNode;
  howItWorksHeadline: string;
  steps?: CategoryStepItem[];
  rfqEyebrow?: string;
  rfqHeadline: string;
  rfqDescription?: React.ReactNode;
  rfqPrimaryCta?: { label: string; href: string };
  faqHeadline?: string;
  faqSubtitle?: React.ReactNode;
  faqTopicLabel: string;
  faqCoverageQuestion: string;
  faqCoverageAnswer: string;
  customFaqItems?: AccordionItemData[];
}

const AUTOMOTIVE_EDITORIAL: CategoryEditorialContent = {
  headline: 'Buy or Sell Automotive Surplus Products & Accessories with Surplus Market',
  leadParagraph: (
    <>
      Connect directly with verified surplus auto parts suppliers looking to{' '}
      <Link href="/sell" className="text-[#0f7a61] font-semibold hover:underline">
        sell surplus stock
      </Link>{' '}
      or commercial buyers looking to{' '}
      <Link href="/buy" className="text-[#0f7a61] font-semibold hover:underline">
        buy surplus inventory
      </Link>
      . Source discounted wholesale automotive surplus from across regional and international B2B trade networks.
    </>
  ),
  secondaryParagraph: (
    <>
      Explore{' '}
      <Link href="/" className="text-[#0f7a61] font-semibold hover:underline">
        excess inventory &amp; overstock items
      </Link>{' '}
      across the{' '}
      <Link href="/uae" className="text-[#0f7a61] font-semibold hover:underline">
        UAE
      </Link>
      ,{' '}
      <Link href="/qatar" className="text-[#0f7a61] font-semibold hover:underline">
        Qatar
      </Link>
      ,{' '}
      <Link href="/saudi-arabia" className="text-[#0f7a61] font-semibold hover:underline">
        Saudi Arabia
      </Link>{' '}
      and{' '}
      <Link href="/india" className="text-[#0f7a61] font-semibold hover:underline">
        India
      </Link>
      .
    </>
  ),
  howItWorksHeadline: 'How to Buy Automotive Surplus Products in Four Steps',
  steps: [
    {
      step: 'STEP 1',
      title: 'Browse Inventory',
      description:
        'Filter single items or wholesale lots and pallets by product type, quantity and location.',
    },
    {
      step: 'STEP 2',
      title: 'Review the details',
      description:
        'Open listings to inspect the manifest, condition, and bulk pricing before you commit.',
    },
    {
      step: 'STEP 3',
      title: 'Add to RFQ',
      description:
        'Add the items or lots you want to your request for quotation (RFQ) and submit it. Your identity remains confidential throughout.',
    },
    {
      step: 'STEP 4',
      title: 'Receive Your Quote & Complete the Purchase',
      description:
        'Review the quote, confirm the order and arrange delivery with support from the Surplus Market team.',
    },
  ],
  rfqEyebrow: 'SELL WITH US',
  rfqHeadline: 'Find the Right Buyers for Your Automotive Surplus Products',
  rfqDescription: (
    <>
      List your automotive surplus on Surplus Market to connect with wholesale buyers, distributors and resellers seeking bulk deals. Estimate your holding costs with our{' '}
      <Link href="/inventory-calculator" className="text-[#34d399] font-semibold underline underline-offset-2 hover:text-emerald-200">
        inventory ageing calculator
      </Link>
      , or{' '}
      <Link href="/partnership" className="text-[#34d399] font-semibold underline underline-offset-2 hover:text-emerald-200">
        become a partner
      </Link>{' '}
      to expand your reach.
    </>
  ),
  rfqPrimaryCta: { label: 'Sell surplus stock', href: '/sell' },
  faqHeadline: 'FAQs – Automotive Surplus Product',
  faqSubtitle:
    'Find answers to common questions about sourcing, selling and managing automotive surplus stock through Surplus Market.',
  faqTopicLabel: 'automotive parts, tyres and stock',
  faqCoverageQuestion: 'What are automotive surplus products?',
  faqCoverageAnswer:
    'Automotive surplus products are brand-new, unused, or surplus car parts and accessories sold below standard wholesale rates due to overproduction, model updates, or warehouse clearance.',
  customFaqItems: [
    {
      id: 'auto-what',
      question: 'What are automotive surplus products?',
      answer:
        'Automotive surplus products are brand-new, unused, or surplus car parts and accessories sold below standard wholesale rates due to overproduction, model updates, or warehouse clearance.',
    },
    {
      id: 'auto-types',
      question: 'What Types of Automotive Surplus Products Are Available on Surplus Market?',
      answer:
        'We list a wide variety of automotive liquidation inventory and commercial stock, including: Engine, transmission, and braking systems, Surplus tyres and batteries, Lighting, electrical parts, and diagnostic tools, Wholesale vehicle accessories, Filter, lubricants, and maintenance surplus car parts.',
    },
    {
      id: 'auto-sell',
      question: 'How Can I Sell Automotive Surplus Products on Surplus Market?',
      answer:
        'Register as a verified seller, upload your manifest of wholesale auto parts or automotive clearance stock with specs and quantities, and connect directly with vetted B2B buyers to move automotive liquidation inventory in bulk lots.',
    },
    {
      id: 'auto-benefits',
      question: 'What Are the Benefits of Buying Automotive Surplus Products?',
      answer:
        'Sourcing bulk automotive parts or automotive clearance stock lowers procurement costs, boosts profit margins for workshops and resellers, and provides immediate access to discontinued or hard-to-find components without manufacturing delays.',
    },
    {
      id: 'auto-manage',
      question: 'How does Surplus Market help businesses manage excess automotive inventory?',
      answer: (
        <p>
          We connect bulk auto parts suppliers with active commercial buyers to free up warehouse space, recover working capital, and prevent landfill waste through{' '}
          <Link href="/sustainability" className="text-[#0f7a61] font-semibold hover:underline">
            sustainability at Surplus Market
          </Link>
          .
        </p>
      ),
    },
  ],
};

const CATEGORY_EDITORIAL_MAP: Record<string, CategoryEditorialContent> = {
  automotive: AUTOMOTIVE_EDITORIAL,
  'automotive-surplus': AUTOMOTIVE_EDITORIAL,
  'apparel-footwear-accessories': {
    headline: 'Buy or Sell Surplus Apparel, Footwear & Accessories with Surplus Market',
    leadParagraph:
      'Surplus Market connects B2B buyers and sellers of surplus clothing, footwear wholesale and surplus fashion accessories lots across regional markets.',
    secondaryParagraph:
      'Browse single items or full wholesale lots and pallets with clear listing details, manifest counts and confidential B2B trading across the GCC and India.',
    howItWorksHeadline: 'How To Buy Surplus Apparel, Footwear & Accessories in Four Steps',
    steps: [
      {
        step: 'STEP 1',
        title: 'Browse Inventory',
        description:
          'Filter single items or wholesale lots and pallets by product type, quantity and location.',
      },
      {
        step: 'STEP 2',
        title: 'Review the details',
        description:
          'Open listings to inspect the manifest, condition, and bulk pricing before you commit.',
      },
      {
        step: 'STEP 3',
        title: 'Add to RFQ',
        description:
          'Add the items or lots you want to your request for quotation (RFQ) and submit it. Your identity remains confidential throughout.',
      },
      {
        step: 'STEP 4',
        title: 'Receive Your Quote & Complete the Purchase',
        description:
          'Review the quote, confirm the order and arrange delivery with support from the Surplus Market team.',
      },
    ],
    rfqEyebrow: 'SELL WITH US',
    rfqHeadline: 'Find the Right Buyers for Your Surplus Apparel, Footwear & Accessories',
    rfqDescription: (
      <>
        Have surplus apparel, footwear, wholesale bags and luggage or textile wholesale lots?{' '}
        <Link href="/partnership" className="text-[#34d399] font-semibold underline underline-offset-2 hover:text-emerald-200">
          Become a partner
        </Link>{' '}
        and find vetted buyers seeking to{' '}
        <Link href="/buy" className="text-[#34d399] font-semibold underline underline-offset-2 hover:text-emerald-200">
          buy surplus inventory
        </Link>
        .
      </>
    ),
    rfqPrimaryCta: { label: 'Sell surplus stock', href: '/sell' },
    faqHeadline: 'FAQs – Apparel, Footwear & Accessories Wholesale',
    faqSubtitle:
      'Looking for quick answers about liquidation apparel or clothing wholesale lots? Here are answers to some of the most commonly asked ones.',
    faqTopicLabel: 'apparel, footwear and accessories',
    faqCoverageQuestion: 'What types of apparel, footwear and accessories are available for wholesale?',
    faqCoverageAnswer:
      "Surplus Market features a wide range of B2B inventory, including men's, women's, and children's clothing wholesale, athletic and casual footwear wholesale, fashion accessories wholesale, wholesale bags and luggage, and raw textile wholesale.",
    customFaqItems: [
      {
        id: 'apparel-types',
        question: 'What types of apparel, footwear and accessories are available for wholesale?',
        answer:
          "Surplus Market features a wide range of B2B inventory, including men's, women's, and children's clothing wholesale, athletic and casual footwear wholesale, fashion accessories wholesale, wholesale bags and luggage, and raw textile wholesale.",
      },
      {
        id: 'apparel-difference',
        question: 'What is surplus apparel, and how does it differ from regular wholesale clothing?',
        answer:
          'Surplus apparel, also known as liquidation apparel or overstock, consists of brand-new, unsold inventory resulting from cancelled orders, seasonal transitions, or overproduction. Unlike regular clothing wholesale, surplus clothing is sold as one-time, ready-to-ship lots at significantly steeper discounts.',
      },
      {
        id: 'apparel-bulk',
        question: 'Can I buy surplus clothing and footwear in bulk?',
        answer: (
          <p>
            Yes. Buyers can purchase full pallets, container loads, or curated wholesale clothing lots, and surplus footwear bundles tailored to their retail or distribution at Surplus Market. Businesses can buy and sell excess inventory in{' '}
            <Link href="/uae" className="text-[#0f7a61] font-semibold hover:underline">
              UAE
            </Link>
            ,{' '}
            <Link href="/qatar" className="text-[#0f7a61] font-semibold hover:underline">
              Qatar
            </Link>{' '}
            or{' '}
            <Link href="/saudi-arabia" className="text-[#0f7a61] font-semibold hover:underline">
              Saudi Arabia
            </Link>
            , while supporting{' '}
            <Link href="/sustainability" className="text-[#0f7a61] font-semibold hover:underline">
              sustainability at Surplus Market
            </Link>
            .
          </p>
        ),
      },
      {
        id: 'apparel-who',
        question: 'Who can buy surplus apparel and fashion accessories on Surplus Market?',
        answer: (
          <p>
            Our platform is open to registered retailers, independent boutiques, eCommerce resellers, wholesalers, and international importers looking for surplus fashion accessories and liquidation apparel deals, including buyers sourcing{' '}
            <Link href="/india" className="text-[#0f7a61] font-semibold hover:underline">
              surplus inventory in India
            </Link>{' '}
            and across the GCC.
          </p>
        ),
      },
      {
        id: 'apparel-sell',
        question: 'How can I sell excess apparel, footwear and accessories inventory?',
        answer: (
          <p>
            Simply{' '}
            <Link href="/sell" className="text-[#0f7a61] font-semibold hover:underline">
              register as a seller for free
            </Link>
            , upload your manifest or product details for your surplus apparel, surplus footwear, or wholesale bags and luggage, set your pricing using our{' '}
            <Link href="/inventory-calculator" className="text-[#0f7a61] font-semibold hover:underline">
              inventory ageing calculator
            </Link>
            , and start receiving inquiries from verified bulk buyers.
          </p>
        ),
      },
      {
        id: 'apparel-connect',
        question: 'How does Surplus Market connect B2B buyers and sellers of surplus fashion inventory?',
        answer:
          'Surplus Market connects suppliers with verified buyers through a centralised B2B marketplace, simplifying inventory discovery, enquiries and negotiations for apparel, footwear & accessories wholesale.',
      },
    ],
  },
  'industrial-machinery-equipment': {
    headline: 'Buy surplus industrial machinery & equipment at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, excess and project-surplus stock in industrial machinery, fabrication tools, compressors, generators and plant hardware. Browse single units or bundled industrial lots with transparent technical specs.',
    secondaryParagraph:
      'Whether you equip manufacturing facilities, EPC contractors, rental fleets or industrial resellers, our marketplace helps you procure reliable equipment well below OEM replacement cost, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus industrial machinery in four steps',
    rfqHeadline: 'Looking for specific industrial machinery stock?',
    faqTopicLabel: 'industrial machinery and equipment',
    faqCoverageQuestion: 'What kinds of industrial machinery and equipment can I buy?',
    faqCoverageAnswer:
      'The category covers compressors, generators, motors, pumps, CNC and workshop machines, welding equipment, material handling units and plant spares. Stock is listed as single units or as bundled wholesale lots.',
  },
  'electronics-ict': {
    headline: 'Buy surplus electronics & ICT hardware at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, end-of-line and liquidation stock in consumer electronics, enterprise IT hardware, networking gear and accessories. Browse single SKUs or manifested wholesale pallets with clear condition grading.',
    secondaryParagraph:
      'Whether you supply electronics retailers, system integrators, refurbishment specialists or export distributors, our marketplace helps you source high-demand tech inventory below standard distribution cost, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus electronics and ICT stock in four steps',
    rfqHeadline: 'Looking for specific electronics or ICT stock?',
    faqTopicLabel: 'electronics and ICT hardware',
    faqCoverageQuestion: 'What kinds of electronics and ICT stock can I buy?',
    faqCoverageAnswer:
      'The category covers enterprise IT equipment, laptops, servers, networking hardware, displays, consumer electronics, cables and accessories. Stock is listed as single items or manifested wholesale lots and pallets.',
  },
  'consumer-electronics': {
    headline: 'Buy surplus consumer electronics & devices at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, clearance and liquidation stock in consumer electronics, appliances, audio and smart devices. Browse single items or manifested bulk pallets with verified specifications.',
    secondaryParagraph:
      'Whether you trade across brick-and-mortar outlets, e-commerce marketplaces or regional export channels, our marketplace helps you access quality branded electronics well below standard wholesale cost, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus consumer electronics in four steps',
    rfqHeadline: 'Looking for specific consumer electronics stock?',
    faqTopicLabel: 'consumer electronics and devices',
    faqCoverageQuestion: 'What kinds of consumer electronics can I buy?',
    faqCoverageAnswer:
      'The category covers home appliances, audio gear, mobile accessories, personal electronics, smart devices and display units. Stock is available as individual items or manifested bulk pallets.',
  },
  'electrical-lighting': {
    headline: 'Buy surplus electrical & lighting supplies at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, excess project material and clearance stock in cabling, switchgear, industrial fixtures and LED lighting. Browse single lots or full pallets with clear datasheets and quantities.',
    secondaryParagraph:
      'Whether you supply MEP contractors, commercial fit-out projects, electrical wholesalers or export buyers, our marketplace delivers genuine electrical inventory well below standard trade pricing, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus electrical and lighting stock in four steps',
    rfqHeadline: 'Looking for specific electrical or lighting stock?',
    faqTopicLabel: 'electrical and lighting supplies',
    faqCoverageQuestion: 'What kinds of electrical and lighting stock can I buy?',
    faqCoverageAnswer:
      'The category covers industrial and architectural LED lighting, power cables, switchgear, circuit breakers, distribution boards, conduits and accessories. Stock is listed as single SKUs or bulk project lots.',
  },
  electricals: {
    headline: 'Buy surplus electrical components & systems at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock and unused project inventory in switchgear, breakers, cabling, transformers and control panels. Browse individual items or full bulk lots with verified listing details.',
    secondaryParagraph:
      'Whether you manage facility upgrades, contracting projects or wholesale distribution, our marketplace helps you procure dependable electrical stock at significant savings, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus electrical stock in four steps',
    rfqHeadline: 'Looking for specific electrical stock?',
    faqTopicLabel: 'electrical components and equipment',
    faqCoverageQuestion: 'What kinds of electrical stock can I buy?',
    faqCoverageAnswer:
      'The category covers switchgear, circuit protection devices, wiring and cabling, transformers, control components and lighting hardware. Stock is listed as single items or bulk wholesale lots.',
  },
  'construction-hardware-mro': {
    headline: 'Buy or Sell Construction Surplus Stock with Surplus Market',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock, excess site stock and liquidation inventory across fasteners, power tools, plumbing, steel consumables and MRO supplies. Browse single items or container-scale lots with accurate counts.',
    secondaryParagraph:
      'Whether you support active civil sites, hardware retail yards, maintenance teams or international trade, our marketplace helps you source durable construction and MRO materials below wholesale rates, across the GCC and India.',
    howItWorksHeadline: 'How to Buy Construction Surplus Stock in Four Steps',
    rfqHeadline: 'Find the Right Buyers for Your Construction Surplus Stock',
    faqHeadline: 'FAQs – Construction, Hardware & MRO',
    faqTopicLabel: 'construction materials, hardware and MRO supplies',
    faqCoverageQuestion: 'What kinds of construction, hardware and MRO stock can I buy?',
    faqCoverageAnswer:
      'The category covers fasteners, adhesives, hand and power tools, plumbing fittings, safety gear, building materials and site MRO consumables. Stock is listed as individual packs or wholesale pallets.',
  },
  'oil-gas-equipment-mro': {
    headline: 'Buy surplus oil & gas equipment and MRO stock at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified unused project surplus in valves, fittings, flanges, instrumentation, safety gear and upstream/downstream MRO spares. Review batch details and quantities before sending an enquiry.',
    secondaryParagraph:
      'Whether you serve energy contractors, refinery maintenance teams, marine engineering firms or export yards, our marketplace unlocks precision oilfield and industrial spares at competitive clearance value, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus oil and gas equipment in four steps',
    rfqHeadline: 'Looking for specific oil & gas equipment stock?',
    faqTopicLabel: 'oil and gas equipment and MRO spares',
    faqCoverageQuestion: 'What kinds of oil & gas equipment can I buy?',
    faqCoverageAnswer:
      'The category covers industrial valves, pipes and flanges, instrumentation, gauges, gaskets, couplings and oilfield MRO spares. Stock is listed as single items or certified project-surplus lots.',
  },
  'medical-laboratory-scientific-equipment': {
    headline: 'Buy surplus medical, lab & scientific equipment at wholesale prices',
    leadParagraph:
      'Surplus Market connects buyers with certified overstock and excess inventory in diagnostic devices, laboratory instruments, clinical consumables and analytical supplies. Inspect specifications and lot breakdowns prior to purchase.',
    secondaryParagraph:
      'Whether you supply clinics, research labs, healthcare distributors or regional facilities, our marketplace provides vetted medical and scientific stock well below standard procurement cost, across the GCC and India.',
    howItWorksHeadline: 'How to buy surplus medical and lab equipment in four steps',
    rfqHeadline: 'Looking for specific medical or laboratory stock?',
    faqTopicLabel: 'medical, laboratory and scientific equipment',
    faqCoverageQuestion: 'What kinds of medical and laboratory stock can I buy?',
    faqCoverageAnswer:
      'The category covers clinical supplies, laboratory glassware and instruments, diagnostic accessories, protective consumables and analytical hardware. Stock is listed as single units or bulk lots.',
  },
  'books-stationery-office-supplies': {
    headline: 'Buy or Sell Surplus Books, Stationery & Office Supplies with Surplus Market',
    leadParagraph: (
      <>
        <Link href="/" className="text-[#0f7a61] font-semibold hover:underline">
          Buy &amp; Sell Excess Inventory &amp; Overstock Items
        </Link>{' '}
        across books wholesale, stationery wholesale, and office supplies wholesale. Connect with verified buyers and suppliers for bulk stock and liquidation opportunities.
      </>
    ),
    secondaryParagraph: (
      <>
        Trade excess stock across the{' '}
        <Link href="/uae" className="text-[#0f7a61] font-semibold hover:underline">
          UAE
        </Link>
        ,{' '}
        <Link href="/qatar" className="text-[#0f7a61] font-semibold hover:underline">
          Qatar
        </Link>
        ,{' '}
        <Link href="/saudi-arabia" className="text-[#0f7a61] font-semibold hover:underline">
          Saudi Arabia
        </Link>{' '}
        and{' '}
        <Link href="/india" className="text-[#0f7a61] font-semibold hover:underline">
          India
        </Link>{' '}
        while supporting{' '}
        <Link href="/sustainability" className="text-[#0f7a61] font-semibold hover:underline">
          sustainability at Surplus Market
        </Link>
        .
      </>
    ),
    howItWorksHeadline: 'How to Buy Surplus Books, Stationery & Office Supplies in Four Steps',
    steps: [
      {
        step: 'STEP 1',
        title: 'Browse Inventory',
        description:
          'Filter single items or wholesale lots and pallets by product type, quantity and location.',
      },
      {
        step: 'STEP 2',
        title: 'Review the details',
        description:
          'Open listings to inspect the manifest, condition, and bulk pricing before you commit.',
      },
      {
        step: 'STEP 3',
        title: 'Add to RFQ',
        description:
          'Add the items or lots you want to your request for quotation (RFQ) and submit it. Your identity remains confidential throughout.',
      },
      {
        step: 'STEP 4',
        title: 'Receive Your Quote & Complete the Purchase',
        description:
          'Review the quote, confirm the order and arrange delivery with support from the Surplus Market team.',
      },
    ],
    rfqEyebrow: 'SELL WITH US',
    rfqHeadline: 'Find the Right Buyers for Your Books and Stationery Surplus',
    rfqDescription: (
      <>
        Find vetted buyers seeking to{' '}
        <Link href="/buy" className="text-[#34d399] font-semibold underline underline-offset-2 hover:text-emerald-200">
          buy surplus inventory
        </Link>{' '}
        across bulk stationery supplies and surplus books, or estimate holding costs with our{' '}
        <Link href="/inventory-calculator" className="text-[#34d399] font-semibold underline underline-offset-2 hover:text-emerald-200">
          inventory ageing calculator
        </Link>
        .
      </>
    ),
    rfqPrimaryCta: { label: 'Sell surplus stock', href: '/sell' },
    faqHeadline: 'FAQs – Books, Stationery & Office Supplies',
    faqSubtitle: (
      <>
        Explore how to buy or{' '}
        <Link href="/sell" className="text-[#0f7a61] font-semibold hover:underline">
          sell surplus stock
        </Link>
        , liquidation office supplies and school stationery wholesale.
      </>
    ),
    faqTopicLabel: 'stationery, books and office supplies',
    faqCoverageQuestion: 'What are books and stationery surplus products?',
    faqCoverageAnswer:
      'Books and stationery surplus products include excess, unsold or overstock inventory such as surplus office supplies, wholesale printing materials and wholesale school supplies. These products are often available in bulk for resale or liquidation.',
    customFaqItems: [
      {
        id: 'books-what',
        question: 'What are books and stationery surplus products?',
        answer:
          'Books and stationery surplus products include excess, unsold or overstock inventory such as surplus office supplies, wholesale printing materials and wholesale school supplies. These products are often available in bulk for resale or liquidation.',
      },
      {
        id: 'books-types',
        question: 'What types of stationery items can I sell on Surplus Market?',
        answer:
          'You can list notebooks, pens, markers, files, folders, adhesives, art kits, paper reams, and bulk stationery supplies. Many sellers also move stationery liquidation stock and unused office essentials such as labels, toner envelopes, and commercial paper stock.',
      },
      {
        id: 'books-bulk',
        question: 'Is it possible to buy excess books inventory in bulk?',
        answer:
          'Yes. Surplus Market connects buyers with suppliers offering surplus books in bulk, including educational books, reference materials, novels and other publications.',
      },
      {
        id: 'books-list',
        question: 'Can I list unused and overstocked stationery items on Surplus Market?',
        answer:
          'Yes. Businesses can list unused, excess and overstocked stationery products, including bulk office supplies, wholesale school supplies and other stationery inventory to connect with potential buyers.',
      },
      {
        id: 'books-buy',
        question: 'How can I purchase books and stationery surplus products on Surplus Market?',
        answer: (
          <p>
            Create an account or{' '}
            <Link href="/partnership" className="text-[#0f7a61] font-semibold hover:underline">
              become a partner
            </Link>{' '}
            on Surplus Market and explore available listings. Connect with verified suppliers offering bulk office supplies, books and stationery surplus, compare lots and proceed with the purchase.
          </p>
        ),
      },
      {
        id: 'books-connect',
        question: 'How can I connect with surplus books and stationery sellers?',
        answer:
          'Review active listings matching your wholesale school supplies or surplus print requirements and reach out directly through the platform to discuss lot availability, pricing, and fulfillment terms.',
      },
    ],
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
    rfqHeadline: `Looking for specific ${lowerTitle} stock?`,
    faqTopicLabel: lowerTitle,
    faqCoverageQuestion: `What kinds of ${lowerTitle} can I buy?`,
    faqCoverageAnswer: `The category covers ${
      cleanSubs.length > 0 ? `${cleanSubs.join(', ')} and related ` : ''
    }${lowerTitle} overstock and liquidation inventory. Stock is listed as single items or as wholesale lots and pallets.`,
  };
}

function buildCategoryFaqItems(editorial: CategoryEditorialContent): AccordionItemData[] {
  return [
    {
      id: 'coverage',
      question: editorial.faqCoverageQuestion,
      answer: editorial.faqCoverageAnswer,
    },
    {
      id: 'lots-vs-single',
      question: 'Can I buy full lots and pallets, or only single items?',
      answer:
        'Both are available. You can purchase individual units and smaller quantities directly from category listings, or enquire on full wholesale lots, cartons and manifested pallets for bulk pricing.',
    },
    {
      id: 'moq',
      question: 'Is there a minimum order quantity?',
      answer:
        'Minimum order quantities vary by listing. Each product and lot card clearly displays the MOQ and available stock quantity before you add items to your RFQ.',
    },
    {
      id: 'verification',
      question: 'How is the inventory verified?',
      answer:
        'Every listing is reviewed and approved by the Surplus Market team before going live, with product specifications, condition grading and manifest counts checked prior to quotation.',
    },
    {
      id: 'confidentiality',
      question: 'Will the seller see who I am?',
      answer:
        'No. Surplus Market operates as a confidential B2B trading platform — buyer and seller identities are never disclosed to each other throughout browsing, RFQ submission or order fulfillment.',
    },
  ];
}

export default function CategoryAboutSection({
  categorySlug,
  categoryTitle,
  subCategories,
}: CategoryAboutSectionProps) {
  const editorial = getCategoryEditorial(categorySlug, categoryTitle, subCategories);
  const categoryQuery = encodeURIComponent(categoryTitle);
  const faqItems = editorial.customFaqItems || buildCategoryFaqItems(editorial);
  const steps = editorial.steps || HOW_IT_WORKS_STEPS;
  const primaryCta = editorial.rfqPrimaryCta || {
    label: 'Browse inventory',
    href: `/browse?q=${categoryQuery}`,
  };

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
              {editorial.secondaryParagraph && <p>{editorial.secondaryParagraph}</p>}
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
          {steps.map((item) => (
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

    {/* Request For Quotation Banner */}
    <section
      aria-labelledby="rfq-category-cta-heading"
      className="w-full bg-white py-10 sm:py-14 lg:py-16 border-t border-gray-200/80"
    >
      <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
        <div className="bg-[#0d261a] text-white rounded-2xl sm:rounded-3xl p-7 sm:p-10 md:p-12 lg:p-14 shadow-md">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 lg:gap-10">
            <div className="max-w-xl">
              <span className="block text-[11px] sm:text-xs font-extrabold tracking-widest uppercase text-[#34d399] mb-2.5">
                {editorial.rfqEyebrow || 'REQUEST FOR QUOTATION'}
              </span>
              <h2
                id="rfq-category-cta-heading"
                className="!text-2xl sm:!text-3xl lg:!text-[32px] font-extrabold !text-white text-white tracking-tight leading-[1.15] mb-3"
              >
                {editorial.rfqHeadline}
              </h2>
              <p className="text-xs sm:text-sm text-emerald-50/80 leading-relaxed">
                {editorial.rfqDescription ||
                  'Add the lots you need to an RFQ and our team will come back with a quote. Your identity stays confidential throughout.'}
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
              <Link
                href={primaryCta.href}
                className="inline-flex items-center justify-center bg-white hover:bg-gray-100 text-[#0d261a] font-bold text-xs sm:text-sm px-6 py-3 rounded-lg shadow-xs transition-all whitespace-nowrap"
              >
                {primaryCta.label}
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center bg-transparent hover:bg-white/10 text-white border border-white/25 hover:border-white/50 font-bold text-xs sm:text-sm px-6 py-3 rounded-lg transition-all whitespace-nowrap"
              >
                Talk to our team
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* Category FAQ Section */}
    <section
      aria-labelledby="faq-category-heading"
      className="w-full bg-[#f8faf9] border-t border-gray-200/80 py-12 sm:py-16 lg:py-20"
    >
      <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Heading & Support Card */}
          <div className="lg:col-span-4">
            <span className="block text-[11px] sm:text-xs font-extrabold tracking-widest uppercase text-[#0f7a61] mb-2.5">
              FAQ
            </span>
            <h2
              id="faq-category-heading"
              className="!text-2xl sm:!text-3xl lg:!text-[34px] font-extrabold !text-[#0f172a] text-slate-900 tracking-tight leading-[1.15] mb-3"
            >
              {editorial.faqHeadline || 'Frequently asked questions'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
              {editorial.faqSubtitle ||
                `Answers to common questions about buying surplus ${editorial.faqTopicLabel}.`}
            </p>

            <div className="bg-white border border-gray-200/90 rounded-2xl p-5 sm:p-6 shadow-2xs">
              <h3 className="!text-sm sm:!text-base font-extrabold !text-[#0f172a] text-slate-900 mb-1.5">
                Still have questions?
              </h3>
              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed mb-4">
                Our team can help you find the right lot or source stock to your requirements.
              </p>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center bg-[#0f7a61] hover:bg-[#0c6651] text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-lg shadow-xs transition-all"
              >
                Contact us
              </Link>
            </div>
          </div>

          {/* Right Column: Existing Accordion Component */}
          <div className="lg:col-span-8">
            <Accordion items={faqItems} defaultOpenIndex={0} />
          </div>
        </div>
      </div>
    </section>
  </>
  );
}
