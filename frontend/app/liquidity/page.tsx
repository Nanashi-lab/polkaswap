"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { useAccount } from "wagmi";
import { useAppKit } from "@reown/appkit/react";
import LiquidityCard from "@/components/liquidity/LiquidityCard";
import PoolStats from "@/components/liquidity/PoolStats";
import { usePoolData, sortReserves } from "@/hooks/usePoolData";
import { CONTRACTS } from "@/lib/contracts";

type Pool = "DOT_USDT" | "DOT_USDC";

const POOL_META: Record<Pool, { stableSymbol: string }> = {
  DOT_USDT: { stableSymbol: "USDT" },
  DOT_USDC: { stableSymbol: "USDC" },
};

export default function LiquidityPage() {
  const { address, isConnected } = useAccount();
  const { open } = useAppKit();
  const [selectedPool, setSelectedPool] = useState<Pool>("DOT_USDT");

  const pairAddress = CONTRACTS.pairs[selectedPool];
  const poolData = usePoolData(pairAddress, address);
  const { reserveDOT, reserveStable } = sortReserves(
    poolData.reserve0,
    poolData.reserve1,
    poolData.token0Address,
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="mx-auto flex max-w-lg flex-col items-center px-4 py-10"
    >
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="font-display text-balance text-4xl font-bold text-white">
          Liquidity
        </h1>
        <p className="mt-2 text-pretty text-gray-500">
          Provide liquidity to earn 0.3% on swaps
        </p>
      </div>

      {/* Main card */}
      {!isConnected ? (
        <div className="flex w-full max-w-[440px] flex-col items-center rounded-3xl border border-white/[0.06] bg-white/[0.02] px-6 py-12">
          <p className="mb-5 text-gray-500">
            Connect your wallet to manage liquidity
          </p>
          <button
            onClick={() => open()}
            className="rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 px-8 py-3 font-semibold text-white shadow-[0_0_24px_rgba(230,0,122,0.3)] transition-all duration-150 hover:brightness-110 active:scale-[0.98]"
          >
            Connect Wallet
          </button>
        </div>
      ) : (
        <>
          <LiquidityCard onPoolChange={setSelectedPool} />
          <div className="w-full max-w-[440px]">
            <PoolStats
              poolData={poolData}
              stableSymbol={POOL_META[selectedPool].stableSymbol}
              reserveDOT={reserveDOT}
              reserveStable={reserveStable}
            />
          </div>
        </>
      )}
    </motion.div>
  );
}
