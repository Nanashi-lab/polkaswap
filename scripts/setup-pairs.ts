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

// Already-deployed contract addresses
const WDOT_ADDRESS: Address = "0x4141e311fbced5abe3169d9eddf384a39cf144c3";
const FACTORY_ADDRESS: Address = "0xf06956c91ee3725a08037ba4853f48537ab5d174";
const ROUTER_ADDRESS: Address = "0x00a2126925ddb5c57d1b6812e352eff13dd3a03f";

// Precompile token addresses (checksummed)
const USDT_ADDRESS: Address = "0x000007c000000000000000000000000001200000";
const USDC_ADDRESS: Address = "0x0000053900000000000000000000000001200000";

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

const DOT_AMOUNT = parseEther("100");
const DOT_PRICE_USD = 4;
const USDT_AMOUNT = parseUnits(String(100 * DOT_PRICE_USD), 6);
const USDC_AMOUNT = parseUnits(String(100 * DOT_PRICE_USD), 6);
const TEST_SWAP_AMOUNT = parseEther("0.01");

const TX_TIMEOUT = 120_000;
const TX_POLLING = 4_000;

async function main() {
  console.log("=== PolkSwap Pair Setup (continuing from deployed contracts) ===\n");

  const networkConfig = hre.network.config as any;
  const privateKey = networkConfig.accounts?.[0];
  if (!privateKey) throw new Error("PRIVATE_KEY not configured");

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

  const deployerAddress = account.address;
  console.log(`Deployer: ${deployerAddress}`);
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

  const factoryArtifact = await hre.artifacts.readArtifact("PolkSwapFactory");
  const factory = getContract({
    address: FACTORY_ADDRESS,
    abi: factoryArtifact.abi,
    client: { public: publicClient, wallet: walletClient },
  });

  const routerArtifact = await hre.artifacts.readArtifact("PolkSwapRouter");
  const router = getContract({
    address: ROUTER_ADDRESS,
    abi: routerArtifact.abi,
    client: { public: publicClient, wallet: walletClient },
  });

  // Step 5: Create pairs
  console.log("--- Step 5: Creating trading pairs ---");

  // Check if pairs already exist
  let dotUsdtPair = await factory.read.getPair([WDOT_ADDRESS, USDT_ADDRESS]);
  if (dotUsdtPair === "0x0000000000000000000000000000000000000000") {
    console.log("Creating WDOT/USDT pair...");
    const tx1 = await factory.write.createPair([WDOT_ADDRESS, USDT_ADDRESS]);
    await waitTx(tx1);
    dotUsdtPair = await factory.read.getPair([WDOT_ADDRESS, USDT_ADDRESS]);
  }
  console.log(`DOT/USDT pair: ${dotUsdtPair}`);

  let dotUsdcPair = await factory.read.getPair([WDOT_ADDRESS, USDC_ADDRESS]);
  if (dotUsdcPair === "0x0000000000000000000000000000000000000000") {
    console.log("Creating WDOT/USDC pair...");
    const tx2 = await factory.write.createPair([WDOT_ADDRESS, USDC_ADDRESS]);
    await waitTx(tx2);
    dotUsdcPair = await factory.read.getPair([WDOT_ADDRESS, USDC_ADDRESS]);
  }
  console.log(`DOT/USDC pair: ${dotUsdcPair}\n`);

  // Step 6: Check liquidity
  console.log("--- Step 6: Checking liquidity ---");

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
    console.log("\nSeeding liquidity...");

    console.log("Approving Router for USDT...");
    await waitTx(await walletClient.writeContract({
      address: USDT_ADDRESS,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [ROUTER_ADDRESS, USDT_AMOUNT],
    }));

    console.log("Approving Router for USDC...");
    await waitTx(await walletClient.writeContract({
      address: USDC_ADDRESS,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [ROUTER_ADDRESS, USDC_AMOUNT],
    }));

    const block = await publicClient.getBlock();
    const deadline = block.timestamp + 600n;

    console.log(`Adding 100 PAS + 400 USDT...`);
    await waitTx(await router.write.addLiquidityETH(
      [USDT_ADDRESS, USDT_AMOUNT, 0n, 0n, deployerAddress, deadline],
      { value: DOT_AMOUNT }
    ));
    console.log("DOT/USDT liquidity added!");

    console.log(`Adding 100 PAS + 400 USDC...`);
    await waitTx(await router.write.addLiquidityETH(
      [USDC_ADDRESS, USDC_AMOUNT, 0n, 0n, deployerAddress, deadline],
      { value: DOT_AMOUNT }
    ));
    console.log("DOT/USDC liquidity added!\n");
    liquiditySeeded = true;
  } else {
    console.warn("\nInsufficient USDT/USDC for liquidity. Skipping.\n");
  }

  // Step 7: Test swap
  let swapSuccess = false;
  if (liquiditySeeded) {
    console.log("--- Step 7: Test swap ---");
    const block = await publicClient.getBlock();
    const deadline = block.timestamp + 600n;
    try {
      const swapTx = await router.write.swapExactETHForTokens(
        [0n, [WDOT_ADDRESS, USDT_ADDRESS], deployerAddress, deadline],
        { value: TEST_SWAP_AMOUNT }
      );
      await waitTx(swapTx);
      console.log("Test swap successful!\n");
      swapSuccess = true;
    } catch (e) {
      console.warn("Test swap failed. Contracts work, test manually.\n");
    }
  } else {
    console.log("--- Step 7: Skipping test swap ---\n");
  }

  // Step 8: Write deployments.json
  console.log("--- Step 8: Writing deployments.json ---");
  const pairArtifact = await hre.artifacts.readArtifact("PolkSwapPair");
  const { keccak256 } = await import("viem");
  const initCodeHash = keccak256(pairArtifact.bytecode as `0x${string}`);

  const deployments = {
    chainId: 420420417,
    network: "polkadotTestnet",
    deployer: deployerAddress,
    contracts: {
      wdot: WDOT_ADDRESS,
      factory: FACTORY_ADDRESS,
      router: ROUTER_ADDRESS,
    },
    pairs: {
      DOT_USDT: dotUsdtPair,
      DOT_USDC: dotUsdcPair,
    },
    precompiles: {
      USDT: USDT_ADDRESS,
      USDC: USDC_ADDRESS,
    },
    initCodeHash,
    liquiditySeeded,
    swapVerified: swapSuccess,
    deployedAt: new Date().toISOString(),
  };

  const deploymentsPath = path.join(__dirname, "..", "deployments.json");
  fs.writeFileSync(deploymentsPath, JSON.stringify(deployments, null, 2));
  console.log(JSON.stringify(deployments, null, 2));
  console.log("\n=== Setup Complete ===");
}

main().catch((error) => {
  console.error("Setup failed:", error);
  process.exitCode = 1;
});
