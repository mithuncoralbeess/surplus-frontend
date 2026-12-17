import React from 'react';

export default function BrowseLoading() {
  return (
    <div className="w-full flex flex-col min-h-screen bg-[#f8fafc] animate-pulse">
      <div className="w-full bg-[#0a1e17] py-12">
        <div className="container max-w-4xl mx-auto px-4 space-y-4">
          <div className="h-8 w-72 bg-white/20 rounded-xl mx-auto" />
          <div className="h-12 w-full bg-white/15 rounded-full" />
        </div>
      </div>

      <div className="container max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-xs">
              <div className="aspect-[3/2] bg-gray-200" />
              <div className="p-4 space-y-3">
                <div className="h-3 bg-gray-200 rounded w-20" />
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                <div className="h-6 bg-gray-200 rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
