import React from 'react';
import { Metadata } from 'next';
import CommonBanner from '../../widgets/CommonBanner';
import { BreadcrumbJsonLd } from '../../components/StructuredData';
import { Calendar, Clock, Video, Users, PlayCircle, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'B2B Webinars & Industry Masterclasses | Surplus Market',
  description: 'Join industry experts, liquidation specialists, and supply chain executives in live masterclasses exploring inventory recovery, circular economy, and GCC secondary market trade.',
  alternates: {
    canonical: 'https://www.surplusmarket.com/webinars',
  },
};

const UPCOMING_WEBINARS = [
  {
    id: 1,
    title: 'Strategies for Depreciated Inventory Recovery in 2026',
    date: 'Dec 15, 2026',
    time: '3:00 PM GST (Dubai Time)',
    duration: '45 mins',
    speaker: 'Surplus Market Strategy Desk',
    role: 'Supply Chain & Valuation Specialist',
    description: 'Learn modern liquidation valuation metrics, multi-channel liquidation pathways, and how leading GCC enterprises turn idle inventory into liquid working capital.',
    tag: 'Live Masterclass',
    badge: 'Upcoming',
  },
  {
    id: 2,
    title: 'Cross-Border B2B Liquidation Logistics & Customs in MENA',
    date: 'Jan 12, 2027',
    time: '2:00 PM GST (Dubai Time)',
    duration: '50 mins',
    speaker: 'Logistics Operations Team',
    role: 'Freight & Trade Compliance Lead',
    description: 'A deep-dive into duty exemptions, bonded warehouse transfers, palletized freight consolidation, and regulatory best practices across UAE, Saudi Arabia, Qatar, and India.',
    tag: 'Trade Compliance',
    badge: 'Upcoming',
  },
  {
    id: 3,
    title: 'Circular Supply Chains & ESG Reporting on Secondary Lots',
    date: 'Jan 28, 2027',
    time: '4:00 PM GST (Dubai Time)',
    duration: '45 mins',
    speaker: 'Sustainability Advisory Desk',
    role: 'ESG & Circular Economy Lead',
    description: 'Discover how re-selling surplus inventory prevents Scope 3 emissions, contributes to UN SDGs, and provides auditable waste-diversion documentation for annual CSR reports.',
    tag: 'ESG & Sustainability',
    badge: 'Upcoming',
  },
];

const ON_DEMAND_RECORDINGS = [
  {
    id: 101,
    title: 'Valuation Benchmarks for Aged Electronics & Industrial Assets',
    duration: '38 mins',
    views: '1,420 views',
    category: 'Asset Valuation',
    description: 'Step-by-step methodologies to compute fair liquidation value against MSRP and wholesale market depth.',
  },
  {
    id: 102,
    title: 'Wholesale Bidding vs Buy-It-Now: Procurement Optimizations',
    duration: '42 mins',
    views: '2,180 views',
    category: 'Procurement Strategy',
    description: 'How professional volume buyers structure bids and manage cash cycles in competitive lot markets.',
  },
  {
    id: 103,
    title: 'Preventing Channel Conflict When Liquidating Branded Goods',
    duration: '35 mins',
    views: '1,890 views',
    category: 'Brand Protection',
    description: 'Discreet sales frameworks, geographic exclusion fencing, and de-branding protocols for corporate enterprises.',
  },
];

export default function WebinarsPage() {
  return (
    <main className="min-h-screen bg-gray-50/50">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/' },
          { name: 'Webinars', url: '/webinars' },
        ]}
      />

      <CommonBanner
        title="Live Webinars & Executive Masterclasses"
        subtitle="Practical perspectives on inventory recovery, circular supply chains, secondary market valuation, and cross-border B2B trade intelligence."
        align="center"
        image="https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=2000&q=80"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Webinars' }
        ]}
      />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl py-12 sm:py-16">
        
        {/* Section 1: Upcoming Live Sessions */}
        <div className="mb-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-50 text-[#0a5c48] mb-2 border border-emerald-200">
                <Sparkles className="w-3.5 h-3.5" /> Interactive Sessions
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold !text-black text-black tracking-tight">
                Upcoming Live Masterclasses
              </h2>
            </div>
            <p className="text-sm text-gray-500 max-w-md">
              Complimentary, interactive live webinars featuring Q&amp;A sessions with seasoned industry directors and surplus brokers.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
            {UPCOMING_WEBINARS.map((w) => (
              <div
                key={w.id}
                className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden p-6 group"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0a5c48] bg-emerald-50 px-2.5 py-1 rounded-md">
                      {w.tag}
                    </span>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-100/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> {w.badge}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold !text-black text-black leading-snug mb-3 group-hover:!text-[#0a5c48] transition-colors">
                    {w.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mb-5">
                    {w.description}
                  </p>

                  <div className="space-y-2 pt-4 border-t border-gray-100 text-xs text-gray-500">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#0a5c48]" />
                      <span className="font-medium text-gray-800">{w.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#0a5c48]" />
                      <span>{w.time} ({w.duration})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#0a5c48]" />
                      <span>{w.speaker} &bull; <span className="text-gray-400">{w.role}</span></span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-gray-100">
                  <Link
                    href="/contact"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#0a5c48] hover:bg-[#084939] text-white text-xs sm:text-sm font-bold rounded-xl transition-colors shadow-sm"
                  >
                    <span>Register Free Seat</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 2: On-Demand Replays */}
        <div className="mb-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-gray-100 text-gray-700 mb-2">
                <Video className="w-3.5 h-3.5 text-[#0a5c48]" /> Knowledge Library
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold !text-black text-black tracking-tight">
                On-Demand Masterclass Replays
              </h2>
            </div>
            <p className="text-sm text-gray-500 max-w-md">
              Watch past executive briefings and deep-dives on your schedule with accompanying slides and framework cheat sheets.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ON_DEMAND_RECORDINGS.map((rec) => (
              <div
                key={rec.id}
                className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-gray-400 mb-3">
                    <span className="font-bold text-[#0a5c48] uppercase tracking-wider text-[11px]">
                      {rec.category}
                    </span>
                    <span>{rec.duration}</span>
                  </div>

                  <h3 className="text-base font-bold !text-black text-black leading-snug mb-2 hover:!text-[#0a5c48] transition-colors">
                    {rec.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mb-4">
                    {rec.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-xs text-gray-400 font-medium">{rec.views}</span>
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0a5c48] hover:underline"
                  >
                    <PlayCircle className="w-4 h-4" /> Watch Replay
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Propose a Webinar or Guest Speaker CTA */}
        <div className="bg-[#0a1e17] rounded-3xl p-8 sm:p-12 text-white relative overflow-hidden shadow-xl">
          <div className="max-w-2xl mx-auto text-center relative z-10 space-y-4">
            <span className="inline-flex items-center gap-2 bg-white/10 px-3.5 py-1 rounded-full text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Co-Host With Surplus Market
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold !text-white text-white">
              Have an Industry Case Study or Sourcing Topic to Present?
            </h3>
            <p className="text-white/70 text-sm sm:text-base leading-relaxed">
              We collaborate with enterprise logistics providers, liquidators, retailers, and ESG researchers across GCC and international hubs to share actionable operational insights.
            </p>
            <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/partnership"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#0a5c48] hover:bg-[#0c6651] text-white text-sm font-bold rounded-xl transition-colors shadow-sm"
              >
                <span>Propose a Collaboration</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/blog"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold rounded-xl transition-colors border border-white/20"
              >
                <span>Read Market Articles</span>
              </Link>
            </div>
          </div>
        </div>

      </div>
    </main>
  );
}
