"use client";

import { useState, useMemo } from "react";
import { motion } from "motion/react";
import { ArrowDownUp } from "lucide-react";
import { parseUnits, formatUnits } from "viem";
import { TOKENS } from "@/config/tokens";
import { usePrices } from "@/hooks/usePrices";
import { getTokenPrice } from "@/lib/prices";
import { useTokenBalances, getBalance } from "@/hooks/useTokenBalances";
import { useNetworkGuard } from "@/hooks/useNetworkGuard";
import { useAppKit } from "@reown/appkit/react";
import { useSwapQuote } from "@/hooks/useSwapQuote";
import { calculateAmountOutMin } from "@/lib/swap";
import { getSwapPath } from "@/lib/contracts";
import { cn } from "@/lib/utils";
import TokenInput from "./TokenInput";
import SwapConfirmation from "./SwapConfirmation";
import SlippageSettings from "./SlippageSettings";
import PriceImpactBadge from "./PriceImpactBadge";
import SwapDetails from "./SwapDetails";

function isInsufficientBalance(
  amount: string,
  rawBalance: bigint | undefined,
  decimals: number
): boolean {
  const parsed = parseFloat(amount);
  if (isNaN(parsed) || parsed <= 0) return false;
  if (rawBalance === undefined) return true;
  try {
    const amountWei = parseUnits(amount, decimals);
    return amountWei > rawBalance;
  } catch {
    return false;
  }
}

interface SwapCardProps {
  initialFrom?: string;
  initialTo?: string;
  initialAmount?: string;
}

