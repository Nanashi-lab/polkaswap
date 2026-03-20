# PolkSwap AI

AI-powered decentralized token swap platform built natively for Polkadot Hub. Swap tokens through an on-chain AMM while an AI assistant analyzes your portfolio, fetches live market data, and recommends trades you can execute in one click.

Built for the **Polkadot Solidity Hackathon** (Track 1: EVM Smart Contract) — targeting DeFi and AI categories.

## Screenshots

| Portfolio Dashboard | AI Assistant | Liquidity |
|:---:|:---:|:---:|
| ![Portfolio](screenshots/001.png) | ![AI Chat](screenshots/002.png) | ![Liquidity](screenshots/003.png) |

## Features

- **Token Swaps** — Swap DOT, USDT, and USDC through a Uniswap V2 constant-product AMM deployed on Polkadot Hub
- **AI Assistant** — GPT-4o powered chat with real-time tool-calling: portfolio analysis, live news via Firecrawl, and clickable swap suggestions
- **Portfolio Dashboard** — Real on-chain balances with allocation targets, drift tracking, and visual breakdowns
- **Liquidity Provision** — Add/remove liquidity to pools, view reserves, LP balance, and pool share
- **Multi-Wallet Support** — MetaMask, SubWallet, Talisman, and Coinbase via Reown AppKit

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contracts | Solidity 0.8.28, Hardhat |
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS |
| Wallets | Reown AppKit, wagmi v2, viem v2 |
| AI | Vercel AI SDK v6, OpenAI GPT-4o, Firecrawl |
| Prices | CoinGecko API |
| Network | Polkadot Hub Testnet (Chain ID: 420420417) |

## Project Structure

```
polkadot/
├── contracts/                  # Solidity smart contracts
│   ├── core/
│   │   ├── PolkSwapERC20.sol   # LP token with EIP-2612 permit
│   │   ├── PolkSwapFactory.sol # Creates and tracks trading pairs
│   │   └── PolkSwapPair.sol    # AMM pair with constant product formula
│   ├── periphery/
│   │   ├── PolkSwapRouter.sol  # User-facing swap and liquidity functions
│   │   └── libraries/          # Math, swap helpers, safe transfer
│   ├── interfaces/             # Contract interfaces
│   ├── MockUSDT.sol            # Mintable test token for demo liquidity
│   └── WDOT.sol                # Wrapped DOT (ERC-20 wrapper for native DOT)
│
├── scripts/
│   ├── deploy.ts               # Deploy all core contracts to testnet
│   ├── seed-demo.ts            # Deploy MockUSDT, seed liquidity, test swap
│   ├── setup-pairs.ts          # Create pairs and seed with real USDT/USDC
│   └── computeHash.ts          # Compute init code hash for pair address derivation
│
├── test/
│   └── PolkSwap.test.ts        # Contract unit tests
│
├── frontend/
│   ├── app/
│   │   ├── page.tsx            # Swap page (default landing)
│   │   ├── ai/page.tsx         # AI chat assistant
│   │   ├── portfolio/page.tsx  # Portfolio dashboard
│   │   ├── liquidity/page.tsx  # Liquidity provision
│   │   ├── api/chat/route.ts   # AI streaming endpoint (serverless)
│   │   └── api/prices/route.ts # CoinGecko price proxy with caching
│   │
│   ├── components/
│   │   ├── swap/               # SwapCard, TokenSelector, SlippageSettings, etc.
│   │   ├── chat/               # ChatMessage, SwapSuggestion
│   │   ├── portfolio/          # AllocationChart, TokenBreakdown, DriftBadge
│   │   ├── liquidity/          # LiquidityCard, PoolStats
│   │   ├── layout/             # Navbar, Background, NetworkBanner
│   │   ├── wallet/             # ConnectPrompt
│   │   └── shared/             # Modal, ComingSoon
│   │
│   ├── hooks/                  # Custom React hooks
│   │   ├── useSwap.ts          # Execute on-chain swaps
│   │   ├── useSwapQuote.ts     # Real-time AMM quotes
│   │   ├── useTokenBalances.ts # Wallet balance fetching
│   │   ├── useLiquidity.ts     # Add/remove liquidity
│   │   ├── usePoolData.ts      # Pool reserves and LP data
│   │   ├── usePrices.ts        # CoinGecko price hook
│   │   ├── useAllocationTargets.ts # Portfolio target management
│   │   └── useNetworkGuard.ts  # Wrong network detection
│   │
│   ├── lib/
│   │   ├── contracts.ts        # Contract addresses from deployments.json
│   │   ├── ai-tools.ts         # AI tool definitions (get_prices, search_news)
│   │   ├── system-prompt.ts    # AI system prompt builder
│   │   ├── news.ts             # Firecrawl news search
│   │   ├── swap.ts             # Swap math utilities
│   │   ├── prices.ts           # Price helpers
│   │   └── abis/               # Contract ABIs (router, factory, pair, erc20)
│   │
│   ├── config/
│   │   ├── tokens.ts           # Token metadata (symbols, decimals, addresses)
│   │   └── wagmi.ts            # Wagmi + Reown AppKit configuration
│   │
│   ├── contexts/
│   │   └── Web3Provider.tsx    # Wallet provider wrapper
│   │
│   └── tests/                  # Vitest test suite
│
├── deployments.json            # Deployed contract addresses (auto-generated)
├── hardhat.config.ts           # Hardhat configuration
└── package.json                # Root dependencies (Hardhat + Solidity tooling)
```

