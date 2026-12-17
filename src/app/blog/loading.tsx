import React from 'react';

export default function BlogLoading() {
  return (
    <main className="min-h-screen bg-gray-50/50 animate-pulse">
      <div className="w-full min-h-[240px] bg-[#0a1e17] flex items-center">
        <div className="container mx-auto px-4 max-w-7xl space-y-4">
          <div className="h-10 w-64 bg-white/20 rounded-xl" />
          <div className="h-4 w-96 max-w-full bg-white/15 rounded" />
        </div>
      </div>

      <div className="container mx-auto px-4 lg:px-8 max-w-7xl py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-xs">
              <div className="aspect-[16/10] bg-gray-200" />
              <div className="p-5 space-y-3">
                <div className="h-3 bg-gray-200 rounded w-24" />
                <div className="h-5 bg-gray-200 rounded w-4/5" />
                <div className="h-3.5 bg-gray-200 rounded w-full" />
                <div className="h-3.5 bg-gray-200 rounded w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
