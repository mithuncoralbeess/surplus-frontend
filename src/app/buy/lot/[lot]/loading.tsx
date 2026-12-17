import React from 'react';

export default function LotDetailLoading() {
  return (
    <main className="w-full min-h-screen bg-[#fcfbf7] pb-16 sm:pb-24 pt-4 sm:pt-6 animate-pulse">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 max-w-[1550px]">
        <div className="mb-4 sm:mb-6 flex items-center gap-2">
          <div className="h-3.5 bg-gray-200 rounded w-12" />
          <div className="h-3.5 bg-gray-200 rounded w-10" />
          <div className="h-3.5 bg-gray-200 rounded w-16" />
          <div className="h-3.5 bg-gray-200 rounded w-44" />
        </div>

        <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/90 shadow-sm p-4 sm:p-6 lg:p-8 xl:p-10 mb-8 sm:mb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-6 space-y-4">
              <div className="aspect-[4/3] w-full bg-gray-200 rounded-xl sm:rounded-2xl" />
              <div className="flex gap-2">
                <div className="w-16 h-16 bg-gray-200 rounded-lg" />
                <div className="w-16 h-16 bg-gray-200 rounded-lg" />
                <div className="w-16 h-16 bg-gray-200 rounded-lg" />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <div className="flex gap-2">
                <div className="h-6 w-28 bg-emerald-100/70 rounded-md" />
                <div className="h-6 w-24 bg-gray-200 rounded-md" />
              </div>
              <div className="h-9 w-4/5 bg-gray-200 rounded-xl" />
              <div className="h-4 w-1/2 bg-gray-200 rounded" />

              <div className="grid grid-cols-3 gap-3">
                <div className="h-20 bg-gray-100 rounded-2xl" />
                <div className="h-20 bg-gray-100 rounded-2xl" />
                <div className="h-20 bg-gray-100 rounded-2xl" />
              </div>

              <div className="bg-gray-100 p-6 rounded-2xl h-24" />
              <div className="h-12 sm:h-14 bg-emerald-100/80 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
