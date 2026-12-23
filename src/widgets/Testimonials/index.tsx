"use client";

import React from 'react';
import TestimonialCard from '../../components/TestimonialCard';
import { motion } from '../../lib/motion';

const TESTIMONIALS = [
  {
    id: 1,
    quote: "Try it to believe it. I moved outdated electronics easily thanks to Surplus Market. Mazin's team set us up with a streamlined process, and we know exactly where to go now when inventory piles up. It's like the Amazon for everything surplus.",
    name: "Rohit Sharma",
    role: "Inventory Manager",
    company: "TechRecycle, India",
  },
  {
    id: 2,
    quote: "We had a surplus of construction raw materials adding to our overhead. Surplus Market connected us with buyers faster than other channels. The account manager's support at literally every step made a huge difference. I totally recommend it.",
    name: "Ali Hussain",
    role: "Operations Director",
    company: "Crescent Construction, Dubai",
  },
  {
    id: 3,
    quote: "I have a small interior design business, and Surplus Market is now the first place I check for unique materials at unbeatable prices. I always look here before going to wholesalers. You can find amazing deals that I'd normally pay double for elsewhere.",
    name: "Zahra Al-Farsi",
    role: "Founder",
    company: "ZAF Interiors, Oman",
  },
];

const Testimonials = () => {
  return (
    <section className="w-full bg-[#f8fcf9] py-16 md:py-20 border-b border-gray-100 relative overflow-hidden">

      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none" aria-hidden="true">
        <div
          className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(10, 92, 72, 0.06) 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-[20%] -right-[10%] w-[50%] h-[50%] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(20, 184, 117, 0.06) 0%, transparent 70%)' }}
        />
      </div>

      <div className="container mx-auto px-4 lg:px-8 max-w-7xl relative z-10">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="text-center max-w-3xl mx-auto mb-12"
        >
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-1.5 h-1.5 rounded-full bg-primary"></div>
            <span className="text-[11px] font-bold text-primary tracking-widest uppercase">
              Our Testimonial
            </span>
            <div className="w-1.5 h-1.5 rounded-full bg-primary"></div>
          </div>
          <h2 className="text-3xl md:text-4xl font-extrabold !text-black text-black tracking-tight mb-4">
            See how businesses are <span className="text-[#185545]">growing with us.</span>
          </h2>
          <p className="text-[16px] text-gray-600">
            See how top buyers and sellers are optimizing their inventory and recovering value through our intelligent platform.
          </p>
        </motion.div>

        {/* Testimonials Grid */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((testimonial) => (
              <div key={testimonial.id} className="h-full">
                <TestimonialCard {...testimonial} />
              </div>
            ))}
          </div>
        </motion.div>

      </div>
    </section>
  );
};

export default Testimonials;
