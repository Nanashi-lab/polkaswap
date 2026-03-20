"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { formatUnits } from "viem";
import { TOKENS } from "@/config/tokens";
import { cn } from "@/lib/utils";
import PriceImpactBadge from "./PriceImpactBadge";

interface SwapDetailsProps {
  priceImpact: number;
  amountOut: bigint;
  amountOutMin: bigint;
  fromSymbol: string;
  toSymbol: string;
  path: `0x${string}`[];
  amountIn: string;
}

/** Map address to human-readable name for route display */
function getRouteLabels(
  fromSymbol: string,
  toSymbol: string,
): string[] {
  const labels: string[] = [fromSymbol];
  // If from is DOT, the path goes DOT -> WDOT -> token
  if (fromSymbol === "DOT") labels.push("WDOT");
  if (toSymbol === "DOT") labels.push("WDOT");
  labels.push(toSymbol);
  // Deduplicate adjacent
  return labels.filter((l, i) => i === 0 || l !== labels[i - 1]);
}

export default function SwapDetails({
  priceImpact,
  amountOut,
  amountOutMin,
  fromSymbol,
  toSymbol,
  path,
  amountIn,
}: SwapDetailsProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const toDecimals = TOKENS[toSymbol]?.decimals ?? 18;
  const formattedMin = Number(formatUnits(amountOutMin, toDecimals)).toFixed(6);
  const routeLabels = getRouteLabels(fromSymbol, toSymbol);

  // LP fee is 0.3% of input
  const feeAmount = parseFloat(amountIn) * 0.003;
  const feeFormatted = isNaN(feeAmount) ? "0" : feeAmount.toFixed(6);

  return (
    <div className="mt-3">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex w-full items-center justify-between rounded-xl px-1 py-1.5 text-sm text-gray-500 transition-colors hover:text-gray-300"
      >
        <span>Swap details</span>
        <ChevronDown
          className={cn(
            "size-4 transition-transform duration-200",
            isExpanded && "rotate-180",
          )}
        />
      </button>

      {isExpanded && (
        <div className="mt-1 space-y-2.5 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 text-sm">
          {/* Price Impact */}
          <div className="flex items-center justify-between">
            <span className="text-gray-500">Price Impact</span>
            <PriceImpactBadge priceImpact={priceImpact} />
          </div>

          {/* Minimum Received */}
          <div className="flex items-center justify-between">
            <span className="text-gray-500">Minimum received</span>
            <span className="font-mono tabular-nums text-gray-300">
              {formattedMin} {toSymbol}
            </span>
          </div>

          {/* LP Fee */}
          <div className="flex items-center justify-between">
            <span className="text-gray-500">LP fee (0.3%)</span>
            <span className="font-mono tabular-nums text-gray-300">
              {feeFormatted} {fromSymbol}
            </span>
          </div>

          {/* Route */}
          <div className="flex items-center justify-between">
            <span className="text-gray-500">Route</span>
            <span className="text-gray-300">
              {routeLabels.join(" -> ")}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
