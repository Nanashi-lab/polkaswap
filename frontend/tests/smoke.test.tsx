import { describe, test, expect, vi } from "vitest";
import { TOKENS, SUPPORTED_TOKENS } from "@/config/tokens";
import type { Token, PriceData, PortfolioItem } from "@/types";

describe("UI-01: Smoke tests", () => {
  test("exports token configuration", () => {
    expect(SUPPORTED_TOKENS).toContain("DOT");
    expect(SUPPORTED_TOKENS).toContain("USDT");
    expect(SUPPORTED_TOKENS).toContain("USDC");
    expect(SUPPORTED_TOKENS).not.toContain("ETH");

    expect(TOKENS.DOT).toBeDefined();
    expect(TOKENS.USDT).toBeDefined();
    expect(TOKENS.USDC).toBeDefined();
    expect(TOKENS.WDOT).toBeDefined();
  });

  test("types are exported and well-formed", () => {
    // Type-check at compile time: these would fail TS if exports were wrong
    const token: Token = TOKENS.DOT;
    expect(token.symbol).toBe("DOT");
    expect(token.decimals).toBe(18);
    expect(token.coingeckoId).toBe("polkadot");

    // Verify PriceData shape
    const price: PriceData = {
      polkadot: { usd: 4.25, usd_24h_change: -2.5 },
    };
    expect(price.polkadot.usd).toBe(4.25);

    // Verify PortfolioItem shape
    const item: PortfolioItem = {
      symbol: "DOT",
      balance: 100,
      usdValue: 425,
      allocation: 40,
    };
    expect(item.symbol).toBe("DOT");
  });
});
