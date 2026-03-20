"use client";

import Modal from "@/components/shared/Modal";
import { TOKENS, SUPPORTED_TOKENS } from "@/config/tokens";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface TokenSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (symbol: string) => void;
  selectedToken: string;
  balances?: Record<string, string>;
}

export default function TokenSelector({
  isOpen,
  onClose,
  onSelect,
  selectedToken,
  balances,
}: TokenSelectorProps) {
  function handleSelect(symbol: string) {
    onSelect(symbol);
    onClose();
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Select a token">
      <div className="flex flex-col gap-1.5">
        {SUPPORTED_TOKENS.map((symbol) => {
          const token = TOKENS[symbol];
          const isSelected = symbol === selectedToken;
          return (
            <button
              key={symbol}
              onClick={() => handleSelect(symbol)}
              className={cn(
                "flex items-center gap-4 rounded-2xl px-4 py-3.5 text-left transition-colors duration-150",
                isSelected
                  ? "border border-pink-500/20 bg-white/[0.08]"
                  : "border border-transparent hover:bg-white/[0.05]"
              )}
            >
              {/* Token icon */}
              <div
                className="flex size-10 items-center justify-center rounded-full text-sm font-bold text-white shadow-lg"
                style={{
                  backgroundColor: token.color,
                  boxShadow: `0 0 16px ${token.color}30`,
                }}
              >
                {symbol.charAt(0)}
              </div>

              {/* Token info */}
              <div className="flex-1">
                <div className="text-base font-semibold text-white">{token.symbol}</div>
                <div className="text-sm text-gray-500">{token.name}</div>
              </div>

              {/* Balance */}
              <div className="font-mono text-sm tabular-nums text-gray-400">
                {balances?.[symbol] ?? "--"}
              </div>

              {/* Selected indicator */}
              {isSelected && (
                <div className="flex size-5 items-center justify-center rounded-full bg-pink-500/20">
                  <Check className="size-3 text-pink-400" aria-hidden="true" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
