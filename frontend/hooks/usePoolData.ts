"use client";

import { useReadContract } from "wagmi";
import { pairAbi } from "@/lib/abis/pair";
import { CONTRACTS } from "@/lib/contracts";

export interface PoolData {
  reserve0: bigint;
  reserve1: bigint;
  token0Address: `0x${string}` | undefined;
  token1Address: `0x${string}` | undefined;
  userLpBalance: bigint;
  totalSupply: bigint;
  poolShare: number;
  isLoading: boolean;
  isEmptyPool: boolean;
}

/**
 * Determine which reserve corresponds to DOT (WDOT) and which to the stablecoin.
 * Returns { reserveDOT, reserveStable } based on token0 address.
 */
export function sortReserves(
  reserve0: bigint,
  reserve1: bigint,
  token0Address: `0x${string}` | undefined,
): { reserveDOT: bigint; reserveStable: bigint } {
  if (!token0Address) return { reserveDOT: 0n, reserveStable: 0n };
  const wdotLower = CONTRACTS.wdot.toLowerCase();
  const isToken0WDOT = token0Address.toLowerCase() === wdotLower;
  return isToken0WDOT
    ? { reserveDOT: reserve0, reserveStable: reserve1 }
    : { reserveDOT: reserve1, reserveStable: reserve0 };
}

export function usePoolData(
  pairAddress: `0x${string}`,
  userAddress: `0x${string}` | undefined,
): PoolData {
  // Read reserves
  const reserves = useReadContract({
    address: pairAddress,
    abi: pairAbi,
    functionName: "getReserves",
    query: { enabled: !!pairAddress },
  });

  // Read token0 address
  const token0 = useReadContract({
    address: pairAddress,
    abi: pairAbi,
    functionName: "token0",
    query: { enabled: !!pairAddress },
  });

  // Read token1 address
  const token1 = useReadContract({
    address: pairAddress,
    abi: pairAbi,
    functionName: "token1",
    query: { enabled: !!pairAddress },
  });

  // Read user's LP balance (only if connected)
  const lpBalance = useReadContract({
    address: pairAddress,
    abi: pairAbi,
    functionName: "balanceOf",
    args: userAddress ? [userAddress] : undefined,
    query: { enabled: !!pairAddress && !!userAddress },
  });

  // Read total LP supply
  const supply = useReadContract({
    address: pairAddress,
    abi: pairAbi,
    functionName: "totalSupply",
    query: { enabled: !!pairAddress },
  });

  const reserve0 = reserves.data
    ? (reserves.data as readonly [bigint, bigint, number])[0]
    : 0n;
  const reserve1 = reserves.data
    ? (reserves.data as readonly [bigint, bigint, number])[1]
    : 0n;
  const userLp = (lpBalance.data as bigint) ?? 0n;
  const total = (supply.data as bigint) ?? 0n;

  const poolShare =
    total > 0n ? Number((userLp * 10000n) / total) / 100 : 0;

  return {
    reserve0,
    reserve1,
    token0Address: token0.data as `0x${string}` | undefined,
    token1Address: token1.data as `0x${string}` | undefined,
    userLpBalance: userLp,
    totalSupply: total,
    poolShare,
    isLoading:
      reserves.isLoading ||
      token0.isLoading ||
      token1.isLoading ||
      lpBalance.isLoading ||
      supply.isLoading,
    isEmptyPool: reserve0 === 0n && reserve1 === 0n,
  };
}
