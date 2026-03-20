import { NextResponse } from "next/server";

const COINGECKO_IDS = "polkadot,ethereum,tether,usd-coin";
const CACHE_TTL = 60_000; // 60 seconds

let cache: {
  data: Record<string, { usd: number; usd_24h_change: number }>;
  timestamp: number;
} | null = null;

export async function GET() {
  const now = Date.now();

  // Return cached data if fresh
  if (cache && now - cache.timestamp < CACHE_TTL) {
    return NextResponse.json(cache.data);
  }

  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${COINGECKO_IDS}&vs_currencies=usd&include_24hr_change=true`,
      { next: { revalidate: 60 } }
    );

    if (!res.ok) {
      throw new Error(`CoinGecko returned ${res.status}`);
    }

    const data = await res.json();
    cache = { data, timestamp: now };
    return NextResponse.json(data);
  } catch {
    // Return stale cache if available
    if (cache) {
      return NextResponse.json(cache.data);
    }
    // No cache at all - return 502
    return NextResponse.json(
      { error: "Failed to fetch prices" },
      { status: 502 }
    );
  }
}
