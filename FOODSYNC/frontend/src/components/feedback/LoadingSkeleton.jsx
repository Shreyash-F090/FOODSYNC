import React from 'react';

export function LoadingSkeleton({ rows = 4, cards = 0 }) {
  return (
    <div className="space-y-4 animate-pulse">
      {cards > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: cards }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-secondary/40 border border-border" />
          ))}
        </div>
      )}
      <div className="card-surface p-5 space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-8 rounded-lg bg-secondary/35" />
        ))}
      </div>
    </div>
  );
}
