import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PlayCircle, ArrowRight } from "lucide-react";
import { webinars } from "../../data/webinars";

const TITLE = "Webinars on Surplus Inventory Management & Procurement | Surplus Market";
const DESC =
  "Connect with verified global buyers and sellers of surplus inventory to unlock savings, maximize revenue and reduce waste.";
const CANONICAL = "https://www.surplusmarket.com/webinars";

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  alternates: {
    canonical: CANONICAL,
  },
  openGraph: {
    title: TITLE,
    description: DESC,
    url: CANONICAL,
    type: "website",
    siteName: "Surplus Market",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESC,
  },
  robots: {
    index: true,
    follow: true,
  },
};

const collectionPageJsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: TITLE,
  description: DESC,
  url: CANONICAL,
  isPartOf: {
    "@type": "WebSite",
    name: "Surplus Market",
    url: "https://www.surplusmarket.com",
  },
};

export default function WebinarsPage() {
  return (
    <main className="min-h-screen bg-[#fafaf7]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionPageJsonLd) }}
      />

      <section
        className="relative isolate overflow-hidden border-b border-[#0a5c48]/20 text-white"
        style={{
          background:
            "radial-gradient(110% 90% at 100% 0%, rgba(15,110,86,0.35) 0%, rgba(15,110,86,0) 55%), radial-gradient(90% 70% at 0% 100%, rgba(239,159,39,0.14) 0%, rgba(239,159,39,0) 60%), linear-gradient(160deg, #0b1512 0%, #0f1d18 45%, #08110e 100%)",
        }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "34px 34px",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-10 text-center sm:px-6 sm:py-14 lg:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#e1f5ee] sm:text-xs">
            Resources
          </p>
          <h1 className="mt-2 !text-2xl font-bold tracking-tight !text-white sm:!text-4xl">
            Webinars
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-white/70 sm:text-base">
            Explore webinars that explain how Surplus Market works, best practices for buyers and
            sellers, and insights into the surplus industry.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
        <h2 className="!text-xl font-bold tracking-tight !text-[#0e241e] sm:!text-2xl">
          In-Depth Webinars on Surplus Buying &amp; Selling
        </h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {webinars.map((w) => (
            <Link
              key={w.slug}
              href={`/webinar/${w.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-gray-100">
                <img
                  src={w.image}
                  alt={w.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute inset-0 flex items-center justify-center">
                  <PlayCircle className="h-12 w-12 text-white/90 drop-shadow" />
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="!text-lg font-bold leading-snug !text-[#0e241e] transition-colors group-hover:!text-[#0a5c48]">
                  {w.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-600">{w.description}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#0a5c48]">
                  View webinar <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
