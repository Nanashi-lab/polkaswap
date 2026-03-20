import "@testing-library/jest-dom";
import { vi } from "vitest";

// --- wagmi mocks ---
vi.mock("wagmi", () => ({
  useAccount: vi.fn(() => ({
    isConnected: false,
    address: undefined,
  })),
  useBalance: vi.fn(() => ({
    data: undefined,
  })),
  useReadContract: vi.fn(() => ({
    data: undefined,
  })),
  useChainId: vi.fn(() => 420420417),
  useSwitchChain: vi.fn(() => ({
    switchChain: vi.fn(),
    isPending: false,
  })),
}));

// --- Reown AppKit mocks ---
vi.mock("@reown/appkit/react", () => ({
  useAppKit: vi.fn(() => ({
    open: vi.fn(),
  })),
  useAppKitAccount: vi.fn(() => ({
    address: undefined,
    isConnected: false,
  })),
}));

// --- Helper: simulate a connected wallet ---
export function mockConnectedWallet(address: string) {
  const wagmi = require("wagmi");
  const appkit = require("@reown/appkit/react");

  vi.mocked(wagmi.useAccount).mockReturnValue({
    isConnected: true,
    address,
    addresses: [address],
    chain: undefined,
    chainId: 420420417,
    connector: undefined,
    isConnecting: false,
    isDisconnected: false,
    isReconnecting: false,
    status: "connected",
  });

  vi.mocked(appkit.useAppKitAccount).mockReturnValue({
    address,
    isConnected: true,
    caipAddress: `eip155:420420417:${address}`,
    status: "connected",
  });
}

// --- Helper: simulate token balances ---
export function mockTokenBalances(balances: {
  dot?: bigint;
  usdt?: bigint;
  usdc?: bigint;
}) {
  const wagmi = require("wagmi");

  // Mock native DOT balance via useBalance
  if (balances.dot !== undefined) {
    vi.mocked(wagmi.useBalance).mockReturnValue({
      data: {
        value: balances.dot,
        decimals: 10,
        formatted: (Number(balances.dot) / 1e10).toString(),
        symbol: "DOT",
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });
  }

  // Mock ERC-20 precompile balances via useReadContract
  if (balances.usdt !== undefined || balances.usdc !== undefined) {
    vi.mocked(wagmi.useReadContract).mockImplementation((args: any) => {
      const addr = args?.address?.toLowerCase();
      // USDT precompile
      if (
        addr === "0x000007c000000000000000000000000001200000" &&
        balances.usdt !== undefined
      ) {
        return { data: balances.usdt, isLoading: false, isError: false };
      }
      // USDC precompile
      if (
        addr === "0x0000053900000000000000000000000001200000" &&
        balances.usdc !== undefined
      ) {
        return { data: balances.usdc, isLoading: false, isError: false };
      }
      return { data: undefined, isLoading: false, isError: false };
    });
  }
}