export default function SwapCard({ initialFrom, initialTo, initialAmount }: SwapCardProps = {}) {
  const { prices } = usePrices();
  const { balances, isConnected } = useTokenBalances();
  const { isWrongNetwork, switchToPolkadotHub, isSwitching } = useNetworkGuard();
  const { open } = useAppKit();

  const [fromToken, setFromToken] = useState(initialFrom || "DOT");
  const [toToken, setToToken] = useState(initialTo || "USDT");
  const [fromAmount, setFromAmount] = useState(initialAmount || "");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [slippageBps, setSlippageBps] = useState(50);
  const [showSlippage, setShowSlippage] = useState(false);

  const quote = useSwapQuote(fromToken, toToken, fromAmount);

  const exchangeRate = quote.exchangeRate > 0 ? quote.exchangeRate : (() => {
    if (!prices) return 0;
    const fromPrice = getTokenPrice(prices, TOKENS[fromToken]?.coingeckoId ?? "");
    const toPrice = getTokenPrice(prices, TOKENS[toToken]?.coingeckoId ?? "");
    if (toPrice === 0) return 0;
    return fromPrice / toPrice;
  })();

  const toAmount = useMemo(() => {
    if (quote.amountOut) {
      const toDecimals = TOKENS[toToken]?.decimals ?? 18;
      return Number(formatUnits(quote.amountOut, toDecimals)).toFixed(6);
    }
    const parsed = parseFloat(fromAmount);
    if (isNaN(parsed) || parsed <= 0 || exchangeRate === 0) return "";
    return (parsed * exchangeRate).toFixed(6);
  }, [quote.amountOut, fromAmount, exchangeRate, toToken]);

  const fromUsd = useMemo(() => {
    if (!prices) return null;
    const parsed = parseFloat(fromAmount);
    if (isNaN(parsed)) return null;
    return parsed * getTokenPrice(prices, TOKENS[fromToken]?.coingeckoId ?? "");
  }, [prices, fromAmount, fromToken]);

  const toUsd = useMemo(() => {
    if (!prices) return null;
    const parsed = parseFloat(toAmount);
    if (isNaN(parsed)) return null;
    return parsed * getTokenPrice(prices, TOKENS[toToken]?.coingeckoId ?? "");
  }, [prices, toAmount, toToken]);

  const fromBalance = getBalance(balances, fromToken);
  const toBalance = getBalance(balances, toToken);

  const insufficientBalance = isConnected && isInsufficientBalance(
    fromAmount,
    fromBalance.raw,
    TOKENS[fromToken]?.decimals ?? 18
  );

  const formattedBalances = useMemo(() => {
    if (!isConnected) return undefined;
    const map: Record<string, string> = {};
    for (const symbol of Object.keys(TOKENS)) {
      const bal = getBalance(balances, symbol);
      const num = parseFloat(bal.formatted);
      map[symbol] = num > 0 ? num.toFixed(4) : "0";
    }
    return map;
  }, [balances, isConnected]);

  const amountOutMin = useMemo(() => {
    if (!quote.amountOut) return 0n;
    return calculateAmountOutMin(quote.amountOut, slippageBps);
  }, [quote.amountOut, slippageBps]);

  const swapPath = useMemo(() => {
    try {
      return getSwapPath(fromToken, toToken);
    } catch {
      return [];
    }
  }, [fromToken, toToken]);

  function handleSwapDirection() {
    setFromToken(toToken);
    setToToken(fromToken);
    setFromAmount(toAmount);
  }

  function handleFromTokenSelect(symbol: string) {
    if (symbol === toToken) setToToken(fromToken);
    setFromToken(symbol);
  }

  function handleToTokenSelect(symbol: string) {
    if (symbol === fromToken) setFromToken(toToken);
    setToToken(symbol);
  }

  const hasAmount = parseFloat(fromAmount) > 0;
  const canSwap = hasAmount && exchangeRate > 0 && isConnected && !isWrongNetwork && !insufficientBalance && !quote.isEmptyPool;

  let buttonText = "Enter an amount";
  let buttonAction: (() => void) | undefined;
  let buttonEnabled = false;

  if (!isConnected) {
    buttonText = "Connect Wallet";
    buttonAction = () => open();
    buttonEnabled = true;
  } else if (isWrongNetwork) {
    buttonText = "Switch Network";
    buttonAction = () => switchToPolkadotHub();
    buttonEnabled = !isSwitching;
  } else if (quote.isEmptyPool) {
    buttonText = "No liquidity";
  } else if (insufficientBalance) {
    buttonText = `Insufficient ${fromToken} balance`;
  } else if (!hasAmount) {
    buttonText = "Enter an amount";
  } else if (canSwap) {
    buttonText = "Swap";
    buttonAction = () => setShowConfirmation(true);
    buttonEnabled = true;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="relative w-full max-w-[440px]"
    >
      <div className="absolute -inset-3 -z-10 rounded-3xl bg-gradient-to-br from-pink-500/15 via-purple-500/10 to-pink-500/5 blur-2xl" />

      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-medium text-gray-400">Swap</span>
          <SlippageSettings
            slippageBps={slippageBps}
            onSlippageChange={setSlippageBps}
            isOpen={showSlippage}
            onToggle={() => setShowSlippage(!showSlippage)}
          />
        </div>

        <TokenInput
          token={fromToken}
          amount={fromAmount}
          onAmountChange={setFromAmount}
          onTokenSelect={handleFromTokenSelect}
          usdValue={fromUsd}
          label="You pay"
          balance={isConnected ? parseFloat(fromBalance.formatted).toFixed(4) : undefined}
          balances={formattedBalances}
        />

        <div className="relative z-10 -my-2 flex justify-center">
          <motion.button
            onClick={handleSwapDirection}
            aria-label="Swap token direction"
            className="group rounded-xl border border-white/[0.08] bg-[#0d0d14] p-2.5 text-gray-500 transition-colors duration-150 hover:border-pink-500/30 hover:text-white"
            whileTap={{ rotate: 180 }}
            transition={{ duration: 0.2 }}
          >
            <ArrowDownUp className="size-4" aria-hidden="true" />
          </motion.button>
        </div>

        <TokenInput
          token={toToken}
          amount={toAmount}
          onTokenSelect={handleToTokenSelect}
          usdValue={toUsd}
          label="You receive"
          readOnly
          balance={isConnected ? parseFloat(toBalance.formatted).toFixed(4) : undefined}
          balances={formattedBalances}
        />

        {exchangeRate > 0 && (
          <div className="mt-4 flex items-center justify-center gap-1.5 text-sm">
            <span className="text-gray-500">1 {fromToken} =</span>
            <span className="font-mono tabular-nums font-medium text-gray-300">
              {exchangeRate.toFixed(4)}
            </span>
            <span className="text-gray-500">{toToken}</span>
            {quote.priceImpact > 0 && (
              <span className="ml-2">
                <PriceImpactBadge priceImpact={quote.priceImpact} />
              </span>
            )}
          </div>
        )}

        {quote.isEmptyPool && (
          <div className="mt-3 rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-3 text-center text-sm text-yellow-400">
            No liquidity available for this pair.{" "}
            <a href="/liquidity" className="underline hover:text-yellow-300">
              Add liquidity
            </a>
          </div>
        )}

        {hasAmount && quote.amountOut && !quote.isEmptyPool && (
          <SwapDetails
            priceImpact={quote.priceImpact}
            amountOut={quote.amountOut}
            amountOutMin={amountOutMin}
            fromSymbol={fromToken}
            toSymbol={toToken}
            path={swapPath as `0x${string}`[]}
            amountIn={fromAmount}
          />
        )}

        <button
          onClick={buttonAction}
          disabled={!buttonEnabled}
          className={cn(
            "mt-5 w-full rounded-2xl py-4 text-base font-semibold transition-all duration-150",
            buttonEnabled
              ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-[0_0_24px_rgba(230,0,122,0.3)] hover:shadow-[0_0_32px_rgba(230,0,122,0.45)] hover:brightness-110 active:scale-[0.98]"
              : "border border-white/[0.06] bg-white/[0.04] text-gray-600"
          )}
        >
          {buttonText}
        </button>
      </div>

      <SwapConfirmation
        isOpen={showConfirmation}
        onClose={() => setShowConfirmation(false)}
        fromToken={fromToken}
        toToken={toToken}
        fromAmount={fromAmount}
        toAmount={toAmount}
        exchangeRate={exchangeRate}
        slippageBps={slippageBps}
        priceImpact={quote.priceImpact}
        amountOut={quote.amountOut}
        amountOutMin={amountOutMin}
      />
    </motion.div>
  );
}
