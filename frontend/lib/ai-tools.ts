import { tool } from "ai";
import { z } from "zod";
import { searchNews } from "./news";

export const aiTools = {
  get_prices: tool({
    description:
      "Fetch current token prices (DOT, ETH, USDT, USDC) from CoinGecko",
    inputSchema: z.object({
      _reason: z.string().optional().describe("Why prices are needed"),
    }),
    execute: async () => {
      try {
        const baseUrl =
          process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
        const res = await fetch(`${baseUrl}/api/prices`);
        if (!res.ok) return { error: "Failed to fetch prices" };
        return await res.json();
      } catch (e) {
        console.error("[tool:get_prices] error:", e);
        return { error: "Failed to fetch prices" };
      }
    },
  }),

  search_news: tool({
    description:
      "Search for recent crypto and Polkadot ecosystem news articles using Firecrawl",
    inputSchema: z.object({
      query: z.string().describe("Search query for crypto/Polkadot news"),
    }),
    execute: async ({ query }) => {
      try {
        console.log("[tool:search_news] searching for:", query);
        const results = await searchNews(query);
        console.log("[tool:search_news] got", results.length, "results");
        return { results };
      } catch (e) {
        console.error("[tool:search_news] error:", e);
        return { results: [], error: "News search failed" };
      }
    },
  }),
};
