import { describe, test, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import TokenBreakdown from "@/components/portfolio/TokenBreakdown";
import type { PortfolioItem } from "@/types";

const TEST_PORTFOLIO: PortfolioItem[] = [
  { symbol: "DOT", balance: 500, usdValue: 2125.0, allocation: 45 },
  { symbol: "USDT", balance: 1050, usdValue: 1050.0, allocation: 30 },
  { symbol: "USDC", balance: 530, usdValue: 530.0, allocation: 15 },
  { symbol: "WDOT", balance: 60, usdValue: 255.0, allocation: 10 },
];

const TEST_TOTAL_VALUE = 3960.0;

describe("TokenBreakdown", () => {
  test("renders token rows with allocation and value", () => {
    render(
      <TokenBreakdown data={TEST_PORTFOLIO} totalValue={TEST_TOTAL_VALUE} />
    );
    // DOT row should show allocation and USD value
    expect(screen.getByText("DOT")).toBeTruthy();
    expect(screen.getByText("45%")).toBeTruthy();
    expect(screen.getByText("$2,125.00")).toBeTruthy();
  });

  test("renders all 4 tokens", () => {
    render(
      <TokenBreakdown data={TEST_PORTFOLIO} totalValue={TEST_TOTAL_VALUE} />
    );
    expect(screen.getByText("DOT")).toBeTruthy();
    expect(screen.getByText("USDT")).toBeTruthy();
    expect(screen.getByText("USDC")).toBeTruthy();
    expect(screen.getByText("WDOT")).toBeTruthy();
  });
});
