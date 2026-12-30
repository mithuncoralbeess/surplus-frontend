"use client";

import React from 'react';
import { motion, Variants } from '../../lib/motion';
import { UserPlus, Leaf, Truck, CircleDollarSign } from 'lucide-react';

const BENEFITS = [
  {
    category: "Revenue Share",
    icon: UserPlus,
    title: "Referral Partners",
    description: "Connect us with businesses and earn from successful referrals.",
  },
  {
    category: "Sustainability",
    icon: Leaf,
    title: "ESG Partners",
    description: "Help businesses turn surplus into measurable ESG impact.",
  },
  {
    category: "Fulfillment",
    icon: Truck,
    title: "Logistics Partners",
    description: "Support seamless movement, storage, and fulfilment of inventory.",
  },
  {
    category: "Value Recovery",
    icon: CircleDollarSign,
    title: "Liquidation Partners",
    description: "Help businesses unlock value from surplus inventory.",
  },
];

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: "easeOut" },
  },
};

const PartnershipValueProps = () => {
  return (
    <section className="w-full py-10 md:py-14 bg-[#f8fafc] border-b border-gray-200/60">
      <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mb-7 sm:mb-8"
        >
          <span className="block text-[11px] font-bold text-[#0a5c48] tracking-[0.08em] uppercase mb-1.5">
            PARTNERSHIP OPPORTUNITIES
          </span>
          <h2 className="!text-2xl sm:!text-[28px] lg:!text-[30px] font-bold !text-[#0f172a] tracking-tight leading-snug mb-2">
            Our Collaboration Models
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed max-w-3xl">
            Explore the different ways we partner with businesses to create mutual value and scale operations across the surplus ecosystem.
          </p>
        </motion.div>

        {/* 4-Column Horizontal Cards Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {BENEFITS.map((benefit) => {
            const Icon = benefit.icon;
            return (
              <motion.div
                key={benefit.title}
                variants={itemVariants}
                className="group p-5 rounded-xl border border-gray-200/90 bg-white hover:border-[#0a5c48]/35 hover:shadow-sm transition-all duration-200 flex items-start gap-3.5 h-full"
              >
                <Icon
                  className="w-6 h-6 text-[#0a5c48] shrink-0 mt-0.5 transition-transform duration-200 group-hover:scale-105"
                  strokeWidth={1.9}
                />
                <div className="min-w-0">
                  <span className="block text-[11px] font-medium text-slate-500 leading-tight mb-0.5">
                    {benefit.category}
                  </span>
                  <h3 className="!text-[15px] font-bold !text-[#0f172a] leading-snug mb-1.5">
                    {benefit.title}
                  </h3>
                  <p className="text-[12.5px] sm:text-[13px] text-slate-500 leading-relaxed">
                    {benefit.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
};

export default PartnershipValueProps;
