"use client";

import { AlertTriangle } from "lucide-react";

interface PriceImpactBadgeProps {
  priceImpact: number;
}

export default function PriceImpactBadge({ priceImpact }: PriceImpactBadgeProps) {
  if (priceImpact <= 0) return null;

  const formatted = priceImpact < 0.01 ? "<0.01" : priceImpact.toFixed(2);

  if (priceImpact > 5) {
    return (
      <span className="inline-flex items-center gap-1 text-sm font-medium text-red-400">
        <AlertTriangle className="size-3.5" aria-hidden="true" />
        {formatted}%
      </span>
    );
  }

  if (priceImpact > 2) {
    return (
      <span className="text-sm font-medium text-yellow-400">
        {formatted}%
      </span>
    );
  }

  return (
    <span className="text-sm font-medium text-emerald-400">
      {formatted}%
    </span>
  );
}
