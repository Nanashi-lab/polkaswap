"use client";

import { useMemo } from "react";
import { motion } from "motion/react";
import AllocationChart from "@/components/portfolio/AllocationChart";
import TokenBreakdown from "@/components/portfolio/TokenBreakdown";
import AllocationTargets from "@/components/portfolio/AllocationTargets";
import ConnectPrompt from "@/components/wallet/ConnectPrompt";
import { useTokenBalances, getBalance } from "@/hooks/useTokenBalances";
import { useNetworkGuard } from "@/hooks/useNetworkGuard";
import { usePrices } from "@/hooks/usePrices";
import { useAllocationTargets } from "@/hooks/useAllocationTargets";
import { getTokenPrice } from "@/lib/prices";
import { TOKENS } from "@/config/tokens";
import type { PortfolioItem } from "@/types";

const PORTFOLIO_TOKENS = ["DOT", "USDT", "USDC"] as const;

export default function PortfolioPage() {
  const { balances, isConnected } = useTokenBalances();
  const { isWrongNetwork } = useNetworkGuard();
  const { prices, loading: pricesLoading } = usePrices();
  const { targets, hasTargets, getDrift } = useAllocationTargets();

  const { portfolio, totalValue, currentAllocations } = useMemo(() => {
    if (!isConnected || !prices) {
      return { portfolio: [], totalValue: 0, currentAllocations: {} };
    }

    const items: PortfolioItem[] = [];
    let total = 0;

    for (const symbol of PORTFOLIO_TOKENS) {
      const bal = getBalance(balances, symbol);
      const balance = parseFloat(bal.formatted);
      const token = TOKENS[symbol];
      if (!token) continue;

      const price = getTokenPrice(prices, token.coingeckoId);
      const usdValue = balance * price;
      total += usdValue;
      items.push({ symbol, balance, usdValue, allocation: 0 });
    }

    // Calculate allocations
    const allocs: Record<string, number> = {};
    if (total > 0) {
      for (const item of items) {
        item.allocation = Math.round((item.usdValue / total) * 100);
        allocs[item.symbol] = item.allocation;
      }
    }

    return { portfolio: items, totalValue: total, currentAllocations: allocs };
  }, [balances, isConnected, prices]);

  const driftValues = useMemo(
    () => getDrift(currentAllocations),
    [getDrift, currentAllocations]
  );

  const isLoading = isConnected && (pricesLoading || !prices);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="mx-auto max-w-3xl px-4 py-10"
    >
      {/* Header */}
      <div className="mb-10">
        <h1 className="font-display text-balance text-4xl font-bold text-white">
          Portfolio
        </h1>
        <p className="mt-2 text-pretty text-gray-500">
          Your token allocation and balances
        </p>
      </div>

      {!isConnected ? (
        <ConnectPrompt message="Connect your wallet to view your portfolio" />
      ) : isWrongNetwork ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-yellow-500/20 bg-yellow-500/[0.04] px-8 py-12">
          <p className="text-center text-lg text-yellow-400">
            Please switch to Polkadot Hub Testnet to view your portfolio
          </p>
        </div>
      ) : isLoading ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-white/[0.06] bg-white/[0.02] px-8 py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-pink-500 border-t-transparent" />
          <p className="text-gray-500">Loading portfolio data...</p>
        </div>
      ) : (
        <>
          {/* Total value card */}
          <div className="glow-border mb-8 rounded-3xl">
            <div className="glass-card rounded-3xl px-8 py-8 text-center">
              <p className="text-xs font-medium uppercase text-gray-500">
                Total Portfolio Value
              </p>
              <p className="font-mono mt-2 text-5xl font-bold tabular-nums text-white">
                $
                {totalValue.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
          </div>

          {/* Allocation chart */}
          <div className="glass-card mb-8 rounded-3xl p-6">
            <h2 className="font-display mb-5 text-balance text-lg font-bold text-gray-200">
              Allocation
            </h2>
            <AllocationChart
              data={portfolio}
              targetAllocations={targets}
              hasTargets={hasTargets}
            />
          </div>

          {/* Target allocation sliders */}
          <div className="mb-8">
            <AllocationTargets />
          </div>

          {/* Token breakdown */}
          <div>
            <h2 className="font-display mb-5 text-balance text-lg font-bold text-gray-200">
              Holdings
            </h2>
            <TokenBreakdown
              data={portfolio}
              totalValue={totalValue}
              driftValues={driftValues}
              hasTargets={hasTargets}
            />
          </div>
        </>
      )}
    </motion.div>
  );
}
