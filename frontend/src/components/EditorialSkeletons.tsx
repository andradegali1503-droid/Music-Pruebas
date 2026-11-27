import React from 'react';

export const CoverSkeleton: React.FC = () => (
  <div
    aria-hidden="true"
    className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pb-10 border-b border-hairline items-center animate-pulse"
  >
    <div className="lg:col-span-5 lg:order-2">
      <div className="rounded-2xl bg-surface border border-hairline aspect-[4/3] w-full" />
    </div>
    <div className="lg:col-span-7 lg:order-1 space-y-4">
      <div className="h-3 w-32 rounded bg-surface" />
      <div className="h-12 w-3/4 rounded-lg bg-surface" />
      <div className="h-5 w-full max-w-xl rounded bg-surface" />
      <div className="h-5 w-2/3 rounded bg-surface" />
      <div className="flex gap-3 pt-2">
        <div className="h-11 w-40 rounded-full bg-surface" />
        <div className="h-11 w-40 rounded-full bg-surface" />
      </div>
    </div>
  </div>
);

export const TrackListSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => (
  <div aria-hidden="true" className="divide-y divide-hairline animate-pulse">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="py-5 flex flex-col md:grid md:grid-cols-12 gap-4 md:gap-6 items-center">
        <div className="w-full md:col-span-3 flex items-center gap-3.5">
          <div className="w-6 h-3 rounded bg-surface" />
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-surface shrink-0" />
          <div className="md:hidden flex-1 space-y-2">
            <div className="h-3 w-24 rounded bg-surface" />
            <div className="h-5 w-40 rounded bg-surface" />
            <div className="h-3 w-28 rounded bg-surface" />
          </div>
        </div>
        <div className="hidden md:block md:col-span-6 space-y-2.5">
          <div className="h-4 w-44 rounded-full bg-surface" />
          <div className="h-7 w-72 rounded bg-surface" />
          <div className="h-4 w-48 rounded bg-surface" />
        </div>
        <div className="w-full md:col-span-3 flex md:justify-end gap-2.5">
          <div className="h-10 w-28 rounded-full bg-surface" />
          <div className="h-10 w-24 rounded-full bg-surface" />
          <div className="h-10 w-10 rounded-full bg-surface" />
        </div>
      </div>
    ))}
  </div>
);

export const RadioGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div aria-hidden="true" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="p-5 rounded-2xl border border-hairline bg-surface/40 space-y-4">
        <div className="flex justify-between">
          <div className="h-3 w-24 rounded bg-surface" />
          <div className="h-3 w-16 rounded bg-surface" />
        </div>
        <div className="h-6 w-3/4 rounded bg-surface" />
        <div className="h-3 w-1/2 rounded bg-surface" />
        <div className="flex justify-between items-center pt-2">
          <div className="h-10 w-28 rounded-full bg-surface" />
          <div className="h-3 w-16 rounded bg-surface" />
        </div>
      </div>
    ))}
  </div>
);
