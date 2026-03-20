"use client";

import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import Modal from "@/components/shared/Modal";
import { TOKENS } from "@/config/tokens";
import { Check, ArrowDown, ExternalLink, AlertCircle, Loader2 } from "lucide-react";
import { formatUnits } from "viem";
import { useSwap } from "@/hooks/useSwap";
import { getExplorerTxUrl } from "@/lib/contracts";
import PriceImpactBadge from "./PriceImpactBadge";

interface SwapConfirmationProps {
  isOpen: boolean;
  onClose: () => void;
  fromToken: string;
  toToken: string;
  fromAmount: string;
  toAmount: string;
  exchangeRate: number;
  slippageBps: number;
  priceImpact: number;
  amountOut: bigint | undefined;
  amountOutMin: bigint;
}

type Step = "review" | "approving" | "swapping" | "success" | "error";

const slideVariants = {
  enter: { y: 20, opacity: 0 },
  center: { y: 0, opacity: 1 },
  exit: { y: -20, opacity: 0 },
};

export default function SwapConfirmation({
  isOpen,
  onClose,
  fromToken,
  toToken,
  fromAmount,
  toAmount,
  exchangeRate,
  slippageBps,
  priceImpact,
  amountOut,
  amountOutMin,
}: SwapConfirmationProps) {
  const [step, setStep] = useState<Step>("review");
  const swap = useSwap();

  const fromTokenData = TOKENS[fromToken];
  const toTokenData = TOKENS[toToken];
  const toDecimals = toTokenData?.decimals ?? 18;

  const minReceivedFormatted = amountOutMin > 0n
    ? Number(formatUnits(amountOutMin, toDecimals)).toFixed(6)
    : toAmount;

  useEffect(() => {
    if (swap.status === "approving") setStep("approving");
    else if (swap.status === "approved" || swap.status === "swapping") setStep("swapping");
    else if (swap.status === "success") setStep("success");
    else if (swap.status === "error") setStep("error");
  }, [swap.status]);

  useEffect(() => {
    if (isOpen) {
      setStep("review");
      swap.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  async function handleConfirm() {
    if (!amountOut) return;
    await swap.execute({
      fromSymbol: fromToken,
      toSymbol: toToken,
      amountIn: fromAmount,
      amountOut,
      slippageBps,
    });
  }

  function handleRetry() {
    swap.reset();
    setStep("review");
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <AnimatePresence mode="wait">
        {step === "review" && (
          <motion.div
            key="review"
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <h2 className="font-display mb-5 text-balance text-xl font-bold text-white">
              Review Swap
            </h2>

            <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
              <div className="mb-1 text-xs font-medium uppercase text-gray-500">
                You pay
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-2xl font-semibold tabular-nums text-white">
                  {fromAmount}
                </span>
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex size-7 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{
                      backgroundColor: fromTokenData?.color,
                      boxShadow: `0 0 12px ${fromTokenData?.color}40`,
                    }}
                  >
                    {fromToken.charAt(0)}
                  </div>
                  <span className="font-semibold text-white">{fromToken}</span>
                </div>
              </div>
            </div>

            <div className="-my-1.5 flex justify-center">
              <div className="rounded-full border border-white/[0.06] bg-[#0d0d14] p-1.5">
                <ArrowDown className="size-3.5 text-gray-500" aria-hidden="true" />
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
              <div className="mb-1 text-xs font-medium uppercase text-gray-500">
                You receive
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-2xl font-semibold tabular-nums text-white">
                  {toAmount}
                </span>
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex size-7 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{
                      backgroundColor: toTokenData?.color,
                      boxShadow: `0 0 12px ${toTokenData?.color}40`,
                    }}
                  >
                    {toToken.charAt(0)}
                  </div>
                  <span className="font-semibold text-white">{toToken}</span>
                </div>
              </div>
            </div>

            <div className="my-4 space-y-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Rate</span>
                <span className="font-mono tabular-nums text-gray-300">
                  1 {fromToken} = {exchangeRate.toFixed(4)} {toToken}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Price Impact</span>
                <PriceImpactBadge priceImpact={priceImpact} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Min. received</span>
                <span className="font-mono tabular-nums text-gray-300">
                  {minReceivedFormatted} {toToken}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Slippage</span>
                <span className="text-gray-300">{(slippageBps / 100).toFixed(2)}%</span>
              </div>
            </div>

            <button
              onClick={handleConfirm}
              className="w-full rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 py-4 font-semibold text-white shadow-[0_0_24px_rgba(230,0,122,0.3)] transition-all duration-150 hover:shadow-[0_0_32px_rgba(230,0,122,0.45)] hover:brightness-110 active:scale-[0.98]"
            >
              Confirm Swap
            </button>
            <button
              onClick={onClose}
              className="mt-3 w-full py-2 text-center text-sm text-gray-500 transition-colors duration-150 hover:text-white"
            >
              Cancel
            </button>
          </motion.div>
        )}

        {step === "approving" && (
          <motion.div
            key="approving"
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="flex flex-col items-center py-10"
          >
            <div className="relative mb-8">
              <Loader2 className="size-16 animate-spin text-pink-500" />
              <div className="absolute inset-0 rounded-full bg-pink-500/10 blur-xl" />
            </div>
            <p className="font-display text-balance text-lg font-bold text-white">
              Approving {fromToken}...
            </p>
            <p className="mt-2 text-pretty text-sm text-gray-500">
              Confirm the approval in your wallet
            </p>
          </motion.div>
        )}

        {step === "swapping" && (
          <motion.div
            key="swapping"
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="flex flex-col items-center py-10"
          >
            <div className="relative mb-8">
              <motion.div
                className="size-16 rounded-full border-[3px] border-purple-500/20 border-t-pink-500"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              />
              <div className="absolute inset-0 rounded-full bg-pink-500/10 blur-xl" />
            </div>
            <p className="font-display text-balance text-lg font-bold text-white">
              Swapping {fromToken} for {toToken}
            </p>
            <p className="mt-2 text-pretty text-sm text-gray-500">
              Confirm the transaction in your wallet
            </p>
          </motion.div>
        )}

        {step === "success" && (
          <motion.div
            key="success"
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="flex flex-col items-center py-10"
          >
            <motion.div
              className="relative mb-8"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 12 }}
            >
              <div className="flex size-16 items-center justify-center rounded-full bg-emerald-500/20 ring-1 ring-emerald-500/30">
                <Check className="size-8 text-emerald-400" aria-hidden="true" />
              </div>
              <div className="absolute inset-0 rounded-full bg-emerald-500/15 blur-xl" />
            </motion.div>

            <h3 className="font-display mb-2 text-balance text-xl font-bold text-white">
              Swap Complete
            </h3>
            <p className="mb-6 font-mono text-sm tabular-nums text-gray-400">
              {fromAmount} {fromToken} &rarr; {toAmount} {toToken}
            </p>

            {swap.txHash && (
              <a
                href={getExplorerTxUrl(swap.txHash)}
                target="_blank"
                rel="noopener noreferrer"
                className="mb-6 inline-flex items-center gap-1.5 text-sm text-pink-400 transition-colors hover:text-pink-300"
              >
                View on Blockscout
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            )}

            <button
              onClick={onClose}
              className="w-full rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 py-4 font-semibold text-white shadow-[0_0_24px_rgba(230,0,122,0.3)] transition-all duration-150 hover:brightness-110 active:scale-[0.98]"
            >
              Done
            </button>
          </motion.div>
        )}

        {step === "error" && (
          <motion.div
            key="error"
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="flex flex-col items-center py-10"
          >
            <motion.div
              className="relative mb-8"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 12 }}
            >
              <div className="flex size-16 items-center justify-center rounded-full bg-red-500/20 ring-1 ring-red-500/30">
                <AlertCircle className="size-8 text-red-400" aria-hidden="true" />
              </div>
              <div className="absolute inset-0 rounded-full bg-red-500/15 blur-xl" />
            </motion.div>

            <h3 className="font-display mb-2 text-balance text-xl font-bold text-white">
              Swap Failed
            </h3>
            <p className="mb-8 max-w-xs text-center text-sm text-gray-400">
              {swap.error || "Something went wrong. Please try again."}
            </p>

            <button
              onClick={handleRetry}
              className="w-full rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 py-4 font-semibold text-white shadow-[0_0_24px_rgba(230,0,122,0.3)] transition-all duration-150 hover:brightness-110 active:scale-[0.98]"
            >
              Try Again
            </button>
            <button
              onClick={onClose}
              className="mt-3 w-full py-2 text-center text-sm text-gray-500 transition-colors duration-150 hover:text-white"
            >
              Close
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
}
