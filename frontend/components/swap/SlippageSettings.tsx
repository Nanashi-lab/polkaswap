"use client";

import { useState } from "react";
import { Settings } from "lucide-react";
import { cn } from "@/lib/utils";

interface SlippageSettingsProps {
  slippageBps: number;
  onSlippageChange: (bps: number) => void;
  isOpen: boolean;
  onToggle: () => void;
}

const PRESETS = [
  { label: "0.5%", bps: 50 },
  { label: "1%", bps: 100 },
];

export default function SlippageSettings({
  slippageBps,
  onSlippageChange,
  isOpen,
  onToggle,
}: SlippageSettingsProps) {
  const [customValue, setCustomValue] = useState("");
  const isCustom = !PRESETS.some((p) => p.bps === slippageBps);

  function handleCustomChange(value: string) {
    setCustomValue(value);
    const num = parseFloat(value);
    if (!isNaN(num) && num >= 0.01 && num <= 50) {
      onSlippageChange(Math.round(num * 100));
    }
  }

  function handlePresetClick(bps: number) {
    setCustomValue("");
    onSlippageChange(bps);
  }

  return (
    <div className="relative">
      {/* Gear icon button */}
      <button
        onClick={onToggle}
        className="rounded-lg p-1.5 text-gray-500 transition-colors hover:text-white"
        aria-label="Slippage settings"
      >
        <Settings className="size-4" />
      </button>

      {/* Floating settings panel */}
      {isOpen && (
        <div className="absolute right-0 top-full z-10 mt-3 w-72 rounded-2xl border border-white/[0.06] bg-[#12121a] p-4 shadow-xl">
          <div className="mb-3 text-xs font-medium uppercase text-gray-500">
            Slippage Tolerance
          </div>
          <div className="flex items-center gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.bps}
                onClick={() => handlePresetClick(preset.bps)}
                className={cn(
                  "rounded-xl px-4 py-2 text-sm font-medium transition-all",
                  slippageBps === preset.bps && !isCustom
                    ? "bg-pink-500/20 text-pink-400 ring-1 ring-pink-500/30"
                    : "bg-white/[0.04] text-gray-400 hover:bg-white/[0.08] hover:text-white",
                )}
              >
                {preset.label}
              </button>
            ))}
            <div className="relative flex-1">
              <input
                type="text"
                inputMode="decimal"
                placeholder="Custom"
                value={isCustom && !customValue ? (slippageBps / 100).toString() : customValue}
                onChange={(e) => handleCustomChange(e.target.value)}
                className={cn(
                  "w-full rounded-xl border bg-white/[0.04] px-3 py-2 text-sm text-white placeholder-gray-600 outline-none transition-all",
                  isCustom
                    ? "border-pink-500/30"
                    : "border-white/[0.06] focus:border-pink-500/30",
                )}
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">
                %
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
