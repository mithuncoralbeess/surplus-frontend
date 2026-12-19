export interface SellFaqItem {
  id: string;
  question: string;
  answer: string;
}

export const SELL_FAQS: SellFaqItem[] = [
  {
    id: 'how-to-sell',
    question: "How can I sell my excess or surplus inventory through Surplus Market?",
    answer:
      "Register as a seller, upload your inventory details, and submit your listing. Once our AI enrichment and compliance review are complete, your listing goes live.",
  },
  {
    id: 'what-types',
    question: "What types of surplus inventory can I list on Surplus Market?",
    answer:
      "You can list overstock, production overruns, raw materials, spare parts, electronics, construction hardware, apparel, packaging, machinery, and other commercial or industrial goods, subject to verification.",
  },
  {
    id: 'upfront-fees',
    question: "Are there any upfront fees or charges for listing surplus stock?",
    answer:
      "No. Registration as a seller and listing excess inventory on Surplus Market is free. No upfront fee or listing charges involved.",
  },
  {
    id: 'brand-protection',
    question: "Will my company name, brand or identity be disclosed to buyers?",
    answer:
      "No. Surplus Market is private by design. Your company name and brand identity are never disclosed on the marketplace. This allows you to liquidate excess inventory discreetly.",
  },
  {
    id: 'ai-verification',
    question: "How does the inventory listing and AI-powered verification process work?",
    answer:
      "Upload product details through photos, videos, spreadsheets, or ERP feeds. Our AI enrichment engine automatically generates standardized titles, categories, condition grades, and ESG estimates. Our compliance team then reviews the manifest and condition details and once approved, your listings go live in 24 hours.",
  },
  {
    id: 'bulk-upload',
    question: "Can I upload multiple products or bulk inventory using a spreadsheet?",
    answer:
      "Yes. Whether you are listing a single SKU or thousands of items across multiple pallets, you can upload your inventory in bulk using an excel or CSV manifest or connect directly via ERP feed.",
  },
  {
    id: 'negotiations-logistics',
    question: "Who handles buyer negotiations, shipping and delivery of surplus inventory?",
    answer:
      "Our deal desk and operations team handle the heavy lifting, managing buyer screening, price negotiations, freight coordination, and delivery logistics, while you track progress through your seller dashboard.",
  },
  {
    id: 'payment-timing',
    question: "How and when will I receive payment after selling my inventory?",
    answer:
      "We secure payment from the buyer into escrow before your stock is dispatched. Once delivery and manifest verification are confirmed, the funds are released and settled directly into your registered corporate bank account.",
  },
  {
    id: 'payment-methods-fees',
    question: "What payment methods are available for sellers, and are there any payment processing fees?",
    answer:
      "Seller payouts are sent directly to your verified corporate bank account via local bank transfer or international wire (SWIFT), depending on your region. Listing your inventory is completely free and any other transaction charges are clearly outlined in your settlement terms before dispatch.",
  },
];
