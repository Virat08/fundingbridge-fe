import React from 'react';

export function KpiSkeletonGrid({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="fb-card p-4 space-y-2.5 animate-pulse">
          <div className="flex items-center justify-between">
            <div className="h-3 w-24 rounded bg-slate-200/80" />
            <div className="h-9 w-9 rounded-lg bg-slate-100" />
          </div>
          <div className="h-7 w-28 rounded bg-slate-200/70" />
          <div className="h-2.5 w-20 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="p-5 space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <div className="h-9 flex-1 rounded-lg bg-slate-100" />
          <div className="h-9 w-28 rounded-lg bg-slate-100 hidden sm:block" />
          <div className="h-9 w-24 rounded-lg bg-slate-100 hidden md:block" />
        </div>
      ))}
    </div>
  );
}
