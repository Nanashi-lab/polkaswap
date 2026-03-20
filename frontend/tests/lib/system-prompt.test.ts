import { describe, it, expect } from "vitest";
import { buildSystemPrompt, PromptContext } from "@/lib/system-prompt";

describe("buildSystemPrompt", () => {
  const fullContext: PromptContext = {
    balances: { DOT: "150.5", USDT: "1000.00", USDC: "500.00" },
    prices: {
      polkadot: { usd: 7.5, usd_24h_change: 3.21 },
      tether: { usd: 1.0, usd_24h_change: -0.01 },
    },
    targets: { DOT: 50, USDT: 30, USDC: 20 },
  };

  it("includes portfolio section with passed balances", () => {
    const prompt = buildSystemPrompt(fullContext);
    expect(prompt).toContain("User Portfolio");
    expect(prompt).toContain("DOT: 150.5");
    expect(prompt).toContain("USDT: 1000.00");
    expect(prompt).toContain("USDC: 500.00");
  });

  it("includes price data with 24h change", () => {
    const prompt = buildSystemPrompt(fullContext);
    expect(prompt).toContain("Current Prices");
    expect(prompt).toContain("polkadot: $7.5");
    expect(prompt).toContain("+3.21%");
    expect(prompt).toContain("-0.01%");
  });

  it("includes allocation targets as percentages", () => {
    const prompt = buildSystemPrompt(fullContext);
    expect(prompt).toContain("Allocation Targets");
    expect(prompt).toContain("DOT: 50%");
    expect(prompt).toContain("USDT: 30%");
    expect(prompt).toContain("USDC: 20%");
  });

  it("includes Polkadot knowledge keywords", () => {
    const prompt = buildSystemPrompt(fullContext);
    expect(prompt).toContain("Hub EVM");
    expect(prompt).toContain("Precompile");
    expect(prompt).toContain("Staking");
    expect(prompt).toContain("XCM");
    expect(prompt).toContain("OpenGov");
  });

  it("includes swap suggestion format guideline", () => {
    const prompt = buildSystemPrompt(fullContext);
    expect(prompt).toContain("**Swap [amount] [FROM] -> [TO]**");
  });

  it("handles empty balances gracefully", () => {
    const prompt = buildSystemPrompt({
      balances: {},
      prices: {},
      targets: {},
    });
    expect(prompt).toContain("Wallet not connected");
    expect(prompt).toContain("Price data unavailable");
    expect(prompt).toContain("No allocation targets set");
  });

  it("includes capabilities section", () => {
    const prompt = buildSystemPrompt(fullContext);
    expect(prompt).toContain("get_prices");
    expect(prompt).toContain("get_balances");
    expect(prompt).toContain("search_news");
  });
});
