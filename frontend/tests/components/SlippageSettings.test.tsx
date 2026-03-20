import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SlippageSettings from "@/components/swap/SlippageSettings";

describe("SlippageSettings", () => {
  it("renders preset buttons for 0.5% and 1%", () => {
    render(
      <SlippageSettings
        slippageBps={50}
        onSlippageChange={vi.fn()}
        isOpen={true}
        onToggle={vi.fn()}
      />,
    );

    expect(screen.getByText("0.5%")).toBeInTheDocument();
    expect(screen.getByText("1%")).toBeInTheDocument();
  });

  it("calls onSlippageChange with 50 bps when 0.5% clicked", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();

    render(
      <SlippageSettings
        slippageBps={100}
        onSlippageChange={onChange}
        isOpen={true}
        onToggle={vi.fn()}
      />,
    );

    await user.click(screen.getByText("0.5%"));
    expect(onChange).toHaveBeenCalledWith(50);
  });

  it("calls onSlippageChange with 100 bps when 1% clicked", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();

    render(
      <SlippageSettings
        slippageBps={50}
        onSlippageChange={onChange}
        isOpen={true}
        onToggle={vi.fn()}
      />,
    );

    await user.click(screen.getByText("1%"));
    expect(onChange).toHaveBeenCalledWith(100);
  });

  it("allows custom input between 0.01% and 50%", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();

    render(
      <SlippageSettings
        slippageBps={50}
        onSlippageChange={onChange}
        isOpen={true}
        onToggle={vi.fn()}
      />,
    );

    const input = screen.getByPlaceholderText("Custom");
    await user.clear(input);
    await user.type(input, "2.5");

    expect(onChange).toHaveBeenCalledWith(250);
  });

  it("validates custom input rejects values outside range", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();

    render(
      <SlippageSettings
        slippageBps={50}
        onSlippageChange={onChange}
        isOpen={true}
        onToggle={vi.fn()}
      />,
    );

    const input = screen.getByPlaceholderText("Custom");
    await user.clear(input);
    // Type an invalid value (too high)
    await user.type(input, "99");

    // 99% is outside the 0.01-50 range, should not fire onChange for 99
    const calls = onChange.mock.calls;
    const lastValue = calls.length > 0 ? calls[calls.length - 1][0] : null;
    // The value 99 should not have been accepted (> 50%)
    expect(lastValue).not.toBe(9900);
  });
});
