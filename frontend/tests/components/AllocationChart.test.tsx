import { describe, test, expect, beforeAll } from "vitest";
import { render } from "@testing-library/react";
import AllocationChart from "@/components/portfolio/AllocationChart";
import type { PortfolioItem } from "@/types";

const TEST_PORTFOLIO: PortfolioItem[] = [
  { symbol: "DOT", balance: 500, usdValue: 2125.0, allocation: 45 },
  { symbol: "USDT", balance: 1050, usdValue: 1050.0, allocation: 30 },
  { symbol: "USDC", balance: 530, usdValue: 530.0, allocation: 15 },
  { symbol: "WDOT", balance: 60, usdValue: 255.0, allocation: 10 },
];

// Recharts requires ResizeObserver which jsdom doesn't provide
beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

describe("AllocationChart", () => {
  test("renders chart with portfolio data", () => {
    const { container } = render(<AllocationChart data={TEST_PORTFOLIO} />);
    // Recharts renders inside a ResponsiveContainer div
    const wrapper = container.querySelector(".recharts-responsive-container");
    expect(wrapper).toBeTruthy();
  });
});
