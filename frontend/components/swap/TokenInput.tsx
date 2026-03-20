"use client";

import { useState } from "react";
import { TOKENS } from "@/config/tokens";
import { ChevronDown } from "lucide-react";
import TokenSelector from "./TokenSelector";

interface TokenInputProps {
  token: string;
  amount: string;
  onAmountChange?: (value: string) => void;
  onTokenSelect: (symbol: string) => void;
  usdValue: number | null;
  label: string;
  readOnly?: boolean;
  balance?: string;
  balances?: Record<string, string>;
}

export default function TokenInput({
  token,
  amount,
  onAmountChange,
  onTokenSelect,
  usdValue,
  label,
  readOnly = false,
  balance,
  balances,
}: TokenInputProps) {
  const [selectorOpen, setSelectorOpen] = useState(false);
  const tokenData = TOKENS[token];

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium uppercase text-gray-500">
          {label}
        </span>
        {balance !== undefined && (
          <span className="font-mono text-xs tabular-nums text-gray-500">
            Balance: {balance}
          </span>
        )}
      </div>
      <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-4 transition-colors duration-150 focus-within:border-white/[0.12]">
        <div className="flex items-center justify-between gap-3">
          {/* Amount input */}
          <input
            type="text"
            inputMode="decimal"
            placeholder="0.0"
            value={amount}
            readOnly={readOnly}
            onChange={(e) => {
              const sanitized = e.target.value.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");
              if (/^[0-9]*\.?[0-9]*$/.test(sanitized)) {
                onAmountChange?.(sanitized);
              }
            }}
            className="font-mono min-w-0 flex-1 bg-transparent text-3xl font-medium tabular-nums text-white outline-none placeholder:text-gray-700"
          />

          {/* Token selector button */}
          <button
            onClick={() => setSelectorOpen(true)}
            aria-label={`Select token, currently ${token}`}
            className="flex shrink-0 items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.05] px-3.5 py-2 transition-colors duration-150 hover:border-white/[0.15] hover:bg-white/[0.08]"
          >
            <div
              className="flex size-7 items-center justify-center rounded-full text-xs font-bold text-white shadow-lg"
              style={{
                backgroundColor: tokenData?.color ?? "#888",
                boxShadow: `0 0 12px ${tokenData?.color ?? "#888"}40`,
              }}
            >
              {token.charAt(0)}
            </div>
            <span className="text-base font-semibold text-white">{token}</span>
            <ChevronDown className="size-4 text-gray-500" aria-hidden="true" />
          </button>
        </div>

        {/* USD value */}
        {usdValue !== null && usdValue > 0 && (
          <div className="mt-2 font-mono text-sm tabular-nums text-gray-600">
            ~${usdValue.toFixed(2)}
          </div>
        )}
      </div>

      <TokenSelector
        isOpen={selectorOpen}
        onClose={() => setSelectorOpen(false)}
        onSelect={(symbol) => {
          onTokenSelect(symbol);
          setSelectorOpen(false);
        }}
        selectedToken={token}
        balances={balances}
      />
    </div>
  );
}