## Prerequisites

- **Node.js** v22.5+ (required for `@parity/hardhat-polkadot`)
- **npm** v9+
- A wallet with testnet PAS tokens from https://faucet.polkadot.io/

## Environment Variables

Create `frontend/.env.local`:

```env
# Reown/WalletConnect project ID (free at https://cloud.reown.com)
NEXT_PUBLIC_REOWN_PROJECT_ID=your_project_id

# OpenAI API key (for AI chat)
OPENAI_API_KEY=sk-your_key

# Firecrawl API key (for news search, free at https://firecrawl.dev)
FIRECRAWL_API_KEY=fc-your_key
```

Set the deployer private key for Hardhat (stored securely, not in .env):

```bash
npx hardhat vars set PRIVATE_KEY
```

## Setup & Run

### 1. Install dependencies

```bash
# Root (Hardhat + Solidity)
npm install

# Frontend
cd frontend && npm install
```

### 2. Deploy contracts to testnet

```bash
# Compile contracts
npx hardhat compile

# Deploy core contracts (Factory, Router, WDOT, pairs)
npx hardhat run scripts/deploy.ts --network polkadotTestnet

# Deploy MockUSDT, seed liquidity, verify swap
# (Needed because testnet faucet only gives PAS, not USDT/USDC)
npx hardhat run scripts/seed-demo.ts --network polkadotTestnet
```

> **Note:** Polkadot Hub testnet can be slow. Each transaction may take 1-3 minutes to confirm. The scripts use a 5-minute timeout per transaction.

### 3. Start the frontend

```bash
cd frontend
npm run dev
```

Open http://localhost:3000.

## How It Works

### AMM (Automated Market Maker)

PolkSwap uses a **Uniswap V2 constant-product formula** (`x * y = k`). The AMM contracts are written from scratch in Solidity:

- **Factory** creates and tracks trading pairs
- **Pair** holds token reserves and executes swaps using the constant product formula
- **Router** provides user-facing functions (swap, add/remove liquidity) with safety checks
- **WDOT** wraps native DOT into an ERC-20 so it can be used in pairs

### AI Assistant

The AI chat uses the **Vercel AI SDK v6** with OpenAI GPT-4o:

1. User sends a message
2. The system prompt is built with the user's wallet balances, token prices, and allocation targets
3. GPT-4o streams a response, optionally calling tools mid-conversation:
   - `get_prices` — fetches live token prices from CoinGecko
   - `search_news` — searches crypto news via Firecrawl
4. Trading suggestions are formatted as clickable buttons that pre-fill the swap form

### MockUSDT

The testnet faucet only provides native PAS tokens. Since there's no way to get testnet USDT/USDC, we deploy a **MockUSDT** contract — a simple mintable ERC-20 with 6 decimals. The `seed-demo.ts` script deploys it, mints tokens, creates a DOT/MockUSDT pair, seeds liquidity, and updates `deployments.json` so the frontend uses it automatically.

## Network Details

| | Testnet | Mainnet |
|---|---------|---------|
| Chain ID | 420420417 | 420420419 |
| RPC | https://services.polkadothub-rpc.com/testnet | https://eth-rpc.polkadot.io/ |
| Explorer | https://blockscout-testnet.polkadot.io/ | https://blockscout.polkadot.io/ |
| Faucet | https://faucet.polkadot.io/ | — |
| Currency | PAS | DOT |

## License

MIT
