import React from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight } from 'lucide-react';

const SellerPromoBanner = () => {
  return (
    <section className="w-full py-12 bg-white">
      <div className="container mx-auto max-w-7xl">
        <div
          className="w-full rounded-[2rem] p-6 sm:p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 md:gap-8 bg-gradient-to-r from-[#0d2a1f] to-[#1a5b42]"
        >

          {/* Left Side Content */}
          <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-6 w-full flex-1 min-w-0">

            {/* Icon */}
            <div className="flex-shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/10 flex items-center justify-center">
              <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>

            {/* Text Content */}
            <div className="flex flex-col min-w-0 flex-1">

              {/* Badge / Subheading */}
              <div className="flex items-center gap-2 mb-2">
                <div className="w-1.5 h-1.5 rounded-full bg-[#ff9933]"></div>
                <span className="text-[11px] font-bold text-[#ff9933] tracking-widest uppercase">
                  Sellers
                </span>
              </div>

              {/* Heading */}
              <div role="heading" aria-level={2} className="text-xl sm:text-2xl md:text-[26px] lg:text-[28px] font-bold !text-white text-white mb-2 sm:mb-3 tracking-tight leading-snug">
                Ready to Recover Value from Your Excess Inventory?
              </div>

              {/* Paragraph */}
              <p className="text-sm sm:text-[15px] text-gray-300 max-w-2xl leading-relaxed">
                List surplus inventory in minutes. Our deal desk handles buyer contact, pricing, logistics, and payment - you stay anonymous.
              </p>
            </div>
          </div>

          {/* Right Side Button */}
          <div className="flex-shrink-0 w-full sm:w-auto md:w-auto">
            <Link
              href="/sell"
              className="w-full sm:w-auto bg-[#ff9933] hover:bg-[#e68a2e] text-[#051d14] px-6 sm:px-7 py-3.5 rounded-full font-bold text-[15px] transition-colors flex items-center justify-center gap-2 shadow-lg shadow-black/10 cursor-pointer"
            >
              Sell excess stock
              <ArrowRight className="w-4.5 h-4.5" />
            </Link>
          </div>

        </div>
      </div>
    </section>
  );
};

export default SellerPromoBanner;
