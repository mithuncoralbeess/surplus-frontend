import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getWebinar, webinars } from "../../../data/webinars";

const PROSE =
  "[&_a]:font-medium [&_a]:text-[#0a5c48] [&_a]:underline [&_h2]:mt-8 [&_h2]:!text-xl [&_h2]:font-bold [&_h2]:!text-[#0e241e] sm:[&_h2]:!text-2xl [&_h3]:mt-6 [&_h3]:!text-lg [&_h3]:font-semibold [&_h3]:!text-[#0e241e] [&_p]:mt-4 [&_p]:text-[15px] [&_p]:leading-relaxed [&_p]:text-gray-600 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6 [&_li]:text-[15px] [&_li]:leading-relaxed [&_li]:text-gray-600 [&_strong]:text-[#0e241e]";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return webinars.map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const w = getWebinar(slug);
  const title = w ? `${w.title} | Surplus Market Webinar` : "Webinar | Surplus Market";
  const desc = w?.description ?? "Surplus Market webinar.";
  const canonical = `https://www.surplusmarket.com/webinar/${slug}`;

  return {
    title,
    description: desc,
    alternates: {
      canonical,
    },
    openGraph: {
      title,
      description: desc,
      url: canonical,
      type: "video.other",
      siteName: "Surplus Market",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: desc,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function WebinarDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const w = getWebinar(slug);

  if (!w) {
    notFound();
  }

  const videoJsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: w.title,
    description: w.description,
    thumbnailUrl: w.image,
    uploadDate: "2024-01-01",
    publisher: {
      "@type": "Organization",
      name: "Surplus Market",
      url: "https://www.surplusmarket.com",
      logo: "https://www.surplusmarket.com/sm-icon.png",
    },
  };

  return (
    <main className="min-h-screen bg-[#fafaf7]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(videoJsonLd) }}
      />
      <article className="bg-[#fafaf7]">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
          <Link
            href="/webinars"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0a5c48] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> All webinars
          </Link>
          <div className="mt-6">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0a5c48]">
              Webinar
            </span>
            <h1 className="mt-2 !text-2xl font-bold tracking-tight !text-[#0e241e] sm:!text-4xl">
              {w.title}
            </h1>
          </div>
          <img
            src={w.image}
            alt={w.title}
            className="mt-6 aspect-[16/9] w-full rounded-2xl object-cover"
          />
          <div className={`mt-8 ${PROSE}`} dangerouslySetInnerHTML={{ __html: w.html }} />
          <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-sm font-semibold text-[#0e241e]">Interested in this webinar?</p>
            <p className="mt-1 text-sm text-gray-600">
              Contact our team to register or request the recording.
            </p>
            <a
              href="https://wa.me/97430269988"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center justify-center rounded-full bg-[#0a5c48] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0a5c48]/90"
            >
              Contact on WhatsApp
            </a>
          </div>
        </div>
      </article>
    </main>
  );
}
