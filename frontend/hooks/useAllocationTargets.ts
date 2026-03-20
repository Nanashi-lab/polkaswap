"use client";

import { useState, useCallback, useEffect } from "react";

/**
 * localStorage key for allocation targets.
 * Data structure: Record<string, number> where keys are token symbols
 * and values are target percentages (0-100) that sum to 100.
 *
 * Used by the AI assistant in Phase 5 to read user's desired portfolio allocation.
 */
const STORAGE_KEY = "polkswap-allocation-targets";

/** Target allocation percentages per token symbol. Values 0-100, must sum to 100. */
export type AllocationTargets = Record<string, number>;

function loadFromStorage(): AllocationTargets {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null) return parsed;
    return {};
  } catch {
    return {};
  }
}

function saveToStorage(targets: AllocationTargets): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(targets));
}

function clearStorage(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}

export function useAllocationTargets() {
  const [targets, setTargetsState] = useState<AllocationTargets>(loadFromStorage);

  const hasTargets = Object.keys(targets).length > 0;

  // Sync to localStorage on every change
  useEffect(() => {
    if (Object.keys(targets).length > 0) {
      saveToStorage(targets);
    }
  }, [targets]);

  /** Set all targets at once. Values should sum to 100. */
  const setTargets = useCallback((newTargets: AllocationTargets) => {
    setTargetsState(newTargets);
    saveToStorage(newTargets);
  }, []);

  /**
   * Update a single token's target. Other tokens are proportionally adjusted
   * so that the total remains 100%.
   */
  const updateTarget = useCallback(
    (symbol: string, value: number) => {
      setTargetsState((prev) => {
        const otherSymbols = Object.keys(prev).filter((s) => s !== symbol);
        const remaining = 100 - value;

        if (otherSymbols.length === 0) {
          // Only one token
          const updated = { [symbol]: 100 };
          saveToStorage(updated);
          return updated;
        }

        if (otherSymbols.length === 1) {
          // Give the remainder to the single other token
          const updated = { ...prev, [symbol]: value, [otherSymbols[0]]: remaining };
          saveToStorage(updated);
          return updated;
        }

        // Multiple other tokens: distribute proportionally
        const otherTotal = otherSymbols.reduce((sum, s) => sum + (prev[s] || 0), 0);
        const updated: AllocationTargets = { [symbol]: value };

        if (otherTotal === 0) {
          // Edge case: all others are 0, distribute equally
          const each = Math.floor(remaining / otherSymbols.length);
          let leftover = remaining - each * otherSymbols.length;
          for (const s of otherSymbols) {
            updated[s] = each + (leftover > 0 ? 1 : 0);
            if (leftover > 0) leftover--;
          }
        } else {
          // Proportional distribution
          let allocated = 0;
          for (let i = 0; i < otherSymbols.length; i++) {
            const s = otherSymbols[i];
            if (i === otherSymbols.length - 1) {
              // Last one gets the remainder to avoid rounding errors
              updated[s] = remaining - allocated;
            } else {
              const share = Math.round((prev[s] / otherTotal) * remaining);
              updated[s] = share;
              allocated += share;
            }
          }
        }

        saveToStorage(updated);
        return updated;
      });
    },
    []
  );

  /** Clear all targets and remove from localStorage. */
  const resetTargets = useCallback(() => {
    setTargetsState({});
    clearStorage();
  }, []);

  /**
   * Compute per-token drift: current% - target%.
   * Positive = overweight, negative = underweight.
   * Returns empty object if no targets set.
   */
  const getDrift = useCallback(
    (currentAllocations: Record<string, number>): Record<string, number> => {
      if (!hasTargets) return {};
      const drift: Record<string, number> = {};
      for (const symbol of Object.keys(targets)) {
        const current = currentAllocations[symbol] ?? 0;
        drift[symbol] = current - targets[symbol];
      }
      return drift;
    },
    [hasTargets, targets]
  );

  return {
    targets,
    hasTargets,
    setTargets,
    updateTarget,
    resetTargets,
    getDrift,
  };
}
