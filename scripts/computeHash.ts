import hre from "hardhat";
import { keccak256 } from "viem";

async function main() {
  const artifact = await hre.artifacts.readArtifact("PolkSwapPair");
  const initCodeHash = keccak256(artifact.bytecode as `0x${string}`);
  console.log("PolkSwapPair init code hash:", initCodeHash);
}

main().catch(console.error);
