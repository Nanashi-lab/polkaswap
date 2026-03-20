"use client";

import { useAllocationTargets } from "@/hooks/useAllocationTargets";
import { TOKENS, SUPPORTED_TOKENS } from "@/config/tokens";

export default function AllocationTargets() {
  const { targets, hasTargets, setTargets, updateTarget, resetTargets } =
    useAllocationTargets();

  // Initialize with equal allocation when user first interacts
  const handleInitialize = () => {
    const count = SUPPORTED_TOKENS.length;
    const base = Math.floor(100 / count);
    const remainder = 100 - base * count;
    const initial: Record<string, number> = {};
    SUPPORTED_TOKENS.forEach((symbol, i) => {
      initial[symbol] = base + (i < remainder ? 1 : 0);
    });
    setTargets(initial);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-balance text-lg font-bold text-gray-200">
          Target Allocation
        </h2>
        {hasTargets && (
          <button
            onClick={resetTargets}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-gray-400 transition-colors hover:bg-white/[0.06] hover:text-gray-200"
          >
            Reset
          </button>
        )}
      </div>

      {!hasTargets ? (
        <div className="glass-card flex flex-col items-center gap-4 rounded-2xl px-6 py-8 text-center">
          <p className="text-sm text-gray-500">
            Set your target allocation to track portfolio drift
          </p>
          <button
            onClick={handleInitialize}
            className="rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 px-5 py-2 text-sm font-semibold text-white shadow-lg transition-shadow hover:shadow-pink-500/25"
          >
            Set Targets
          </button>
        </div>
      ) : (
        <div className="glass-card space-y-5 rounded-2xl p-5">
          {SUPPORTED_TOKENS.map((symbol) => {
            const token = TOKENS[symbol];
            const color = token?.color ?? "#888888";
            const value = targets[symbol] ?? 0;

            return (
              <div key={symbol} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="size-3 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="text-sm font-semibold text-gray-200">
                      {symbol}
                    </span>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-gray-300">
                    {value}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={value}
                  onChange={(e) =>
                    updateTarget(symbol, Number(e.target.value))
                  }
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/[0.08] accent-current"
                  style={
                    {
                      accentColor: color,
                      "--slider-color": color,
                    } as React.CSSProperties
                  }
                />
              </div>
            );
          })}

          <div className="flex items-center justify-between border-t border-white/[0.06] pt-3">
            <span className="text-xs text-gray-500">Total</span>
            <span className="font-mono text-xs font-semibold tabular-nums text-gray-400">
              {Object.values(targets).reduce((s, v) => s + v, 0)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
