"use client";

import { useState, useCallback } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { erc20Abi } from "@/lib/abis/erc20";
import { routerAbi } from "@/lib/abis/router";
import { pairAbi } from "@/lib/abis/pair";
import { CONTRACTS } from "@/lib/contracts";
import { getDeadline } from "@/lib/swap";

export type LiquidityStatus =
  | "idle"
  | "approving"
  | "executing"
  | "success"
  | "error";

export interface UseLiquidityReturn {
  addLiquidity: (
    tokenAddress: `0x${string}`,
    amountToken: bigint,
    amountDOT: bigint,
    slippageBps?: number,
  ) => Promise<void>;
  removeLiquidity: (
    tokenAddress: `0x${string}`,
    pairAddress: `0x${string}`,
    lpAmount: bigint,
    amountTokenMin: bigint,
    amountETHMin: bigint,
  ) => Promise<void>;
  status: LiquidityStatus;
  txHash: `0x${string}` | undefined;
  error: string | undefined;
  reset: () => void;
}

export function useLiquidity(): UseLiquidityReturn {
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();

  const [status, setStatus] = useState<LiquidityStatus>("idle");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [error, setError] = useState<string | undefined>();

  // We track the latest tx for receipt waiting
  const { data: receipt } = useWaitForTransactionReceipt({
    hash: txHash,
    query: { enabled: !!txHash },
  });

  const reset = useCallback(() => {
    setStatus("idle");
    setTxHash(undefined);
    setError(undefined);
  }, []);

  const addLiquidity = useCallback(
    async (
      tokenAddress: `0x${string}`,
      amountToken: bigint,
      amountDOT: bigint,
      slippageBps: number = 50,
    ) => {
      if (!address) {
        setError("Wallet not connected");
        setStatus("error");
        return;
      }

      try {
        // Step 1: Approve stablecoin to Router
        setStatus("approving");
        await writeContractAsync({
          address: tokenAddress,
          abi: erc20Abi,
          functionName: "approve",
          args: [CONTRACTS.router, amountToken],
        });

        // Step 2: Call addLiquidityETH
        setStatus("executing");
        const amountTokenMin =
          (amountToken * BigInt(10000 - slippageBps)) / 10000n;
        const amountETHMin =
          (amountDOT * BigInt(10000 - slippageBps)) / 10000n;

        const hash = await writeContractAsync({
          address: CONTRACTS.router,
          abi: routerAbi,
          functionName: "addLiquidityETH",
          args: [
            tokenAddress,
            amountToken,
            amountTokenMin,
            amountETHMin,
            address,
            getDeadline(20),
          ],
          value: amountDOT,
        });

        setTxHash(hash);
        setStatus("success");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Transaction failed";
        setError(msg.length > 200 ? msg.slice(0, 200) + "..." : msg);
        setStatus("error");
      }
    },
    [address, writeContractAsync],
  );

  const removeLiquidity = useCallback(
    async (
      tokenAddress: `0x${string}`,
      pairAddress: `0x${string}`,
      lpAmount: bigint,
      amountTokenMin: bigint,
      amountETHMin: bigint,
    ) => {
      if (!address) {
        setError("Wallet not connected");
        setStatus("error");
        return;
      }

      try {
        // Step 1: Approve LP tokens to Router
        setStatus("approving");
        await writeContractAsync({
          address: pairAddress,
          abi: pairAbi,
          functionName: "approve",
          args: [CONTRACTS.router, lpAmount],
        });

        // Step 2: Call removeLiquidityETH
        setStatus("executing");
        const hash = await writeContractAsync({
          address: CONTRACTS.router,
          abi: routerAbi,
          functionName: "removeLiquidityETH",
          args: [
            tokenAddress,
            lpAmount,
            amountTokenMin,
            amountETHMin,
            address,
            getDeadline(20),
          ],
        });

        setTxHash(hash);
        setStatus("success");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Transaction failed";
        setError(msg.length > 200 ? msg.slice(0, 200) + "..." : msg);
        setStatus("error");
      }
    },
    [address, writeContractAsync],
  );

  return { addLiquidity, removeLiquidity, status, txHash, error, reset };
}
