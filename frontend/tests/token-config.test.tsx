import { describe, it, expect } from "vitest";
import { TOKENS } from "@/config/tokens";

describe("WALL-03: Token Config with Precompile Addresses", () => {
  it("USDT has correct precompile address", () => {
    expect((TOKENS.USDT as any).address).toBe(
      "0x000007C000000000000000000000000001200000"
    );
  });

  it("USDC has correct precompile address", () => {
    expect((TOKENS.USDC as any).address).toBe(
      "0x0000053900000000000000000000000001200000"
    );
  });

  it("USDT has hardcoded decimals of 6", () => {
    expect(TOKENS.USDT.decimals).toBe(6);
  });

  it("USDC has hardcoded decimals of 6", () => {
    expect(TOKENS.USDC.decimals).toBe(6);
  });

  it("DOT does not have a precompile address", () => {
    expect((TOKENS.DOT as any).address).toBeUndefined();
  });
});
