"use client";

import type { PortfolioItem } from "@/types";
import { TOKENS } from "@/config/tokens";
import DriftBadge from "@/components/portfolio/DriftBadge";

interface TokenBreakdownProps {
  data: PortfolioItem[];
  totalValue: number;
  driftValues?: Record<string, number>;
  hasTargets?: boolean;
}

export default function TokenBreakdown({
  data,
  totalValue,
  driftValues = {},
  hasTargets = false,
}: TokenBreakdownProps) {
  return (
    <div className="space-y-3">
      {data.map((item) => {
        const token = TOKENS[item.symbol];
        const color = token?.color ?? "#888888";
        const name = token?.name ?? item.symbol;
        const drift = driftValues[item.symbol] ?? 0;

        return (
          <div
            key={item.symbol}
            className="glass-card group flex items-center gap-4 rounded-2xl px-5 py-4 transition-colors duration-150 hover:bg-white/[0.06]"
          >
            {/* Token icon */}
            <div
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-lg"
              style={{
                backgroundColor: color,
                boxShadow: `0 0 16px ${color}25`,
              }}
            >
              {item.symbol.charAt(0)}
            </div>

            {/* Token name */}
            <div className="flex-1">
              <p className="font-display text-base font-bold text-white">
                {item.symbol}
              </p>
              <p className="text-pretty text-sm text-gray-500">{name}</p>
            </div>

            {/* Drift badge */}
            <DriftBadge drift={drift} hasTargets={hasTargets} />

            {/* Allocation bar */}
            <div className="hidden sm:block">
              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${item.allocation}%`,
                    backgroundColor: color,
                    boxShadow: `0 0 8px ${color}50`,
                  }}
                />
              </div>
            </div>

            {/* Percentage */}
            <span className="font-mono w-12 text-right text-sm font-semibold tabular-nums text-gray-300">
              {item.allocation}%
            </span>

            {/* USD value */}
            <span className="font-mono w-24 text-right text-sm font-medium tabular-nums text-gray-400">
              $
              {item.usdValue.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>
        );
      })}

      {/* Total */}
      <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] px-5 pt-4">
        <span className="text-sm text-gray-500">Total</span>
        <span className="font-mono text-base font-bold tabular-nums text-white">
          $
          {totalValue.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </span>
      </div>
    </div>
  );
}
