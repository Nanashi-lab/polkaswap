import hre from "hardhat";
import {
  createWalletClient,
  createPublicClient,
  http,
  keccak256,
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

// Define Polkadot Hub testnet chain for viem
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

// Precompile token addresses (Polkadot Hub runtime precompiles)
const USDT_ADDRESS: Address = "0x000007c000000000000000000000000001200000";
const USDC_ADDRESS: Address = "0x0000053900000000000000000000000001200000";

// ERC20 minimal ABI for precompile interaction
const ERC20_ABI = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

// Liquidity amounts (EVM layer uses 18 decimals for native token)
const DOT_AMOUNT = parseEther("100"); // 100 DOT/PAS
const DOT_PRICE_USD = 4;
const USDT_AMOUNT = parseUnits(String(100 * DOT_PRICE_USD), 6); // 400 USDT (6 decimals)
const USDC_AMOUNT = parseUnits(String(100 * DOT_PRICE_USD), 6); // 400 USDC (6 decimals)
const TEST_SWAP_AMOUNT = parseEther("0.01"); // 0.01 DOT/PAS

// Longer timeout for Polkadot Hub testnet
const TX_TIMEOUT = 120_000;
const TX_POLLING = 4_000;

async function main() {
  console.log("=== PolkSwap Testnet Deployment ===\n");

  // Get private key from hardhat network config
  const networkConfig = hre.network.config as any;
  const privateKey = networkConfig.accounts?.[0];
  if (!privateKey) {
    throw new Error("PRIVATE_KEY not configured. Run: npx hardhat vars set PRIVATE_KEY");
  }

  const account = privateKeyToAccount(`0x${privateKey.replace(/^0x/, "")}`);
  const rpcUrl = networkConfig.url || "https://services.polkadothub-rpc.com/testnet";

  const publicClient = createPublicClient({
    chain: polkadotHubTestnet,
    transport: http(rpcUrl),
  });

  const walletClient = createWalletClient({
    account,
    chain: polkadotHubTestnet,
    transport: http(rpcUrl),
  });

  const deployerAddress = account.address;
  console.log(`Deployer: ${deployerAddress}`);
  const balance = await publicClient.getBalance({ address: deployerAddress });
  console.log(`Balance: ${formatUnits(balance, 18)} PAS\n`);

  if (balance === 0n) {
    throw new Error("Deployer has zero balance. Fund via https://faucet.polkadot.io/");
  }

  // Helper: deploy contract and wait for receipt
  async function deploy(name: string, args: any[] = []): Promise<Address> {
    const artifact = await hre.artifacts.readArtifact(name);
    const hash = await walletClient.deployContract({
      abi: artifact.abi,
      bytecode: artifact.bytecode as `0x${string}`,
      args,
    });
    console.log(`  tx: ${hash}`);
    const receipt = await publicClient.waitForTransactionReceipt({
      hash,
      timeout: TX_TIMEOUT,
      pollingInterval: TX_POLLING,
    });
    if (!receipt.contractAddress) {
      throw new Error(`Failed to deploy ${name}: no contract address`);
    }
    return receipt.contractAddress;
  }

  // Helper: wait for tx receipt
  async function waitTx(hash: `0x${string}`) {
    return publicClient.waitForTransactionReceipt({
      hash,
      timeout: TX_TIMEOUT,
      pollingInterval: TX_POLLING,
    });
  }

  // Step 1: Deploy WDOT
  console.log("--- Step 1: Deploying WDOT ---");
  const wdotAddress = await deploy("WDOT");
  console.log(`WDOT deployed: ${wdotAddress}\n`);

  // Step 2: Deploy Factory
  console.log("--- Step 2: Deploying PolkSwapFactory ---");
  const factoryAddress = await deploy("PolkSwapFactory");
  console.log(`Factory deployed: ${factoryAddress}\n`);

  // Step 3: Compute and verify init code hash
  console.log("--- Step 3: Verifying init code hash ---");
  const pairArtifact = await hre.artifacts.readArtifact("PolkSwapPair");
  const computedHash = keccak256(pairArtifact.bytecode as `0x${string}`);
  const expectedHash =
    "0x31f514261b703e2dc3a69a0ae48a95b885a0bad89e55e65a2dc84411de7ead0d";
  console.log(`Computed hash: ${computedHash}`);
  console.log(`Expected hash: ${expectedHash}`);
  if (computedHash !== expectedHash) {
    console.warn(
      "WARNING: Init code hash MISMATCH! PolkSwapLibrary.pairFor() will compute wrong addresses."
    );
    console.warn(
      "Update the hash in contracts/periphery/libraries/PolkSwapLibrary.sol and recompile."
    );
  } else {
    console.log("Init code hash matches.\n");
  }

  // Step 4: Deploy Router
  console.log("--- Step 4: Deploying PolkSwapRouter ---");
  const routerAddress = await deploy("PolkSwapRouter", [
    factoryAddress,
    wdotAddress,
  ]);
  console.log(`Router deployed: ${routerAddress}\n`);

  // Get contract instances for interaction
  const factoryArtifact = await hre.artifacts.readArtifact("PolkSwapFactory");
  const factory = getContract({
    address: factoryAddress,
    abi: factoryArtifact.abi,
    client: { public: publicClient, wallet: walletClient },
  });

  const routerArtifact = await hre.artifacts.readArtifact("PolkSwapRouter");
  const router = getContract({
    address: routerAddress,
    abi: routerArtifact.abi,
    client: { public: publicClient, wallet: walletClient },
  });

  // Step 5: Create pairs
  console.log("--- Step 5: Creating trading pairs ---");

  console.log("Creating WDOT/USDT pair...");
  const tx1 = await factory.write.createPair([wdotAddress, USDT_ADDRESS]);
  await waitTx(tx1);
  const dotUsdtPair = await factory.read.getPair([wdotAddress, USDT_ADDRESS]);
  console.log(`DOT/USDT pair: ${dotUsdtPair}`);

  console.log("Creating WDOT/USDC pair...");
  const tx2 = await factory.write.createPair([wdotAddress, USDC_ADDRESS]);
  await waitTx(tx2);
  const dotUsdcPair = await factory.read.getPair([wdotAddress, USDC_ADDRESS]);
  console.log(`DOT/USDC pair: ${dotUsdcPair}\n`);

  // Step 6: Seed liquidity
  console.log("--- Step 6: Seeding liquidity ---");

  const usdtBalance = await publicClient.readContract({
    address: USDT_ADDRESS,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [deployerAddress],
  });
  const usdcBalance = await publicClient.readContract({
    address: USDC_ADDRESS,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [deployerAddress],
  });

  console.log(`Deployer USDT balance: ${formatUnits(usdtBalance, 6)}`);
  console.log(`Deployer USDC balance: ${formatUnits(usdcBalance, 6)}`);

  let liquiditySeeded = false;

  if (usdtBalance >= USDT_AMOUNT && usdcBalance >= USDC_AMOUNT) {
    console.log("\nSufficient token balances found. Seeding liquidity...");

    console.log("Approving Router for USDT...");
    const approveTx1 = await walletClient.writeContract({
      address: USDT_ADDRESS,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [routerAddress, USDT_AMOUNT],
    });
    await waitTx(approveTx1);

    console.log("Approving Router for USDC...");
    const approveTx2 = await walletClient.writeContract({
      address: USDC_ADDRESS,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [routerAddress, USDC_AMOUNT],
    });
    await waitTx(approveTx2);

    const block = await publicClient.getBlock();
    const deadline = block.timestamp + 600n;

    console.log(
      `Adding liquidity: ${formatUnits(DOT_AMOUNT, 18)} PAS + ${formatUnits(USDT_AMOUNT, 6)} USDT`
    );
    const liqTx1 = await router.write.addLiquidityETH(
      [USDT_ADDRESS, USDT_AMOUNT, 0n, 0n, deployerAddress, deadline],
      { value: DOT_AMOUNT }
    );
    await waitTx(liqTx1);
    console.log("DOT/USDT liquidity added!");

    console.log(
      `Adding liquidity: ${formatUnits(DOT_AMOUNT, 18)} PAS + ${formatUnits(USDC_AMOUNT, 6)} USDC`
    );
    const liqTx2 = await router.write.addLiquidityETH(
      [USDC_ADDRESS, USDC_AMOUNT, 0n, 0n, deployerAddress, deadline],
      { value: DOT_AMOUNT }
    );
    await waitTx(liqTx2);
    console.log("DOT/USDC liquidity added!\n");

    liquiditySeeded = true;
  } else {
    console.warn("\nWARNING: Insufficient USDT/USDC balance for liquidity seeding.");
    console.warn(
      `Need: ${formatUnits(USDT_AMOUNT, 6)} USDT and ${formatUnits(USDC_AMOUNT, 6)} USDC`
    );
    console.warn("Skipping liquidity seeding.\n");
  }

  // Step 7: Test swap (only if liquidity was seeded)
  let swapSuccess = false;
  if (liquiditySeeded) {
    console.log("--- Step 7: Executing test swap ---");
    console.log(`Swapping ${formatUnits(TEST_SWAP_AMOUNT, 18)} PAS for USDT...`);

    const block = await publicClient.getBlock();
    const deadline = block.timestamp + 600n;

    try {
      const swapTx = await router.write.swapExactETHForTokens(
        [0n, [wdotAddress, USDT_ADDRESS], deployerAddress, deadline],
        { value: TEST_SWAP_AMOUNT }
      );
      const swapReceipt = await waitTx(swapTx);
      console.log(`Swap tx: ${swapTx}`);
      console.log(`Swap status: ${swapReceipt.status}`);
      console.log("Test swap successful!\n");
      swapSuccess = true;
    } catch (error) {
      console.error("Test swap failed:", error);
      console.warn("Contracts are deployed. You can test manually.\n");
    }
  } else {
    console.log("--- Step 7: Skipping test swap (no liquidity seeded) ---\n");
  }

  // Step 8: Write deployments.json
  console.log("--- Step 8: Writing deployments.json ---");
  const deployments = {
    chainId: 420420417,
    network: "polkadotTestnet",
    deployer: deployerAddress,
    contracts: {
      wdot: wdotAddress,
      factory: factoryAddress,
      router: routerAddress,
    },
    pairs: {
      DOT_USDT: dotUsdtPair,
      DOT_USDC: dotUsdcPair,
    },
    precompiles: {
      USDT: USDT_ADDRESS,
      USDC: USDC_ADDRESS,
    },
    initCodeHash: computedHash,
    liquiditySeeded,
    swapVerified: swapSuccess,
    deployedAt: new Date().toISOString(),
  };

  const deploymentsPath = path.join(__dirname, "..", "deployments.json");
  fs.writeFileSync(deploymentsPath, JSON.stringify(deployments, null, 2));
  console.log(`Deployments written to: ${deploymentsPath}`);
  console.log(JSON.stringify(deployments, null, 2));

  console.log("\n=== Deployment Complete ===");
  if (!liquiditySeeded) {
    console.log("\nNOTE: Liquidity was not seeded due to insufficient USDT/USDC balance.");
    console.log("Acquire testnet USDT/USDC tokens and re-run this script to seed liquidity.");
  }
}

main().catch((error) => {
  console.error("Deployment failed:", error);
  process.exitCode = 1;
});
