import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useSwapQuote } from "@/hooks/useSwapQuote";

// Mock wagmi's useReadContract
const mockUseReadContract = vi.fn();
vi.mock("wagmi", async () => {
  const actual = await vi.importActual("wagmi");
  return {
    ...actual,
    useReadContract: (...args: unknown[]) => mockUseReadContract(...args),
  };
});

describe("useSwapQuote", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: return nothing
    mockUseReadContract.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: null,
    });
  });

  it("returns amountOut from on-chain getAmountsOut call", () => {
    // First call = getAmountsOut, second call = getReserves
    mockUseReadContract
      .mockReturnValueOnce({
        data: [1000000000000000000n, 4250000n], // 1 DOT -> 4.25 USDT
        isLoading: false,
        error: null,
      })
      .mockReturnValueOnce({
        data: [100000000000000000000n, 425000000n, 0], // reserves + timestamp
        isLoading: false,
        error: null,
      });

    const { result } = renderHook(() =>
      useSwapQuote("DOT", "USDT", "1"),
    );

    expect(result.current.amountOut).toBe(4250000n);
  });

  it("computes price impact from reserves", () => {
    mockUseReadContract
      .mockReturnValueOnce({
        data: [1000000000000000000n, 4200000n],
        isLoading: false,
        error: null,
      })
      .mockReturnValueOnce({
        data: [100000000000000000000n, 425000000n, 0],
        isLoading: false,
        error: null,
      });

    const { result } = renderHook(() =>
      useSwapQuote("DOT", "USDT", "1"),
    );

    // Price impact should be a number >= 0
    expect(result.current.priceImpact).toBeGreaterThanOrEqual(0);
    expect(typeof result.current.priceImpact).toBe("number");
  });

  it("returns isEmptyPool when reserves are zero", () => {
    mockUseReadContract
      .mockReturnValueOnce({
        data: undefined,
        isLoading: false,
        error: null,
      })
      .mockReturnValueOnce({
        data: [0n, 0n, 0],
        isLoading: false,
        error: null,
      });

    const { result } = renderHook(() =>
      useSwapQuote("DOT", "USDT", "1"),
    );

    expect(result.current.isEmptyPool).toBe(true);
  });

  it("returns exchange rate normalized by decimals", () => {
    // DOT(18) -> USDT(6): 1 DOT = 4.25 USDT
    mockUseReadContract
      .mockReturnValueOnce({
        data: [1000000000000000000n, 4250000n],
        isLoading: false,
        error: null,
      })
      .mockReturnValueOnce({
        data: [100000000000000000000n, 425000000n, 0],
        isLoading: false,
        error: null,
      });

    const { result } = renderHook(() =>
      useSwapQuote("DOT", "USDT", "1"),
    );

    expect(result.current.exchangeRate).toBeCloseTo(4.25, 1);
  });

  it("is disabled when amountIn is zero", () => {
    const { result } = renderHook(() =>
      useSwapQuote("DOT", "USDT", "0"),
    );

    // Should not have called with enabled=true
    expect(result.current.amountOut).toBeUndefined();
    expect(result.current.exchangeRate).toBe(0);
  });
});
