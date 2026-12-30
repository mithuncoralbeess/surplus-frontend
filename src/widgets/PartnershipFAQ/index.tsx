"use client";

import React from 'react';
import Accordion, { AccordionItemData } from '../../components/Accordion';

export const PARTNERSHIP_FAQ_SCHEMA_ITEMS = [
  {
    question: 'Who can partner with Surplus Market?',
    answer:
      'Referral partners, ESG partners, logistics providers and corporate enterprises can all propose a collaboration.',
  },
  {
    question: 'How do I apply?',
    answer:
      'Fill in the partnership enquiry form on this page, or email contact@surplusmarket.com.',
  },
  {
    question: 'How soon will I hear back?',
    answer: 'Our partnership desk reviews enquiries within 24 to 48 hours.',
  },
  {
    question: 'How do partners earn?',
    answer:
      'Commercials are tailored to the partnership and can include revenue sharing, finder fees or service contracts.',
  },
  {
    question: 'Which regions do you cover?',
    answer: 'We cover the GCC, MENA and international markets.',
  },
];

const PARTNERSHIP_FAQ_ITEMS: AccordionItemData[] = [
  {
    id: 'who-can-partner',
    question: 'Who can partner with Surplus Market?',
    answer:
      'Referral partners, ESG partners, logistics providers and corporate enterprises can all propose a collaboration.',
  },
  {
    id: 'how-to-apply',
    question: 'How do I apply?',
    answer: (
      <p>
        Fill in the partnership enquiry form on this page, or email{' '}
        <a
          href="mailto:contact@surplusmarket.com"
          className="text-[#0f7a61] font-semibold hover:underline"
        >
          contact@surplusmarket.com
        </a>
        .
      </p>
    ),
  },
  {
    id: 'response-time',
    question: 'How soon will I hear back?',
    answer: 'Our partnership desk reviews enquiries within 24 to 48 hours.',
  },
  {
    id: 'how-partners-earn',
    question: 'How do partners earn?',
    answer:
      'Commercials are tailored to the partnership and can include revenue sharing, finder fees or service contracts.',
  },
  {
    id: 'regions',
    question: 'Which regions do you cover?',
    answer: 'We cover the GCC, MENA and international markets.',
  },
];

export default function PartnershipFAQ() {
  return (
    <section
      aria-labelledby="partnership-faq-heading"
      className="w-full bg-[#f8faf9] border-t border-gray-200/80 py-12 sm:py-16"
    >
      <div className="container mx-auto px-4 lg:px-8 max-w-4xl">
        <div className="mb-6 sm:mb-8">
          <h2
            id="partnership-faq-heading"
            className="!text-2xl sm:!text-3xl font-extrabold !text-[#0f172a] text-slate-900 tracking-tight leading-[1.2] mb-2"
          >
            Partnership questions, answered
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            What to know before you send your enquiry.
          </p>
        </div>

        <Accordion items={PARTNERSHIP_FAQ_ITEMS} defaultOpenIndex={0} />
      </div>
    </section>
  );
}
