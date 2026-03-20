/**
 * Calculate the minimum amount out after applying slippage tolerance.
 * @param amountOut - Expected output amount (bigint)
 * @param slippageBps - Slippage in basis points (50 = 0.5%, 100 = 1%)
 * @returns Minimum acceptable output amount
 */
export function calculateAmountOutMin(
  amountOut: bigint,
  slippageBps: number,
): bigint {
  return (amountOut * BigInt(10000 - slippageBps)) / 10000n;
}

/**
 * Calculate price impact as a percentage.
 * Compares execution price to spot price from reserves.
 * @returns Price impact percentage (0-100), always non-negative
 */
export function calculatePriceImpact(
  amountIn: bigint,
  amountOut: bigint,
  reserveIn: bigint,
  reserveOut: bigint,
  decimalsIn: number,
  decimalsOut: number,
): number {
  if (amountIn === 0n || reserveIn === 0n || reserveOut === 0n) return 0;

  // Spot price = reserveOut / reserveIn (decimal-normalized)
  const spotPrice =
    Number(reserveOut) / 10 ** decimalsOut /
    (Number(reserveIn) / 10 ** decimalsIn);

  // Execution price = amountOut / amountIn (decimal-normalized)
  const execPrice =
    Number(amountOut) / 10 ** decimalsOut /
    (Number(amountIn) / 10 ** decimalsIn);

  // Price impact = 1 - (executionPrice / spotPrice)
  return Math.max(0, (1 - execPrice / spotPrice) * 100);
}

/**
 * Get the deadline timestamp for a swap transaction.
 * @param minutes - Minutes until deadline (default 20)
 * @returns Unix timestamp as bigint
 */
export function getDeadline(minutes: number = 20): bigint {
  return BigInt(Math.floor(Date.now() / 1000) + minutes * 60);
}

/**
 * Get the correct Router function name for a swap.
 * DOT uses *ETH functions (auto-wrapping via WDOT).
 */
export function getSwapFunctionName(
  fromSymbol: string,
  toSymbol: string,
): "swapExactETHForTokens" | "swapExactTokensForETH" | "swapExactTokensForTokens" {
  if (fromSymbol === "DOT") return "swapExactETHForTokens";
  if (toSymbol === "DOT") return "swapExactTokensForETH";
  return "swapExactTokensForTokens";
}

/**
 * Check if a token requires ERC-20 approval before swapping.
 * DOT is native and does not need approval; all others do.
 */
export function needsApproval(fromSymbol: string): boolean {
  return fromSymbol !== "DOT";
}
