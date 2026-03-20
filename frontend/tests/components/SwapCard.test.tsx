import { describe, test, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SwapCard from "@/components/swap/SwapCard";
import { FALLBACK_PRICES } from "@/lib/prices";

// Mock usePrices to return fallback prices synchronously
vi.mock("@/hooks/usePrices", () => ({
  usePrices: () => ({
    prices: FALLBACK_PRICES,
    loading: false,
    error: null,
  }),
}));

// Mock useTokenBalances
vi.mock("@/hooks/useTokenBalances", () => ({
  useTokenBalances: () => ({
    balances: {
      dot: { raw: 5000000000000000000000n, formatted: "5000", isLoading: false },
      usdt: { raw: 1050000000n, formatted: "1050", isLoading: false },
      usdc: { raw: 530000000n, formatted: "530", isLoading: false },
    },
    isConnected: true,
    address: "0x1234567890abcdef1234567890abcdef12345678",
  }),
  getBalance: (balances: Record<string, { raw: bigint | undefined; formatted: string; isLoading: boolean }>, symbol: string) => {
    const key = symbol.toLowerCase();
    return balances[key] ?? { raw: undefined, formatted: "0", isLoading: false };
  },
}));

// Mock useNetworkGuard
vi.mock("@/hooks/useNetworkGuard", () => ({
  useNetworkGuard: () => ({
    isWrongNetwork: false,
    switchToPolkadotHub: vi.fn(),
    isSwitching: false,
  }),
}));

// Mock @reown/appkit/react
vi.mock("@reown/appkit/react", () => ({
  useAppKit: () => ({
    open: vi.fn(),
  }),
}));

// Mock useSwapQuote
vi.mock("@/hooks/useSwapQuote", () => ({
  useSwapQuote: () => ({
    amountOut: undefined,
    priceImpact: 0,
    exchangeRate: 0,
    reserves: undefined,
    isLoading: false,
    error: null,
    isEmptyPool: false,
  }),
}));

// Mock useSwap (used by SwapConfirmation)
vi.mock("@/hooks/useSwap", () => ({
  useSwap: () => ({
    execute: vi.fn(),
    status: "idle",
    txHash: undefined,
    approveTxHash: undefined,
    error: undefined,
    reset: vi.fn(),
  }),
}));

describe("SwapCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("renders swap card with two token inputs", () => {
    render(<SwapCard />);

    expect(screen.getByText("You pay")).toBeInTheDocument();
    expect(screen.getByText("You receive")).toBeInTheDocument();
    expect(screen.getAllByText("DOT").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("USDT").length).toBeGreaterThanOrEqual(1);
  });

  test("calculates exchange rate from prices when no on-chain quote", async () => {
    const user = userEvent.setup();
    render(<SwapCard />);

    const inputs = screen.getAllByPlaceholderText("0.0");
    const payInput = inputs[0];
    await user.type(payInput, "10");

    // Exchange rate should be displayed
    expect(screen.getByText(/1 DOT =/)).toBeInTheDocument();

    const allInputs = screen.getAllByPlaceholderText("0.0");
    const receiveInput = allInputs[1] as HTMLInputElement;
    expect(receiveInput.value).not.toBe("");
    expect(parseFloat(receiveInput.value)).toBeGreaterThan(0);
  });

  test("swap button shows Enter an amount when connected with no input", () => {
    render(<SwapCard />);

    const swapButton = screen.getByText("Enter an amount");
    expect(swapButton).toBeInTheDocument();
    expect(swapButton).toBeDisabled();
  });

  test("renders slippage settings gear icon", () => {
    render(<SwapCard />);
    expect(screen.getByLabelText("Slippage settings")).toBeInTheDocument();
  });

  test("shows swap header label", () => {
    render(<SwapCard />);
    expect(screen.getByText("Swap")).toBeInTheDocument();
  });
});
