import deployments from "../../deployments.json";

export const CONTRACTS = {
  router: deployments.contracts.router as `0x${string}`,
  factory: deployments.contracts.factory as `0x${string}`,
  wdot: deployments.contracts.wdot as `0x${string}`,
  pairs: {
    DOT_USDT: deployments.pairs.DOT_USDT as `0x${string}`,
    DOT_USDC: deployments.pairs.DOT_USDC as `0x${string}`,
  },
  precompiles: {
    USDT: deployments.precompiles.USDT as `0x${string}`,
    USDC: deployments.precompiles.USDC as `0x${string}`,
  },
} as const;

export const BLOCKSCOUT_URL = "https://blockscout-testnet.polkadot.io";

/**
 * Get the token address for a given symbol.
 * DOT maps to WDOT contract address; USDT/USDC map to precompile addresses.
 */
function getTokenAddress(symbol: string): `0x${string}` {
  if (symbol === "DOT" || symbol === "WDOT") return CONTRACTS.wdot;
  if (symbol === "USDT") return CONTRACTS.precompiles.USDT;
  if (symbol === "USDC") return CONTRACTS.precompiles.USDC;
  throw new Error(`Unknown token: ${symbol}`);
}

/**
 * Build the swap path for a direct pair.
 * DOT maps to WDOT. Only direct pairs supported (DOT/USDT, DOT/USDC, and reverse).
 * Throws for unsupported pairs (e.g., USDT/USDC multi-hop).
 */
export function getSwapPath(
  fromSymbol: string,
  toSymbol: string,
): `0x${string}`[] {
  const from = getTokenAddress(fromSymbol);
  const to = getTokenAddress(toSymbol);

  // Validate: at least one side must be DOT/WDOT for direct pairs
  const fromIsDot = fromSymbol === "DOT" || fromSymbol === "WDOT";
  const toIsDot = toSymbol === "DOT" || toSymbol === "WDOT";

  if (!fromIsDot && !toIsDot) {
    throw new Error(
      `Unsupported pair: ${fromSymbol}/${toSymbol}. Only direct DOT pairs are supported.`,
    );
  }

  return [from, to];
}

/**
 * Get the pair contract address for two tokens.
 * Order-independent: getPairAddress("USDT", "DOT") === getPairAddress("DOT", "USDT")
 */
export function getPairAddress(
  tokenA: string,
  tokenB: string,
): `0x${string}` {
  const symbols = [tokenA, tokenB].sort();
  const key = symbols.includes("DOT") || symbols.includes("WDOT")
    ? symbols.includes("USDT") || symbols.includes("WDOT")
      ? null
      : null
    : null;

  // Normalize: check which stablecoin is in the pair
  const hasUSDT =
    symbols.includes("USDT") &&
    (symbols.includes("DOT") || symbols.includes("WDOT"));
  const hasUSDC =
    symbols.includes("USDC") &&
    (symbols.includes("DOT") || symbols.includes("WDOT"));

  if (hasUSDT) return CONTRACTS.pairs.DOT_USDT;
  if (hasUSDC) return CONTRACTS.pairs.DOT_USDC;

  throw new Error(`No pair found for ${tokenA}/${tokenB}`);
}

/**
 * Get the Blockscout explorer URL for a transaction hash.
 */
export function getExplorerTxUrl(txHash: string): string {
  return `${BLOCKSCOUT_URL}/tx/${txHash}`;
}
