"use client";

import { formatUnits } from "viem";
import type { PoolData } from "@/hooks/usePoolData";

interface PoolStatsProps {
  poolData: PoolData;
  stableSymbol: string;
  reserveDOT: bigint;
  reserveStable: bigint;
}

export default function PoolStats({
  poolData,
  stableSymbol,
  reserveDOT,
  reserveStable,
}: PoolStatsProps) {
  if (poolData.isLoading) {
    return (
      <div className="glass-card mt-4 rounded-2xl p-5">
        <div className="flex items-center justify-center py-4 text-sm text-gray-500">
          Loading pool data...
        </div>
      </div>
    );
  }

  if (poolData.isEmptyPool) {
    return (
      <div className="glass-card mt-4 rounded-2xl p-5">
        <div className="flex items-center justify-center py-4 text-sm text-gray-500">
          This pool has no liquidity yet
        </div>
      </div>
    );
  }

  const formattedReserveDOT = Number(formatUnits(reserveDOT, 18)).toFixed(4);
  const formattedReserveStable = Number(
    formatUnits(reserveStable, 6),
  ).toFixed(2);
  const formattedLpBalance = Number(
    formatUnits(poolData.userLpBalance, 18),
  ).toFixed(6);

  const hasPosition = poolData.userLpBalance > 0n;

  return (
    <div className="glass-card mt-4 rounded-2xl p-5">
      <h3 className="mb-4 text-sm font-semibold uppercase text-gray-500">
        Pool Info
      </h3>
      <div className="space-y-3 text-sm">
        {/* Reserves */}
        <div className="flex items-center justify-between">
          <span className="text-gray-500">Pool Reserves</span>
          <span className="font-mono tabular-nums text-gray-300">
            {formattedReserveDOT} DOT / {formattedReserveStable} {stableSymbol}
          </span>
        </div>

        {/* LP Balance */}
        <div className="flex items-center justify-between">
          <span className="text-gray-500">Your LP Balance</span>
          <span className="font-mono tabular-nums text-gray-300">
            {hasPosition ? `${formattedLpBalance} LP` : "No position"}
          </span>
        </div>

        {/* Pool Share */}
        <div className="flex items-center justify-between">
          <span className="text-gray-500">Your Pool Share</span>
          <span className="font-mono tabular-nums text-gray-300">
            {hasPosition ? `${poolData.poolShare.toFixed(2)}%` : "--"}
          </span>
        </div>
      </div>
    </div>
  );
}
