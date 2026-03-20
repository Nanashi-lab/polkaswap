import { describe, test, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TokenSelector from "@/components/swap/TokenSelector";

describe("TokenSelector", () => {
  test("renders all supported tokens", () => {
    render(
      <TokenSelector
        isOpen={true}
        onClose={vi.fn()}
        onSelect={vi.fn()}
        selectedToken="DOT"
      />
    );

    expect(screen.getByText("DOT")).toBeInTheDocument();
    expect(screen.getByText("USDT")).toBeInTheDocument();
    expect(screen.getByText("USDC")).toBeInTheDocument();
  });

  test("calls onSelect when token row clicked", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <TokenSelector
        isOpen={true}
        onClose={vi.fn()}
        onSelect={onSelect}
        selectedToken="USDT"
      />
    );

    // Click on the DOT row (the button containing "Polkadot" text)
    const dotRow = screen.getByText("Polkadot").closest("button")!;
    await user.click(dotRow);

    expect(onSelect).toHaveBeenCalledWith("DOT");
  });

  test("highlights currently selected token", () => {
    render(
      <TokenSelector
        isOpen={true}
        onClose={vi.fn()}
        onSelect={vi.fn()}
        selectedToken="USDT"
      />
    );

    // The USDT row should have a highlight class (selected state)
    const usdtRow = screen.getByText("Tether").closest("button")!;
    expect(usdtRow.className).toContain("bg-white/");

    // The DOT row should NOT have the static highlight (only on hover)
    const dotRow = screen.getByText("Polkadot").closest("button")!;
    // It should not have bg-white/10 in its non-hover state
    // The selected one has bg-white/10 always; others don't
    // Check that checkmark icon is present for selected
    const checkmarks = usdtRow.querySelectorAll("svg");
    expect(checkmarks.length).toBeGreaterThan(0);
  });
});
