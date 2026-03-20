"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { parseUnits, formatUnits } from "viem";
import { useAccount } from "wagmi";
import { useAppKit } from "@reown/appkit/react";
import { cn } from "@/lib/utils";
import { CONTRACTS, getExplorerTxUrl } from "@/lib/contracts";
import { useTokenBalances, getBalance } from "@/hooks/useTokenBalances";
import { useNetworkGuard } from "@/hooks/useNetworkGuard";
import { usePoolData, sortReserves } from "@/hooks/usePoolData";
import { useLiquidity } from "@/hooks/useLiquidity";
import { TOKENS } from "@/config/tokens";
import {
  Plus,
  Minus,
  ChevronDown,
  ExternalLink,
  AlertTriangle,
  Loader2,
  Check,
} from "lucide-react";

type Tab = "add" | "remove";
type Pool = "DOT_USDT" | "DOT_USDC";

const POOL_OPTIONS: { value: Pool; label: string; stableSymbol: string }[] = [
  { value: "DOT_USDT", label: "DOT / USDT", stableSymbol: "USDT" },
  { value: "DOT_USDC", label: "DOT / USDC", stableSymbol: "USDC" },
];

const REMOVE_PRESETS = [25, 50, 75, 100] as const;

function sanitizeInput(raw: string): string {
  const sanitized = raw.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");
  return /^[0-9]*\.?[0-9]*$/.test(sanitized) ? sanitized : "";
}

function TokenIcon({
  symbol,
  size = 6,
}: {
  symbol: string;
  size?: number;
}) {
  const token = TOKENS[symbol];
  return (
    <div
      className="flex items-center justify-center rounded-full text-xs font-bold text-white"
      style={{
        backgroundColor: token?.color ?? "#888",
        boxShadow: `0 0 10px ${token?.color ?? "#888"}30`,
        width: `${size * 4}px`,
        height: `${size * 4}px`,
        fontSize: size < 6 ? "9px" : "11px",
      }}
    >
      {symbol.charAt(0)}
    </div>
  );
}

export type { Pool };

interface LiquidityCardProps {
  onPoolChange?: (pool: Pool) => void;
}

