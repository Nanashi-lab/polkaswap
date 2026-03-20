import type { Token } from "@/types";
import { CONTRACTS } from "@/lib/contracts";

export type { Token };

export const TOKENS: Record<string, Token> = {
  DOT: {
    symbol: "DOT",
    name: "Polkadot",
    decimals: 18,
    coingeckoId: "polkadot",
    icon: "DOT",
    color: "#E6007A",
    wdotAddress: CONTRACTS.wdot,
  },
  USDT: {
    symbol: "USDT",
    name: "Tether",
    decimals: 6,
    coingeckoId: "tether",
    icon: "USDT",
    color: "#26A17B",
    address: CONTRACTS.precompiles.USDT,
  },
  USDC: {
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
    coingeckoId: "usd-coin",
    icon: "USDC",
    color: "#2775CA",
    address: CONTRACTS.precompiles.USDC,
  },
  WDOT: {
    symbol: "WDOT",
    name: "Wrapped DOT",
    decimals: 18,
    coingeckoId: "polkadot",
    icon: "WDOT",
    color: "#E6007A",
    address: CONTRACTS.wdot,
  },
};

export const SUPPORTED_TOKENS = ["DOT", "USDT", "USDC"] as const;

export function getTokenIcon(symbol: string): { letter: string; color: string } {
  const token = TOKENS[symbol];
  return {
    letter: symbol.charAt(0),
    color: token?.color ?? "#888888",
  };
}
