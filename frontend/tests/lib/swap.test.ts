import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  calculateAmountOutMin,
  calculatePriceImpact,
  getDeadline,
  getSwapFunctionName,
  needsApproval,
} from "@/lib/swap";
import {
  CONTRACTS,
  getSwapPath,
  getPairAddress,
  getExplorerTxUrl,
  BLOCKSCOUT_URL,
} from "@/lib/contracts";

describe("swap math: calculateAmountOutMin", () => {
  it("applies 0.5% slippage (50 bps)", () => {
    expect(calculateAmountOutMin(1000000n, 50)).toBe(995000n);
  });

  it("applies 1% slippage (100 bps)", () => {
    expect(calculateAmountOutMin(1000000n, 100)).toBe(990000n);
  });

  it("applies 0% slippage", () => {
    expect(calculateAmountOutMin(1000000n, 0)).toBe(1000000n);
  });

  it("handles large amounts correctly", () => {
    const amount = 1000000000000000000n; // 1e18
    expect(calculateAmountOutMin(amount, 50)).toBe(995000000000000000n);
  });
});

describe("swap math: calculatePriceImpact", () => {
  it("returns ~0% for small trade relative to reserves", () => {
    // Small trade: 1 token in, large reserves
    const impact = calculatePriceImpact(
      1000000000000000000n, // 1 DOT (18 dec)
      4000000n, // ~4 USDT (6 dec)
      1000000000000000000000n, // 1000 DOT reserve
      4000000000n, // 4,000,000 USDT reserve (6 dec -> 4000 USDT)
      18,
      6,
    );
    // Small trade against large reserves -> low impact
    expect(impact).toBeLessThan(1);
    expect(impact).toBeGreaterThanOrEqual(0);
  });

  it("returns higher impact for larger trades", () => {
    const smallImpact = calculatePriceImpact(
      1000000000000000000n, // 1 DOT
      3990000n, // ~3.99 USDT
      100000000000000000000n, // 100 DOT reserve
      400000000n, // 400 USDT reserve (6 dec)
      18,
      6,
    );

    const largeImpact = calculatePriceImpact(
      50000000000000000000n, // 50 DOT (half the pool)
      133333333n, // ~133 USDT (heavily slipped)
      100000000000000000000n, // 100 DOT reserve
      400000000n, // 400 USDT reserve (6 dec)
      18,
      6,
    );

    expect(largeImpact).toBeGreaterThan(smallImpact);
  });

  it("never returns negative", () => {
    const impact = calculatePriceImpact(
      1000000000000000000n,
      4000000n,
      1000000000000000000000n,
      4000000000n,
      18,
      6,
    );
    expect(impact).toBeGreaterThanOrEqual(0);
  });
});

describe("swap math: getDeadline", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-19T00:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns bigint greater than current unix timestamp", () => {
    const deadline = getDeadline();
    const now = BigInt(Math.floor(Date.now() / 1000));
    expect(deadline).toBeGreaterThan(now);
  });

  it("defaults to 20 minutes in the future", () => {
    const deadline = getDeadline();
    const now = BigInt(Math.floor(Date.now() / 1000));
    expect(deadline - now).toBe(1200n); // 20 * 60 = 1200
  });

  it("accepts custom minutes", () => {
    const deadline = getDeadline(10);
    const now = BigInt(Math.floor(Date.now() / 1000));
    expect(deadline - now).toBe(600n); // 10 * 60 = 600
  });
});

describe("swap math: getSwapFunctionName", () => {
  it('returns "swapExactETHForTokens" when from is DOT', () => {
    expect(getSwapFunctionName("DOT", "USDT")).toBe("swapExactETHForTokens");
  });

  it('returns "swapExactTokensForETH" when to is DOT', () => {
    expect(getSwapFunctionName("USDT", "DOT")).toBe("swapExactTokensForETH");
  });

  it('returns "swapExactTokensForTokens" when neither is DOT', () => {
    expect(getSwapFunctionName("USDT", "USDC")).toBe(
      "swapExactTokensForTokens",
    );
  });
});

describe("swap math: needsApproval", () => {
  it("returns false for DOT (native token)", () => {
    expect(needsApproval("DOT")).toBe(false);
  });

  it("returns true for USDT", () => {
    expect(needsApproval("USDT")).toBe(true);
  });

  it("returns true for USDC", () => {
    expect(needsApproval("USDC")).toBe(true);
  });
});

describe("contracts: getSwapPath", () => {
  it("returns [WDOT, USDT] for DOT -> USDT", () => {
    const path = getSwapPath("DOT", "USDT");
    expect(path).toEqual([CONTRACTS.wdot, CONTRACTS.precompiles.USDT]);
  });

  it("returns [USDT, WDOT] for USDT -> DOT", () => {
    const path = getSwapPath("USDT", "DOT");
    expect(path).toEqual([CONTRACTS.precompiles.USDT, CONTRACTS.wdot]);
  });

  it("returns [WDOT, USDC] for DOT -> USDC", () => {
    const path = getSwapPath("DOT", "USDC");
    expect(path).toEqual([CONTRACTS.wdot, CONTRACTS.precompiles.USDC]);
  });

  it("returns [USDC, WDOT] for USDC -> DOT", () => {
    const path = getSwapPath("USDC", "DOT");
    expect(path).toEqual([CONTRACTS.precompiles.USDC, CONTRACTS.wdot]);
  });

  it("throws for unsupported pair", () => {
    expect(() => getSwapPath("USDT", "USDC")).toThrow();
  });
});

describe("contracts: getPairAddress", () => {
  it("returns DOT_USDT pair address", () => {
    const addr = getPairAddress("DOT", "USDT");
    expect(addr).toBe(CONTRACTS.pairs.DOT_USDT);
  });

  it("returns DOT_USDT pair for reversed order (USDT, DOT)", () => {
    const addr = getPairAddress("USDT", "DOT");
    expect(addr).toBe(CONTRACTS.pairs.DOT_USDT);
  });

  it("returns DOT_USDC pair address", () => {
    const addr = getPairAddress("DOT", "USDC");
    expect(addr).toBe(CONTRACTS.pairs.DOT_USDC);
  });
});

describe("contracts: getExplorerTxUrl", () => {
  it("returns correct Blockscout testnet URL", () => {
    expect(getExplorerTxUrl("0xabc")).toBe(
      "https://blockscout-testnet.polkadot.io/tx/0xabc",
    );
  });
});

describe("contracts: CONTRACTS object", () => {
  it("has router address", () => {
    expect(CONTRACTS.router).toMatch(/^0x/);
  });

  it("has factory address", () => {
    expect(CONTRACTS.factory).toMatch(/^0x/);
  });

  it("has wdot address", () => {
    expect(CONTRACTS.wdot).toMatch(/^0x/);
  });

  it("has pair addresses", () => {
    expect(CONTRACTS.pairs.DOT_USDT).toMatch(/^0x/);
    expect(CONTRACTS.pairs.DOT_USDC).toMatch(/^0x/);
  });

  it("has precompile addresses", () => {
    expect(CONTRACTS.precompiles.USDT).toMatch(/^0x/);
    expect(CONTRACTS.precompiles.USDC).toMatch(/^0x/);
  });
});