export default function LiquidityCard({ onPoolChange }: LiquidityCardProps) {
  const { address, isConnected } = useAccount();
  const { open } = useAppKit();
  const { isWrongNetwork, switchToPolkadotHub, isSwitching } =
    useNetworkGuard();
  const { balances } = useTokenBalances();

  const [tab, setTab] = useState<Tab>("add");
  const [pool, setPool] = useState<Pool>("DOT_USDT");
  const [showPoolSelect, setShowPoolSelect] = useState(false);
  const [dotAmount, setDotAmount] = useState("");
  const [stableAmount, setStableAmount] = useState("");
  const [removePercent, setRemovePercent] = useState(0);

  const selectedPool = POOL_OPTIONS.find((p) => p.value === pool)!;
  const pairAddress = CONTRACTS.pairs[pool];
  const stableAddress =
    pool === "DOT_USDT"
      ? CONTRACTS.precompiles.USDT
      : CONTRACTS.precompiles.USDC;

  const poolData = usePoolData(pairAddress, address);
  const {
    addLiquidity,
    removeLiquidity,
    status,
    txHash,
    error,
    reset: resetLiquidity,
  } = useLiquidity();

  const { reserveDOT, reserveStable } = sortReserves(
    poolData.reserve0,
    poolData.reserve1,
    poolData.token0Address,
  );

  // Reset form when switching pool or tab
  useEffect(() => {
    setDotAmount("");
    setStableAmount("");
    setRemovePercent(0);
    resetLiquidity();
  }, [pool, tab, resetLiquidity]);

  // Auto-calculate stablecoin amount from pool ratio
  const handleDotAmountChange = useCallback(
    (raw: string) => {
      const value = sanitizeInput(raw);
      setDotAmount(value);

      if (!poolData.isEmptyPool && reserveDOT > 0n) {
        const parsed = parseFloat(value);
        if (!isNaN(parsed) && parsed > 0) {
          // stableAmount = dotAmount * reserveStable / reserveDOT
          const dotWei = parseUnits(value, 18);
          const stableWei = (dotWei * reserveStable) / reserveDOT;
          setStableAmount(
            Number(formatUnits(stableWei, 6)).toFixed(6),
          );
        } else {
          setStableAmount("");
        }
      }
    },
    [poolData.isEmptyPool, reserveDOT, reserveStable],
  );

  const handleStableAmountChange = useCallback(
    (raw: string) => {
      const value = sanitizeInput(raw);
      setStableAmount(value);

      // In empty pool, also auto-calc DOT from stable (bidirectional)
      if (!poolData.isEmptyPool && reserveStable > 0n) {
        const parsed = parseFloat(value);
        if (!isNaN(parsed) && parsed > 0) {
          const stableWei = parseUnits(value, 6);
          const dotWei = (stableWei * reserveDOT) / reserveStable;
          setDotAmount(Number(formatUnits(dotWei, 18)).toFixed(6));
        } else {
          setDotAmount("");
        }
      }
    },
    [poolData.isEmptyPool, reserveDOT, reserveStable],
  );

  // Remove calculations
  const lpToRemove = useMemo(() => {
    if (poolData.userLpBalance === 0n) return 0n;
    return (poolData.userLpBalance * BigInt(removePercent)) / 100n;
  }, [poolData.userLpBalance, removePercent]);

  const estimatedRemove = useMemo(() => {
    if (poolData.totalSupply === 0n || lpToRemove === 0n) {
      return { dot: "0", stable: "0" };
    }
    const estDOT = (lpToRemove * reserveDOT) / poolData.totalSupply;
    const estStable = (lpToRemove * reserveStable) / poolData.totalSupply;
    return {
      dot: Number(formatUnits(estDOT, 18)).toFixed(6),
      stable: Number(formatUnits(estStable, 6)).toFixed(6),
    };
  }, [lpToRemove, reserveDOT, reserveStable, poolData.totalSupply]);

  // Balance checks
  const dotBalance = getBalance(balances, "DOT");
  const stableBalance = getBalance(balances, selectedPool.stableSymbol);

  const insufficientDOT = useMemo(() => {
    if (!dotAmount || !isConnected) return false;
    try {
      const amt = parseUnits(dotAmount, 18);
      return dotBalance.raw !== undefined && amt > dotBalance.raw;
    } catch {
      return false;
    }
  }, [dotAmount, dotBalance.raw, isConnected]);

  const insufficientStable = useMemo(() => {
    if (!stableAmount || !isConnected) return false;
    try {
      const amt = parseUnits(stableAmount, 6);
      return stableBalance.raw !== undefined && amt > stableBalance.raw;
    } catch {
      return false;
    }
  }, [stableAmount, stableBalance.raw, isConnected]);

  // Add liquidity handler
  const handleAdd = useCallback(async () => {
    if (!dotAmount || !stableAmount) return;
    try {
      const amountDOT = parseUnits(dotAmount, 18);
      const amountToken = parseUnits(stableAmount, 6);
      await addLiquidity(stableAddress, amountToken, amountDOT, 50);
    } catch {
      // Error already handled in hook
    }
  }, [dotAmount, stableAmount, stableAddress, addLiquidity]);

  // Remove liquidity handler
  const handleRemove = useCallback(async () => {
    if (lpToRemove === 0n) return;
    // Apply 0.5% slippage to min amounts
    const estDOT = (lpToRemove * reserveDOT) / poolData.totalSupply;
    const estStable = (lpToRemove * reserveStable) / poolData.totalSupply;
    const amountETHMin = (estDOT * 9950n) / 10000n;
    const amountTokenMin = (estStable * 9950n) / 10000n;
    await removeLiquidity(
      stableAddress,
      pairAddress,
      lpToRemove,
      amountTokenMin,
      amountETHMin,
    );
  }, [
    lpToRemove,
    reserveDOT,
    reserveStable,
    poolData.totalSupply,
    stableAddress,
    pairAddress,
    removeLiquidity,
  ]);

  // Button logic
  const getButtonConfig = () => {
    if (!isConnected) {
      return {
        text: "Connect Wallet",
        action: () => open(),
        enabled: true,
      };
    }
    if (isWrongNetwork) {
      return {
        text: "Switch Network",
        action: () => switchToPolkadotHub(),
        enabled: !isSwitching,
      };
    }
    if (status === "approving" || status === "executing") {
      return {
        text:
          status === "approving" ? "Approving..." : "Sending transaction...",
        action: undefined,
        enabled: false,
      };
    }
    if (tab === "add") {
      if (insufficientDOT) return { text: "Insufficient DOT balance", action: undefined, enabled: false };
      if (insufficientStable)
        return {
          text: `Insufficient ${selectedPool.stableSymbol} balance`,
          action: undefined,
          enabled: false,
        };
      const hasDot = parseFloat(dotAmount) > 0;
      const hasStable = parseFloat(stableAmount) > 0;
      if (!hasDot || !hasStable)
        return { text: "Enter an amount", action: undefined, enabled: false };
      return { text: "Add Liquidity", action: handleAdd, enabled: true };
    } else {
      if (poolData.userLpBalance === 0n)
        return {
          text: "No LP tokens to remove",
          action: undefined,
          enabled: false,
        };
      if (removePercent === 0)
        return {
          text: "Select amount to remove",
          action: undefined,
          enabled: false,
        };
      return { text: "Remove Liquidity", action: handleRemove, enabled: true };
    }
  };

  const button = getButtonConfig();

  return (
    <div className="relative w-full max-w-[440px]">
      {/* Glow */}
      <div className="absolute -inset-3 -z-10 rounded-3xl bg-gradient-to-br from-pink-500/15 via-purple-500/10 to-pink-500/5 blur-2xl" />

      <div className="glass-card rounded-3xl p-5 sm:p-6">
        {/* Tab toggle */}
        <div className="mb-5 flex rounded-xl bg-white/[0.04] p-1">
          {(["add", "remove"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-semibold transition-all duration-150",
                tab === t
                  ? "bg-white/[0.08] text-white shadow-sm"
                  : "text-gray-500 hover:text-gray-300",
              )}
            >
              {t === "add" ? (
                <Plus className="size-3.5" />
              ) : (
                <Minus className="size-3.5" />
              )}
              {t === "add" ? "Add" : "Remove"}
            </button>
          ))}
        </div>

        {/* Pool selector */}
        <div className="relative mb-5">
          <button
            onClick={() => setShowPoolSelect(!showPoolSelect)}
            className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 transition-colors duration-150 hover:border-white/[0.12]"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex -space-x-1.5">
                <TokenIcon symbol="DOT" size={5} />
                <TokenIcon symbol={selectedPool.stableSymbol} size={5} />
              </div>
              <span className="text-sm font-semibold text-white">
                {selectedPool.label}
              </span>
            </div>
            <ChevronDown
              className={cn(
                "size-4 text-gray-500 transition-transform duration-150",
                showPoolSelect && "rotate-180",
              )}
            />
          </button>

          <AnimatePresence>
            {showPoolSelect && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="absolute top-full z-20 mt-1 w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#12121a] shadow-xl"
              >
                {POOL_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => {
                      setPool(opt.value);
                      onPoolChange?.(opt.value);
                      setShowPoolSelect(false);
                    }}
                    className={cn(
                      "flex w-full items-center gap-2.5 px-4 py-3 text-sm transition-colors duration-150 hover:bg-white/[0.06]",
                      pool === opt.value
                        ? "text-white"
                        : "text-gray-400",
                    )}
                  >
                    <div className="flex -space-x-1.5">
                      <TokenIcon symbol="DOT" size={5} />
                      <TokenIcon symbol={opt.stableSymbol} size={5} />
                    </div>
                    {opt.label}
                    {pool === opt.value && (
                      <Check className="ml-auto size-4 text-pink-500" />
                    )}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Tab content */}
        <AnimatePresence mode="wait">
          {tab === "add" ? (
            <motion.div
              key="add"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.15 }}
            >
              {/* Empty pool warning */}
              {poolData.isEmptyPool && (
                <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-4 py-3">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
                  <p className="text-xs leading-relaxed text-amber-400/90">
                    You are setting the initial price ratio for this pool.
                    The ratio of tokens you provide determines the starting price.
                  </p>
                </div>
              )}

              {/* DOT input */}
              <div className="mb-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium uppercase text-gray-500">
                    DOT
                  </span>
                  {isConnected && (
                    <span className="font-mono text-xs tabular-nums text-gray-500">
                      Balance:{" "}
                      {parseFloat(dotBalance.formatted).toFixed(4)}
                    </span>
                  )}
                </div>
                <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 transition-colors duration-150 focus-within:border-white/[0.12]">
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0.0"
                      value={dotAmount}
                      onChange={(e) => handleDotAmountChange(e.target.value)}
                      className="font-mono min-w-0 flex-1 bg-transparent text-xl font-medium tabular-nums text-white outline-none placeholder:text-gray-700"
                    />
                    <div className="flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1.5">
                      <TokenIcon symbol="DOT" size={5} />
                      <span className="text-sm font-semibold text-white">
                        DOT
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Stablecoin input */}
              <div className="mb-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium uppercase text-gray-500">
                    {selectedPool.stableSymbol}
                  </span>
                  {isConnected && (
                    <span className="font-mono text-xs tabular-nums text-gray-500">
                      Balance:{" "}
                      {parseFloat(stableBalance.formatted).toFixed(4)}
                    </span>
                  )}
                </div>
                <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 transition-colors duration-150 focus-within:border-white/[0.12]">
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0.0"
                      value={stableAmount}
                      readOnly={!poolData.isEmptyPool}
                      onChange={(e) =>
                        handleStableAmountChange(e.target.value)
                      }
                      className={cn(
                        "font-mono min-w-0 flex-1 bg-transparent text-xl font-medium tabular-nums text-white outline-none placeholder:text-gray-700",
                        !poolData.isEmptyPool && "cursor-default",
                      )}
                    />
                    <div className="flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1.5">
                      <TokenIcon
                        symbol={selectedPool.stableSymbol}
                        size={5}
                      />
                      <span className="text-sm font-semibold text-white">
                        {selectedPool.stableSymbol}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="remove"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
            >
              {/* LP balance info */}
              <div className="mb-4 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Your LP tokens</span>
                  <span className="font-mono tabular-nums text-white">
                    {Number(formatUnits(poolData.userLpBalance, 18)).toFixed(
                      6,
                    )}
                  </span>
                </div>
              </div>

              {/* Percentage slider */}
              <div className="mb-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm text-gray-500">Amount to remove</span>
                  <span className="font-mono text-2xl font-bold tabular-nums text-white">
                    {removePercent}%
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={removePercent}
                  onChange={(e) =>
                    setRemovePercent(Number(e.target.value))
                  }
                  className="mb-3 w-full accent-pink-500"
                />

                <div className="flex gap-2">
                  {REMOVE_PRESETS.map((p) => (
                    <button
                      key={p}
                      onClick={() => setRemovePercent(p)}
                      className={cn(
                        "flex-1 rounded-lg py-2 text-xs font-semibold transition-colors duration-150",
                        removePercent === p
                          ? "bg-pink-500/20 text-pink-400"
                          : "bg-white/[0.04] text-gray-500 hover:text-gray-300",
                      )}
                    >
                      {p === 100 ? "Max" : `${p}%`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Estimated receive */}
              {removePercent > 0 && (
                <div className="mb-4 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-sm">
                  <div className="mb-1 text-xs font-medium uppercase text-gray-500">
                    Estimated receive
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">DOT</span>
                    <span className="font-mono tabular-nums text-white">
                      {estimatedRemove.dot}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">
                      {selectedPool.stableSymbol}
                    </span>
                    <span className="font-mono tabular-nums text-white">
                      {estimatedRemove.stable}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-white/[0.04] pt-2">
                    <span className="text-gray-500">Removing</span>
                    <span className="font-mono tabular-nums text-gray-400">
                      {Number(formatUnits(lpToRemove, 18)).toFixed(6)} LP
                    </span>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Transaction status */}
        {status !== "idle" && (
          <div
            className={cn(
              "mb-4 flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm",
              status === "success"
                ? "border border-emerald-500/20 bg-emerald-500/[0.06]"
                : status === "error"
                  ? "border border-red-500/20 bg-red-500/[0.06]"
                  : "border border-white/[0.06] bg-white/[0.02]",
            )}
          >
            {(status === "approving" || status === "executing") && (
              <Loader2 className="size-4 animate-spin text-pink-500" />
            )}
            {status === "success" && (
              <Check className="size-4 text-emerald-400" />
            )}
            {status === "error" && (
              <AlertTriangle className="size-4 text-red-400" />
            )}
            <div className="min-w-0 flex-1">
              {status === "approving" && (
                <span className="text-gray-300">
                  Approving token spend...
                </span>
              )}
              {status === "executing" && (
                <span className="text-gray-300">
                  Sending transaction...
                </span>
              )}
              {status === "success" && (
                <div className="flex items-center gap-2">
                  <span className="text-emerald-400">Transaction sent!</span>
                  {txHash && (
                    <a
                      href={getExplorerTxUrl(txHash)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-pink-400 hover:text-pink-300"
                    >
                      View on Blockscout
                      <ExternalLink className="size-3" />
                    </a>
                  )}
                </div>
              )}
              {status === "error" && (
                <span className="truncate text-red-400">
                  {error ?? "Transaction failed"}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Action button */}
        <button
          onClick={button.action}
          disabled={!button.enabled}
          className={cn(
            "w-full rounded-2xl py-4 text-base font-semibold transition-all duration-150",
            button.enabled
              ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-[0_0_24px_rgba(230,0,122,0.3)] hover:shadow-[0_0_32px_rgba(230,0,122,0.45)] hover:brightness-110 active:scale-[0.98]"
              : "border border-white/[0.06] bg-white/[0.04] text-gray-600",
          )}
        >
          {button.text}
        </button>
      </div>
    </div>
  );
}
