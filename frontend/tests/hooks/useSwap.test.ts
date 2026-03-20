import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useSwap } from "@/hooks/useSwap";

// Mock wagmi
const mockWriteContractAsync = vi.fn();
vi.mock("wagmi", async () => {
  const actual = await vi.importActual("wagmi");
  return {
    ...actual,
    useAccount: () => ({
      address: "0x1234567890abcdef1234567890abcdef12345678" as `0x${string}`,
      isConnected: true,
    }),
    useWriteContract: () => ({
      writeContractAsync: mockWriteContractAsync,
    }),
    useWaitForTransactionReceipt: () => ({
      data: undefined,
      isLoading: false,
    }),
  };
});

describe("useSwap", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockWriteContractAsync.mockResolvedValue(
      "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890" as `0x${string}`,
    );
  });

  it("starts in idle status", () => {
    const { result } = renderHook(() => useSwap());
    expect(result.current.status).toBe("idle");
    expect(result.current.txHash).toBeUndefined();
    expect(result.current.error).toBeUndefined();
  });

  it("skips approve step when swapping from DOT (native)", async () => {
    const { result } = renderHook(() => useSwap());

    await act(async () => {
      await result.current.execute({
        fromSymbol: "DOT",
        toSymbol: "USDT",
        amountIn: "1",
        amountOut: 4250000n,
        slippageBps: 50,
      });
    });

    // Should only call writeContractAsync once (swap, no approve)
    expect(mockWriteContractAsync).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("success");
    expect(result.current.approveTxHash).toBeUndefined();
  });

  it("calls approve then swap for token->DOT swaps", async () => {
    const { result } = renderHook(() => useSwap());

    await act(async () => {
      await result.current.execute({
        fromSymbol: "USDT",
        toSymbol: "DOT",
        amountIn: "100",
        amountOut: 23529411764705882352n,
        slippageBps: 50,
      });
    });

    // Should call writeContractAsync twice (approve + swap)
    expect(mockWriteContractAsync).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe("success");
  });

  it("returns txHash on successful swap", async () => {
    const expectedHash =
      "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890" as `0x${string}`;
    const { result } = renderHook(() => useSwap());

    await act(async () => {
      await result.current.execute({
        fromSymbol: "DOT",
        toSymbol: "USDT",
        amountIn: "1",
        amountOut: 4250000n,
        slippageBps: 50,
      });
    });

    expect(result.current.txHash).toBe(expectedHash);
  });

  it("transitions to error status on revert", async () => {
    mockWriteContractAsync.mockRejectedValue(new Error("execution reverted"));
    const { result } = renderHook(() => useSwap());

    await act(async () => {
      await result.current.execute({
        fromSymbol: "DOT",
        toSymbol: "USDT",
        amountIn: "1",
        amountOut: 4250000n,
        slippageBps: 50,
      });
    });

    expect(result.current.status).toBe("error");
    expect(result.current.error).toContain("execution reverted");
  });

  it("reset returns to idle status", async () => {
    mockWriteContractAsync.mockRejectedValue(new Error("fail"));
    const { result } = renderHook(() => useSwap());

    await act(async () => {
      await result.current.execute({
        fromSymbol: "DOT",
        toSymbol: "USDT",
        amountIn: "1",
        amountOut: 4250000n,
        slippageBps: 50,
      });
    });

    expect(result.current.status).toBe("error");

    act(() => {
      result.current.reset();
    });

    expect(result.current.status).toBe("idle");
    expect(result.current.error).toBeUndefined();
  });
});
