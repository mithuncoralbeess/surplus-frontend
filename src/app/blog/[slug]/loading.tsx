import React from 'react';

export default function BlogDetailLoading() {
  return (
    <main className="min-h-screen bg-gray-50/50 py-12 animate-pulse">
      <div className="container mx-auto px-4 lg:px-8 max-w-4xl space-y-6">
        <div className="h-4 w-56 bg-gray-200 rounded" />
        <div className="space-y-3">
          <div className="h-5 w-28 bg-emerald-100/70 rounded-full" />
          <div className="h-10 w-4/5 bg-gray-200 rounded-xl" />
          <div className="h-4 w-48 bg-gray-200 rounded" />
        </div>
        <div className="aspect-[16/9] w-full bg-gray-200 rounded-2xl" />
        <div className="space-y-3 pt-2">
          <div className="h-4 bg-gray-200 rounded w-full" />
          <div className="h-4 bg-gray-200 rounded w-11/12" />
          <div className="h-4 bg-gray-200 rounded w-4/5" />
          <div className="h-4 bg-gray-200 rounded w-full" />
        </div>
      </div>
    </main>
  );
}
