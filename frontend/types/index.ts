export interface Token {
  symbol: string;
  name: string;
  decimals: number;
  icon: string;
  coingeckoId: string;
  color: string;
  address?: `0x${string}`;
  wdotAddress?: `0x${string}`;
}

export type PriceData = Record<
  string,
  { usd: number; usd_24h_change: number }
>;

export interface PortfolioItem {
  symbol: string;
  balance: number;
  usdValue: number;
  allocation: number;
}
