import React from 'react';
import Link from 'next/link';
import { Flame, ArrowRight } from 'lucide-react';

const PromoBanner = () => {
  return (
    <section className="w-full py-12 bg-white">
      <div className="container mx-auto max-w-7xl">
        <div
          className="w-full rounded-[2rem] p-6 sm:p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 md:gap-8 bg-gradient-to-r from-[#ffb861] to-[#ffaa41]"
        >

          {/* Left Side Content */}
          <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-6 w-full flex-1 min-w-0">

            {/* Icon */}
            <div className="flex-shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/30 flex items-center justify-center">
              <Flame className="w-5 h-5 sm:w-6 sm:h-6 text-gray-900" />
            </div>

            {/* Text Content */}
            <div className="flex flex-col min-w-0 flex-1">

              {/* Badge / Subheading */}
              <div className="flex items-center gap-2 mb-2">
                <div className="w-1.5 h-1.5 rounded-full bg-gray-900"></div>
                <span className="text-[11px] font-bold text-gray-900 tracking-wider uppercase">
                  Top Surplus Wholesale & Overstock Deals
                </span>
              </div>

              {/* Heading */}
              <div role="heading" aria-level={2} className="text-xl sm:text-2xl md:text-3xl font-bold !text-black text-black mb-2 sm:mb-3 tracking-tight leading-tight">
                Top Surplus Wholesale & Overstock Deals – Save Up to 80%
              </div>

              {/* Paragraph */}
              <p className="text-sm sm:text-[15px] text-gray-800/80 max-w-2xl leading-relaxed">
                Explore branded surplus, wholesale goods, and excess inventory for sale at unbeatable wholesale prices.
              </p>
            </div>
          </div>

          {/* Right Side Button */}
          <div className="flex-shrink-0 w-full sm:w-auto">
            <Link
              href="/browse"
              className="w-full sm:w-auto justify-center bg-[#051d14] hover:bg-[#082e20] text-white px-6 py-3.5 rounded-full font-medium text-[15px] transition-colors flex items-center gap-2 shadow-lg shadow-black/10 cursor-pointer"
            >
              Shop the sale
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

        </div>
      </div>
    </section>
  );
};

export default PromoBanner;
