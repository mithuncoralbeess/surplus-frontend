import React from 'react';

export default function CategoryLoading() {
  return (
    <main className="flex min-h-screen flex-col items-center w-full animate-pulse">
      <div className="w-full min-h-[260px] sm:min-h-[300px] bg-[#0a1e17] flex items-center">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl space-y-4">
          <div className="h-3.5 w-44 bg-white/15 rounded" />
          <div className="h-10 w-80 max-w-full bg-white/20 rounded-xl" />
          <div className="h-4 w-96 max-w-full bg-white/15 rounded" />
        </div>
      </div>

      <div className="w-full bg-[#f8faf9] py-10 lg:py-16">
        <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-xs">
                <div className="aspect-[3/2] bg-gray-200" />
                <div className="p-4 space-y-3">
                  <div className="h-3 bg-gray-200 rounded w-20" />
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                  <div className="h-6 bg-gray-200 rounded w-1/3" />
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <div className="h-9 bg-gray-200 rounded-xl" />
                    <div className="h-9 bg-gray-200 rounded-xl" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
