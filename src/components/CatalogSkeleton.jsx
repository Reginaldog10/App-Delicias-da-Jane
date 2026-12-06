import React from 'react';

export default function CatalogSkeleton() {
  return (
    <div className="space-y-7 py-2">
      {/* Categorias skeleton */}
      <div>
        <div className="h-5 w-32 rounded-lg skeleton-shimmer mb-3" />
        <div className="flex gap-4 overflow-hidden">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="flex flex-col items-center gap-2 shrink-0">
              <div className="w-16 h-16 rounded-full skeleton-shimmer" />
              <div className="h-3 w-14 rounded skeleton-shimmer" />
            </div>
          ))}
        </div>
      </div>

      {/* Banner skeleton */}
      <div className="h-36 sm:h-44 w-full rounded-3xl skeleton-shimmer" />

      {/* Grid de produtos skeleton */}
      <div>
        <div className="h-5 w-44 rounded-lg skeleton-shimmer mb-4" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="rounded-3xl bg-white p-3.5 shadow-soft border border-[#F3DFDD]/60 space-y-3"
            >
              <div className="h-40 w-full rounded-2xl skeleton-shimmer" />
              <div className="h-4 w-3/4 rounded skeleton-shimmer" />
              <div className="h-3 w-full rounded skeleton-shimmer" />
              <div className="flex items-center justify-between pt-2">
                <div className="h-5 w-20 rounded skeleton-shimmer" />
                <div className="h-9 w-9 rounded-full skeleton-shimmer" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
