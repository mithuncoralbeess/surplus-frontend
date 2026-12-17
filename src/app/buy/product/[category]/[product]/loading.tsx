import React from 'react';

export default function ProductDetailLoading() {
  return (
    <main className="w-full min-h-screen bg-[#fcfbf7] pb-16 sm:pb-24 pt-4 sm:pt-6 animate-pulse">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        {/* Breadcrumbs Skeleton */}
        <div className="mb-4 sm:mb-6 flex items-center gap-2">
          <div className="h-3.5 bg-gray-200 rounded w-12" />
          <div className="h-3.5 bg-gray-200 rounded w-10" />
          <div className="h-3.5 bg-gray-200 rounded w-20" />
          <div className="h-3.5 bg-gray-200 rounded w-40" />
        </div>

        {/* Product Hero Card Skeleton */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/90 shadow-sm p-4 sm:p-6 lg:p-8 mb-8 sm:mb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-start">
            {/* Left Column: Image Gallery */}
            <div className="lg:col-span-6 space-y-4">
              <div className="aspect-[4/3] w-full bg-gray-200 rounded-xl sm:rounded-2xl" />
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-200 rounded-xl shrink-0" />
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-200 rounded-xl shrink-0" />
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-200 rounded-xl shrink-0" />
              </div>
              <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-3 border-t border-gray-100">
                <div className="h-16 bg-gray-100 rounded-xl" />
                <div className="h-16 bg-gray-100 rounded-xl" />
                <div className="h-16 bg-gray-100 rounded-xl" />
              </div>
            </div>

            {/* Right Column: Title, Price, Quantity, Actions */}
            <div className="lg:col-span-6 space-y-5">
              <div>
                <div className="flex gap-2 mb-3">
                  <div className="h-6 w-28 bg-emerald-100/70 rounded-md" />
                  <div className="h-6 w-24 bg-gray-200 rounded-md" />
                </div>
                <div className="h-8 w-4/5 bg-gray-200 rounded-lg mb-2" />
                <div className="h-8 w-3/5 bg-gray-200 rounded-lg mb-3" />
                <div className="h-4 w-44 bg-gray-200 rounded" />
              </div>

              <div className="bg-gray-100 p-5 rounded-2xl h-24 flex items-center justify-between">
                <div className="space-y-2">
                  <div className="h-3 w-28 bg-gray-200 rounded" />
                  <div className="h-8 w-40 bg-gray-200 rounded-lg" />
                </div>
                <div className="h-8 w-24 bg-gray-200 rounded-xl" />
              </div>

              <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 h-24 space-y-3">
                <div className="h-4 w-36 bg-gray-200 rounded" />
                <div className="h-10 w-full bg-gray-200 rounded-xl" />
              </div>

              <div className="space-y-3 pt-1">
                <div className="h-12 sm:h-14 bg-emerald-100/80 rounded-full" />
                <div className="h-11 bg-gray-200 rounded-full" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
