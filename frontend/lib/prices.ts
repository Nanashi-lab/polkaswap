import type { PriceData } from "@/types";

export const FALLBACK_PRICES: PriceData = {
  polkadot: { usd: 4.25, usd_24h_change: -2.5 },
  ethereum: { usd: 1850, usd_24h_change: 1.2 },
  tether: { usd: 1.0, usd_24h_change: 0.01 },
  "usd-coin": { usd: 1.0, usd_24h_change: -0.02 },
};

export function getTokenPrice(prices: PriceData, coingeckoId: string): number {
  return prices[coingeckoId]?.usd ?? 0;
}

export async function fetchPrices(): Promise<PriceData> {
  try {
    const res = await fetch("/api/prices");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    return FALLBACK_PRICES;
  }
}
