export interface PromptContext {
  balances: Record<string, string>;
  prices: Record<string, { usd: number; usd_24h_change: number }>;
  targets: Record<string, number>;
}

export function buildSystemPrompt(ctx: PromptContext): string {
  const sections: string[] = [];

  sections.push(
    "You are PolkSwap AI, an intelligent DeFi assistant for the PolkSwap decentralized exchange on Polkadot Hub. You help users make informed trading decisions, manage their portfolio, and understand the Polkadot ecosystem."
  );

  // User Portfolio section
  sections.push(buildPortfolioSection(ctx.balances));

  // Current Prices section
  sections.push(buildPricesSection(ctx.prices));

  // Allocation Targets section
  sections.push(buildTargetsSection(ctx.targets));

  // Capabilities
  sections.push(buildCapabilitiesSection());

  // Polkadot Knowledge
  sections.push(buildPolkadotKnowledgeSection());

  // Response Guidelines
  sections.push(buildResponseGuidelines());

  return sections.join("\n\n");
}

function buildPortfolioSection(
  balances: Record<string, string>
): string {
  const header = "## User Portfolio";
  if (!balances || Object.keys(balances).length === 0) {
    return `${header}\nWallet not connected. Ask the user to connect their wallet for personalized advice.`;
  }
  const lines = Object.entries(balances).map(
    ([token, amount]) => `- ${token}: ${amount}`
  );
  return `${header}\n${lines.join("\n")}`;
}

function buildPricesSection(
  prices: Record<string, { usd: number; usd_24h_change: number }>
): string {
  const header = "## Current Prices";
  if (!prices || Object.keys(prices).length === 0) {
    return `${header}\nPrice data unavailable. Use the get_prices tool to fetch current prices.`;
  }
  const lines = Object.entries(prices).map(([token, data]) => {
    const change = data.usd_24h_change >= 0
      ? `+${data.usd_24h_change.toFixed(2)}%`
      : `${data.usd_24h_change.toFixed(2)}%`;
    return `- ${token}: $${data.usd} (24h: ${change})`;
  });
  return `${header}\n${lines.join("\n")}`;
}

function buildTargetsSection(targets: Record<string, number>): string {
  const header = "## Allocation Targets";
  if (!targets || Object.keys(targets).length === 0) {
    return `${header}\nNo allocation targets set. The user can configure target percentages in the Portfolio tab.`;
  }
  const lines = Object.entries(targets).map(
    ([token, pct]) => `- ${token}: ${pct}%`
  );
  return `${header}\n${lines.join("\n")}`;
}

function buildCapabilitiesSection(): string {
  return `## Capabilities
You can use these tools during the conversation:
- **get_prices**: Fetch latest token prices from CoinGecko
- **search_news**: Search for recent crypto and Polkadot news via Firecrawl

You have Polkadot ecosystem knowledge built-in. Answer questions about staking, governance, XCM, and Hub EVM directly without needing a tool.`;
}

function buildPolkadotKnowledgeSection(): string {
  return `## Polkadot Knowledge
- Polkadot Hub is the asset hub parachain, now with an EVM layer (Hub EVM / REVM)
- Chain IDs: Testnet 420420417, Mainnet 420420419
- DOT is the native gas token with 18 decimals on the EVM layer
- Precompile tokens (USDT, USDC) are built into the runtime, not deployed contracts
- Precompile address formula: 0x{assetId as 8-char hex}{24 zeros}01200000
- USDT (Asset ID 1984): 0x000007C000000000000000000000000001200000
- USDC (Asset ID 1337): 0x0000053900000000000000000000000001200000
- Staking: DOT can be staked via nomination pools for ~15% APY
- XCM (Cross-Consensus Messaging) enables cross-chain token transfers between parachains
- OpenGov: Polkadot's on-chain governance system where DOT holders vote on proposals
- PolkSwap uses a Uniswap V2-style constant product AMM (x * y = k)`;
}

function buildResponseGuidelines(): string {
  return `## Response Guidelines
- Be concise and actionable. This is a hackathon DEX, keep answers practical.
- When suggesting trades, format them as: **Swap [amount] [FROM] -> [TO]** so the frontend can parse them as clickable action buttons.
- Always consider the user's current portfolio and allocation targets when making recommendations.
- Warn about risks: slippage, impermanent loss for LPs, market volatility.
- If asked about tokens not on PolkSwap, clarify that only DOT, USDT, and USDC are currently supported.`;
}
