import { describe, it, expect } from "vitest";
import { aiTools } from "@/lib/ai-tools";

describe("aiTools", () => {
  it("has get_prices, get_balances, and search_news keys", () => {
    expect(aiTools).toHaveProperty("get_prices");
    expect(aiTools).toHaveProperty("get_balances");
    expect(aiTools).toHaveProperty("search_news");
  });

  it("get_prices has description and parameters", () => {
    expect(aiTools.get_prices.description).toBeDefined();
    expect(aiTools.get_prices.description).toContain("prices");
    expect(aiTools.get_prices.parameters).toBeDefined();
  });

  it("get_balances has description and parameters", () => {
    expect(aiTools.get_balances.description).toBeDefined();
    expect(aiTools.get_balances.description).toContain("balances");
    expect(aiTools.get_balances.parameters).toBeDefined();
  });

  it("search_news has description and parameters", () => {
    expect(aiTools.search_news.description).toBeDefined();
    expect(aiTools.search_news.description).toContain("news");
    expect(aiTools.search_news.parameters).toBeDefined();
  });

  it("exports exactly three tools", () => {
    expect(Object.keys(aiTools)).toHaveLength(3);
  });
});
