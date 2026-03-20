"use client";

import { useState, useCallback } from "react";
import { useWriteContract, useWaitForTransactionReceipt, useAccount } from "wagmi";
import { parseUnits } from "viem";
import { CONTRACTS, getSwapPath } from "@/lib/contracts";
import { TOKENS } from "@/config/tokens";
import { routerAbi } from "@/lib/abis/router";
import { erc20Abi } from "@/lib/abis/erc20";
import {
  calculateAmountOutMin,
  getDeadline,
  getSwapFunctionName,
  needsApproval,
} from "@/lib/swap";

export type SwapStatus =
  | "idle"
  | "approving"
  | "approved"
  | "swapping"
  | "success"
  | "error";

interface UseSwapResult {
  execute: (params: {
    fromSymbol: string;
    toSymbol: string;
    amountIn: string;
    amountOut: bigint;
    slippageBps: number;
  }) => Promise<void>;
  status: SwapStatus;
  txHash: `0x${string}` | undefined;
  approveTxHash: `0x${string}` | undefined;
  error: string | undefined;
  reset: () => void;
}

export function useSwap(): UseSwapResult {
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();

  const [status, setStatus] = useState<SwapStatus>("idle");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [approveTxHash, setApproveTxHash] = useState<`0x${string}` | undefined>();
  const [error, setError] = useState<string | undefined>();

  // We use useWaitForTransactionReceipt to confirm the swap tx
  useWaitForTransactionReceipt({
    hash: txHash,
    query: {
      enabled: !!txHash && status === "swapping",
    },
  });

  const reset = useCallback(() => {
    setStatus("idle");
    setTxHash(undefined);
    setApproveTxHash(undefined);
    setError(undefined);
  }, []);

  const execute = useCallback(
    async (params: {
      fromSymbol: string;
      toSymbol: string;
      amountIn: string;
      amountOut: bigint;
      slippageBps: number;
    }) => {
      if (!address) {
        setError("Wallet not connected");
        setStatus("error");
        return;
      }

      try {
        const { fromSymbol, toSymbol, amountIn, amountOut, slippageBps } = params;
        const fromToken = TOKENS[fromSymbol];
        const decimalsIn = fromToken?.decimals ?? 18;
        const amountInWei = parseUnits(amountIn, decimalsIn);
        const path = getSwapPath(fromSymbol, toSymbol);
        const deadline = getDeadline(20);
        const amountOutMin = calculateAmountOutMin(amountOut, slippageBps);
        const swapFunction = getSwapFunctionName(fromSymbol, toSymbol);

        // Step 1: Approve (if needed)
        if (needsApproval(fromSymbol)) {
          setStatus("approving");
          const tokenAddress =
            fromToken?.address ?? fromToken?.wdotAddress;
          if (!tokenAddress) {
            throw new Error(`No address for ${fromSymbol}`);
          }

          const approveHash = await writeContractAsync({
            address: tokenAddress as `0x${string}`,
            abi: erc20Abi,
            functionName: "approve",
            args: [CONTRACTS.router, amountInWei],
          });
          setApproveTxHash(approveHash);
          setStatus("approved");
        }

        // Step 2: Swap
        setStatus("swapping");

        let swapHash: `0x${string}`;

        if (swapFunction === "swapExactETHForTokens") {
          // DOT -> Token: send native value
          swapHash = await writeContractAsync({
            address: CONTRACTS.router,
            abi: routerAbi,
            functionName: "swapExactETHForTokens",
            args: [amountOutMin, path, address, deadline],
            value: amountInWei,
          });
        } else if (swapFunction === "swapExactTokensForETH") {
          swapHash = await writeContractAsync({
            address: CONTRACTS.router,
            abi: routerAbi,
            functionName: "swapExactTokensForETH",
            args: [amountInWei, amountOutMin, path, address, deadline],
          });
        } else {
          swapHash = await writeContractAsync({
            address: CONTRACTS.router,
            abi: routerAbi,
            functionName: "swapExactTokensForTokens",
            args: [amountInWei, amountOutMin, path, address, deadline],
          });
        }

        setTxHash(swapHash);
        setStatus("success");
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Transaction failed";
        // Simplify common wallet rejection messages
        if (message.includes("User rejected") || message.includes("user rejected")) {
          setError("Transaction rejected by user");
        } else {
          setError(message.length > 200 ? message.slice(0, 200) + "..." : message);
        }
        setStatus("error");
      }
    },
    [address, writeContractAsync],
  );

  return { execute, status, txHash, approveTxHash, error, reset };
}
