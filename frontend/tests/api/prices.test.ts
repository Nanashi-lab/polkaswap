import { describe, test, expect, vi, beforeEach } from "vitest";
import { FALLBACK_PRICES, getTokenPrice, fetchPrices } from "@/lib/prices";

describe("UI-03: Price API tests", () => {
  test("FALLBACK_PRICES has all required tokens", () => {
    expect(FALLBACK_PRICES).toHaveProperty("polkadot");
    expect(FALLBACK_PRICES).toHaveProperty("ethereum");
    expect(FALLBACK_PRICES).toHaveProperty("tether");
    expect(FALLBACK_PRICES).toHaveProperty("usd-coin");
  });

  test("getTokenPrice returns number for valid token", () => {
    const price = getTokenPrice(FALLBACK_PRICES, "polkadot");
    expect(typeof price).toBe("number");
    expect(price).toBeGreaterThan(0);
  });

  test("getTokenPrice returns 0 for unknown token", () => {
    const price = getTokenPrice(FALLBACK_PRICES, "unknown-token");
    expect(price).toBe(0);
  });

  describe("fetchPrices", () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    test("fetchPrices returns price data on success", async () => {
      const mockData = {
        polkadot: { usd: 5.0, usd_24h_change: 1.5 },
        ethereum: { usd: 2000, usd_24h_change: -0.5 },
        tether: { usd: 1.0, usd_24h_change: 0.01 },
        "usd-coin": { usd: 1.0, usd_24h_change: -0.01 },
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockData),
      });

      const prices = await fetchPrices();
      expect(prices).toEqual(mockData);
      expect(prices.polkadot.usd).toBe(5.0);
    });

    test("fetchPrices returns fallback on failure", async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error("Network error"));

      const prices = await fetchPrices();
      expect(prices).toEqual(FALLBACK_PRICES);
    });
  });
});
