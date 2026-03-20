/**
 * seed-demo.ts — Deploy MockUSDT, seed liquidity, and verify a test swap.
 *
 * This script is needed because the Polkadot Hub testnet faucet only gives
 * native PAS tokens — there is no way to get testnet USDT/USDC. We deploy
 * our own MockUSDT (mintable ERC-20) to create a working DOT/USDT pool.
 *
 * Prerequisites:
 *   1. Core contracts already deployed (run scripts/deploy.ts first)
 *   2. deployments.json exists with factory, router, wdot addresses
 *   3. PRIVATE_KEY set via: npx hardhat vars set PRIVATE_KEY
 *   4. Deployer wallet funded with PAS from https://faucet.polkadot.io/
 *
 * Usage:
 *   npx hardhat run scripts/seed-demo.ts --network polkadotTestnet
 *
 * Note: Polkadot Hub testnet can be very slow. Each transaction may take
 * 1-3 minutes to confirm. The script uses a 5-minute timeout per tx.
 */

import hre from "hardhat";
import {
  createWalletClient,
  createPublicClient,
  http,
  formatUnits,
  parseUnits,
  parseEther,
  defineChain,
  getContract,
  type Address,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import * as fs from "fs";
import * as path from "path";

const polkadotHubTestnet = defineChain({
  id: 420420417,
  name: "Polkadot Hub Testnet",
  nativeCurrency: { name: "PAS", symbol: "PAS", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://services.polkadothub-rpc.com/testnet"] },
  },
  blockExplorers: {
    default: {
      name: "Blockscout",
      url: "https://blockscout-testnet.polkadot.io/",
    },
  },
});

// Testnet can be slow — 5 min timeout per transaction
const TX_TIMEOUT = 300_000;
const TX_POLLING = 6_000;

// Liquidity amounts: 100 DOT + 400 MockUSDT (1 DOT ≈ 4 USDT)
const DOT_AMOUNT = parseEther("100");
const USDT_AMOUNT = parseUnits("400", 6);
const TEST_SWAP_AMOUNT = parseEther("1");

async function main() {
  console.log("=== PolkSwap Demo Seed (MockUSDT) ===\n");

  // Load deployer wallet
  const networkConfig = hre.network.config as any;
  const privateKey = networkConfig.accounts?.[0];
  if (!privateKey) throw new Error("PRIVATE_KEY not configured. Run: npx hardhat vars set PRIVATE_KEY");

  const account = privateKeyToAccount(`0x${privateKey.replace(/^0x/, "")}`);
  const rpcUrl = networkConfig.url;

  const publicClient = createPublicClient({
    chain: polkadotHubTestnet,
    transport: http(rpcUrl),
  });

  const walletClient = createWalletClient({
    account,
    chain: polkadotHubTestnet,
    transport: http(rpcUrl),
  });

  const deployer = account.address;
  const balance = await publicClient.getBalance({ address: deployer });
  console.log(`Deployer: ${deployer}`);
  console.log(`Balance: ${formatUnits(balance, 18)} PAS\n`);

  if (balance === 0n) {
    throw new Error("Deployer has zero balance. Fund via https://faucet.polkadot.io/");
  }

  // Load existing deployments
  const deploymentsPath = path.join(__dirname, "..", "deployments.json");
  if (!fs.existsSync(deploymentsPath)) {
    throw new Error("deployments.json not found. Run scripts/deploy.ts first.");
  }
  const deployments = JSON.parse(fs.readFileSync(deploymentsPath, "utf-8"));

  const WDOT_ADDRESS = deployments.contracts.wdot as Address;
  const FACTORY_ADDRESS = deployments.contracts.factory as Address;
  const ROUTER_ADDRESS = deployments.contracts.router as Address;

  console.log(`WDOT: ${WDOT_ADDRESS}`);
  console.log(`Factory: ${FACTORY_ADDRESS}`);
  console.log(`Router: ${ROUTER_ADDRESS}\n`);

  async function waitTx(hash: `0x${string}`) {
    return publicClient.waitForTransactionReceipt({
      hash,
      timeout: TX_TIMEOUT,
      pollingInterval: TX_POLLING,
    });
  }

  // Step 1: Deploy MockUSDT
  console.log("--- Step 1: Deploying MockUSDT ---");
  const artifact = await hre.artifacts.readArtifact("MockUSDT");
  const deployHash = await walletClient.deployContract({
    abi: artifact.abi,
    bytecode: artifact.bytecode as `0x${string}`,
  });
  console.log(`  tx: ${deployHash}`);
  const deployReceipt = await waitTx(deployHash);
  const mockUsdtAddress = deployReceipt.contractAddress!;
  console.log(`MockUSDT deployed: ${mockUsdtAddress}\n`);

  const mockUsdt = getContract({
    address: mockUsdtAddress,
    abi: artifact.abi,
    client: { public: publicClient, wallet: walletClient },
  });

  // Step 2: Mint MockUSDT to deployer
  console.log("--- Step 2: Minting 10,000 MockUSDT ---");
  const mintAmount = parseUnits("10000", 6);
  await waitTx(await mockUsdt.write.mint([deployer, mintAmount]));
  const usdtBal = await mockUsdt.read.balanceOf([deployer]);
  console.log(`Deployer MockUSDT balance: ${formatUnits(usdtBal as bigint, 6)}\n`);

  // Step 3: Create pair via Factory
  console.log("--- Step 3: Creating WDOT/MockUSDT pair ---");
  const factoryArtifact = await hre.artifacts.readArtifact("PolkSwapFactory");
  const factory = getContract({
    address: FACTORY_ADDRESS,
    abi: factoryArtifact.abi,
    client: { public: publicClient, wallet: walletClient },
  });

  let pairAddress = await factory.read.getPair([WDOT_ADDRESS, mockUsdtAddress]) as Address;
  if (pairAddress === "0x0000000000000000000000000000000000000000") {
    const tx = await factory.write.createPair([WDOT_ADDRESS, mockUsdtAddress]);
    await waitTx(tx);
    pairAddress = await factory.read.getPair([WDOT_ADDRESS, mockUsdtAddress]) as Address;
  }
  console.log(`DOT/MockUSDT pair: ${pairAddress}\n`);

  // Step 4: Approve Router + Add liquidity
  console.log("--- Step 4: Seeding liquidity ---");
  const routerArtifact = await hre.artifacts.readArtifact("PolkSwapRouter");
  const router = getContract({
    address: ROUTER_ADDRESS,
    abi: routerArtifact.abi,
    client: { public: publicClient, wallet: walletClient },
  });

  console.log("Approving Router for MockUSDT...");
  await waitTx(await mockUsdt.write.approve([ROUTER_ADDRESS, mintAmount]));

  const block = await publicClient.getBlock();
  const deadline = block.timestamp + 600n;

  console.log(`Adding ${formatUnits(DOT_AMOUNT, 18)} PAS + ${formatUnits(USDT_AMOUNT, 6)} MockUSDT...`);
  await waitTx(await router.write.addLiquidityETH(
    [mockUsdtAddress, USDT_AMOUNT, 0n, 0n, deployer, deadline],
    { value: DOT_AMOUNT }
  ));
  console.log("Liquidity added!\n");

  // Step 5: Test swap
  console.log("--- Step 5: Test swap (1 PAS -> MockUSDT) ---");
  const block2 = await publicClient.getBlock();
  const deadline2 = block2.timestamp + 600n;
  let swapSuccess = false;
  try {
    const swapTx = await router.write.swapExactETHForTokens(
      [0n, [WDOT_ADDRESS, mockUsdtAddress], deployer, deadline2],
      { value: TEST_SWAP_AMOUNT }
    );
    const receipt = await waitTx(swapTx);
    console.log(`Swap tx: ${swapTx}`);
    console.log(`Status: ${receipt.status}`);
    const newBal = await mockUsdt.read.balanceOf([deployer]);
    console.log(`MockUSDT balance after swap: ${formatUnits(newBal as bigint, 6)}`);
    console.log("Test swap successful!\n");
    swapSuccess = true;
  } catch (e: any) {
    console.error("Test swap failed:", e.message || e);
  }

  // Step 6: Update deployments.json
  console.log("--- Step 6: Updating deployments.json ---");
  deployments.mockTokens = { USDT: mockUsdtAddress };
  deployments.precompiles.USDT = mockUsdtAddress;
  deployments.pairs.DOT_USDT = pairAddress;
  deployments.liquiditySeeded = true;
  deployments.swapVerified = swapSuccess;
  deployments.deployedAt = new Date().toISOString();

  fs.writeFileSync(deploymentsPath, JSON.stringify(deployments, null, 2));
  console.log(JSON.stringify(deployments, null, 2));
  console.log("\n=== Demo seed complete! Swaps are live. ===");
  console.log("\nNote: The frontend reads addresses from deployments.json.");
  console.log("MockUSDT address has been set as the USDT precompile address,");
  console.log("so the frontend will use it automatically for DOT/USDT swaps.");
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exitCode = 1;
});
