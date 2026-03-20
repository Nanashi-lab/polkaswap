import { describe, it, expect } from "vitest";
import { parseSwapSuggestions } from "@/components/chat/SwapSuggestion";

describe("parseSwapSuggestions", () => {
  it("parses a single swap suggestion with ASCII arrow", () => {
    const result = parseSwapSuggestions("**Swap 50 DOT -> USDT**");
    expect(result).toEqual([{ amount: "50", from: "DOT", to: "USDT" }]);
  });

  it("parses a single swap suggestion with unicode arrow", () => {
    const result = parseSwapSuggestions("**Swap 50 DOT \u2192 USDT**");
    expect(result).toEqual([{ amount: "50", from: "DOT", to: "USDT" }]);
  });

  it("parses multiple swap suggestions in surrounding text", () => {
    const text =
      "Consider this: **Swap 100 DOT -> USDC** and also **Swap 25 USDT -> DOT**";
    const result = parseSwapSuggestions(text);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ amount: "100", from: "DOT", to: "USDC" });
    expect(result[1]).toEqual({ amount: "25", from: "USDT", to: "DOT" });
  });

  it("returns empty array when no suggestions found", () => {
    const result = parseSwapSuggestions("No suggestions here");
    expect(result).toEqual([]);
  });

  it("handles decimal amounts", () => {
    const result = parseSwapSuggestions("**Swap 1.5 DOT -> USDT**");
    expect(result).toEqual([{ amount: "1.5", from: "DOT", to: "USDT" }]);
  });
});
