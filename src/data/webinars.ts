// Static webinar content. Front-end only.
export type Webinar = {
  slug: string;
  title: string;
  description: string;
  image: string;
  html: string;
};

export const webinars: Webinar[] = [
  {
    slug: "turn-excess-inventory-into-working-capital",
    title: "Turn Excess Inventory into Working Capital",
    description:
      "Learn how to monetize surplus inventory and convert it into working capital through B2B platforms.",
    image: "/blog-images/Webinar.png",
    html: `<p>This live webinar will help manufacturers, distributors, retailers, and warehouse managers understand how to unlock trapped capital from excess, slow-moving, and overstock inventory. Learn practical approaches to inventory liquidation, secondary markets, and more.</p>
<h2>Key Topics Covered</h2>
<ul>
<li>Impact of excess and dead inventory on cash flow and balance sheets</li>
<li>Methods for monetizing surplus, obsolete, and overstock items</li>
<li>Decision-making between liquidation and redistribution strategies</li>
<li>How B2B surplus platforms connect buyers and sellers</li>
<li>Real-world case studies demonstrating inventory-to-revenue conversion</li>
</ul>
<h2>About Surplus Market</h2>
<p>Surplus Market operates a B2B platform connecting organizations seeking to liquidate excess inventory with potential buyers. The service emphasizes transforming surplus materials into working capital while supporting sustainability objectives through inventory reuse rather than disposal.</p>
<p><strong>Contact:</strong> Phone: +974 3026 9988 · Email: sales@surplusmarket.com · WhatsApp available for instant response.</p>`,
  },
];

export function getWebinar(slug: string): Webinar | undefined {
  return webinars.find((w) => w.slug === slug);
}
