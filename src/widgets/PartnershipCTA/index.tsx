"use client";

import React from 'react';
import { motion } from '../../lib/motion';
import Link from 'next/link';

const PartnershipCTA = () => {
  return (
    <section className="w-full py-12 md:py-20 relative overflow-hidden">
      <div className="container mx-auto px-4 lg:px-8 max-w-5xl relative z-10">
        
        <motion.div 
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="bg-[#0a1e17] rounded-2xl sm:rounded-[2.5rem] p-6 sm:p-10 md:p-16 text-center relative overflow-hidden"
        >
          {/* Background Elements */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/20 blur-[100px] rounded-full pointer-events-none transform translate-x-1/3 -translate-y-1/3"></div>
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-accent/10 blur-[80px] rounded-full pointer-events-none transform -translate-x-1/3 translate-y-1/3"></div>

          <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center">
            <div role="heading" aria-level={2} className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-4 sm:mb-6 leading-tight">
              Ready to grow together?
            </div>
            
            <p className="text-sm sm:text-base md:text-lg text-white/70 mb-6 sm:mb-10 leading-relaxed max-w-2xl">
              Join our network of elite partners and unlock new opportunities for your business. Let's discuss how we can integrate and create mutual value.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full">
              <Link
                href="/contact?type=partnership"
                className="w-full sm:w-auto bg-white text-[#0a1e17] hover:bg-gray-50 px-8 py-3.5 sm:py-4 rounded-full font-bold text-sm sm:text-[15px] transition-all flex items-center justify-center"
              >
                Become a Partner
              </Link>
            </div>
          </div>
        </motion.div>

      </div>
    </section>
  );
};

export default PartnershipCTA;
