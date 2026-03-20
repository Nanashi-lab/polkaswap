import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { useAllocationTargets } from "@/hooks/useAllocationTargets";

const STORAGE_KEY = "polkswap-allocation-targets";

describe("useAllocationTargets", () => {
  let store: Record<string, string>;

  beforeEach(() => {
    store = {};
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(
      (key: string) => store[key] ?? null
    );
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(
      (key: string, value: string) => {
        store[key] = value;
      }
    );
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(
      (key: string) => {
        delete store[key];
      }
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns empty targets initially when no localStorage data", () => {
    const { result } = renderHook(() => useAllocationTargets());
    expect(result.current.targets).toEqual({});
    expect(result.current.hasTargets).toBe(false);
  });

  it("setTargets stores allocations and makes hasTargets true", () => {
    const { result } = renderHook(() => useAllocationTargets());

    act(() => {
      result.current.setTargets({ DOT: 50, USDT: 30, USDC: 20 });
    });

    expect(result.current.targets).toEqual({ DOT: 50, USDT: 30, USDC: 20 });
    expect(result.current.hasTargets).toBe(true);
    expect(store[STORAGE_KEY]).toBeDefined();
    const stored = JSON.parse(store[STORAGE_KEY]);
    expect(stored).toEqual({ DOT: 50, USDT: 30, USDC: 20 });
  });

  it("updateTarget auto-adjusts other tokens proportionally to maintain 100% sum", () => {
    const { result } = renderHook(() => useAllocationTargets());

    act(() => {
      result.current.setTargets({ DOT: 50, USDT: 30, USDC: 20 });
    });

    // Increase DOT to 60 -- USDT and USDC should shrink proportionally
    act(() => {
      result.current.updateTarget("DOT", 60);
    });

    const { DOT, USDT, USDC } = result.current.targets;
    expect(DOT).toBe(60);
    // USDT was 30/(30+20) = 60% of remaining; remaining is 40, so USDT = 24
    expect(USDT).toBe(24);
    // USDC was 20/(30+20) = 40% of remaining; remaining is 40, so USDC = 16
    expect(USDC).toBe(16);
    expect(DOT + USDT + USDC).toBe(100);
  });

  it("updateTarget gives remainder to single other token", () => {
    const { result } = renderHook(() => useAllocationTargets());

    act(() => {
      result.current.setTargets({ DOT: 70, USDT: 30 });
    });

    act(() => {
      result.current.updateTarget("DOT", 80);
    });

    expect(result.current.targets.DOT).toBe(80);
    expect(result.current.targets.USDT).toBe(20);
  });

  it("persists targets across hook re-initialization", () => {
    // Set targets in first render
    const { result: first, unmount } = renderHook(() =>
      useAllocationTargets()
    );
    act(() => {
      first.current.setTargets({ DOT: 40, USDT: 35, USDC: 25 });
    });
    unmount();

    // Re-render a new hook instance -- should read from localStorage
    const { result: second } = renderHook(() => useAllocationTargets());
    expect(second.current.targets).toEqual({ DOT: 40, USDT: 35, USDC: 25 });
    expect(second.current.hasTargets).toBe(true);
  });

  it("resetTargets clears localStorage and returns empty targets", () => {
    const { result } = renderHook(() => useAllocationTargets());

    act(() => {
      result.current.setTargets({ DOT: 50, USDT: 30, USDC: 20 });
    });
    expect(result.current.hasTargets).toBe(true);

    act(() => {
      result.current.resetTargets();
    });

    expect(result.current.targets).toEqual({});
    expect(result.current.hasTargets).toBe(false);
    expect(store[STORAGE_KEY]).toBeUndefined();
  });

  it("getDrift returns per-token drift values (current - target)", () => {
    const { result } = renderHook(() => useAllocationTargets());

    act(() => {
      result.current.setTargets({ DOT: 50, USDT: 30, USDC: 20 });
    });

    const drift = result.current.getDrift({ DOT: 60, USDT: 25, USDC: 15 });
    expect(drift.DOT).toBe(10); // overweight
    expect(drift.USDT).toBe(-5); // underweight
    expect(drift.USDC).toBe(-5); // underweight
  });

  it("getDrift returns positive for overweight, negative for underweight", () => {
    const { result } = renderHook(() => useAllocationTargets());

    act(() => {
      result.current.setTargets({ DOT: 33, USDT: 33, USDC: 34 });
    });

    const drift = result.current.getDrift({ DOT: 50, USDT: 20, USDC: 30 });
    expect(drift.DOT).toBeGreaterThan(0); // overweight
    expect(drift.USDT).toBeLessThan(0); // underweight
    expect(drift.USDC).toBeLessThan(0); // underweight
  });

  it("getDrift returns empty object when no targets set", () => {
    const { result } = renderHook(() => useAllocationTargets());
    const drift = result.current.getDrift({ DOT: 60, USDT: 25, USDC: 15 });
    expect(drift).toEqual({});
  });
});
