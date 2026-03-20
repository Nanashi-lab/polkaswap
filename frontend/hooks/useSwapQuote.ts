"use client";

import { useMemo } from "react";
import { useReadContract } from "wagmi";
import { parseUnits, formatUnits } from "viem";
import { TOKENS } from "@/config/tokens";
import { CONTRACTS, getSwapPath, getPairAddress } from "@/lib/contracts";
import { routerAbi } from "@/lib/abis/router";
import { pairAbi } from "@/lib/abis/pair";
import { calculatePriceImpact } from "@/lib/swap";

interface SwapQuoteResult {
  amountOut: bigint | undefined;
  priceImpact: number;
  exchangeRate: number;
  reserves: { reserveIn: bigint; reserveOut: bigint } | undefined;
  isLoading: boolean;
  error: Error | null;
  isEmptyPool: boolean;
}

export function useSwapQuote(
  fromSymbol: string,
  toSymbol: string,
  amountStr: string,
): SwapQuoteResult {
  const fromToken = TOKENS[fromSymbol];
  const toToken = TOKENS[toSymbol];
  const decimalsIn = fromToken?.decimals ?? 18;
  const decimalsOut = toToken?.decimals ?? 18;

  // Parse the input amount
  const amountIn = useMemo(() => {
    try {
      const parsed = parseFloat(amountStr);
      if (isNaN(parsed) || parsed <= 0) return 0n;
      return parseUnits(amountStr, decimalsIn);
    } catch {
      return 0n;
    }
  }, [amountStr, decimalsIn]);

  // Resolve swap path and pair address
  const { path, pairAddress } = useMemo(() => {
    try {
      return {
        path: getSwapPath(fromSymbol, toSymbol),
        pairAddress: getPairAddress(fromSymbol, toSymbol),
      };
    } catch {
      return { path: undefined, pairAddress: undefined };
    }
  }, [fromSymbol, toSymbol]);

  const enabled = amountIn > 0n && !!path;

  // Get quote from Router.getAmountsOut
  const {
    data: amountsOut,
    isLoading: isQuoteLoading,
    error: quoteError,
  } = useReadContract({
    address: CONTRACTS.router,
    abi: routerAbi,
    functionName: "getAmountsOut",
    args: [amountIn, path!],
    query: { enabled },
  });

  // Get reserves from pair for price impact
  const {
    data: reservesData,
    isLoading: isReservesLoading,
    error: reservesError,
  } = useReadContract({
    address: pairAddress,
    abi: pairAbi,
    functionName: "getReserves",
    query: { enabled: !!pairAddress },
  });

  // Determine which reserve is "in" and which is "out"
  // Pair.token0 is the lower address; we need to match path[0] to figure out order
  const reserves = useMemo(() => {
    if (!reservesData || !path || path.length < 2) return undefined;
    const [reserve0, reserve1] = reservesData as [bigint, bigint, number];
    // token0 is the numerically lower address
    const pathFrom = path[0].toLowerCase();
    const pathTo = path[1].toLowerCase();
    const fromIsToken0 = pathFrom < pathTo;
    return {
      reserveIn: fromIsToken0 ? reserve0 : reserve1,
      reserveOut: fromIsToken0 ? reserve1 : reserve0,
    };
  }, [reservesData, path]);

  const isEmptyPool = useMemo(() => {
    if (!reserves) return false;
    return reserves.reserveIn === 0n && reserves.reserveOut === 0n;
  }, [reserves]);

  const amountOut = useMemo(() => {
    if (!amountsOut || !Array.isArray(amountsOut) || amountsOut.length < 2)
      return undefined;
    return amountsOut[amountsOut.length - 1] as bigint;
  }, [amountsOut]);

  const priceImpact = useMemo(() => {
    if (!amountOut || !reserves || amountIn === 0n || isEmptyPool) return 0;
    return calculatePriceImpact(
      amountIn,
      amountOut,
      reserves.reserveIn,
      reserves.reserveOut,
      decimalsIn,
      decimalsOut,
    );
  }, [amountIn, amountOut, reserves, decimalsIn, decimalsOut, isEmptyPool]);

  const exchangeRate = useMemo(() => {
    if (!amountOut || amountIn === 0n) return 0;
    const outNum = Number(formatUnits(amountOut, decimalsOut));
    const inNum = Number(formatUnits(amountIn, decimalsIn));
    if (inNum === 0) return 0;
    return outNum / inNum;
  }, [amountIn, amountOut, decimalsIn, decimalsOut]);

  return {
    amountOut,
    priceImpact,
    exchangeRate,
    reserves,
    isLoading: isQuoteLoading || isReservesLoading,
    error: (quoteError || reservesError) as Error | null,
    isEmptyPool,
  };
}
