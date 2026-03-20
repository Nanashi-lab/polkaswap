import { loadFixture } from "@nomicfoundation/hardhat-toolbox-viem/network-helpers";
import { expect } from "chai";
import hre from "hardhat";
import { parseEther, getAddress } from "viem";

describe("PolkSwap AMM", function () {
  // =========== WDOT Tests ===========
  describe("WDOT", function () {
    async function deployWDOT() {
      const [owner, user] = await hre.viem.getWalletClients();
      const wdot = await hre.viem.deployContract("WDOT");
      const publicClient = await hre.viem.getPublicClient();
      return { wdot, owner, user, publicClient };
    }

    it("should accept deposits and update balanceOf", async function () {
      const { wdot, owner, publicClient } = await loadFixture(deployWDOT);
      const depositAmount = parseEther("1");

      await owner.sendTransaction({
        to: wdot.address,
        value: depositAmount,
      });

      const balance = await wdot.read.balanceOf([owner.account.address]);
      expect(balance).to.equal(depositAmount);
    });

    it("should track totalSupply matching contract balance", async function () {
      const { wdot, owner, publicClient } = await loadFixture(deployWDOT);
      const depositAmount = parseEther("2");

      await owner.sendTransaction({
        to: wdot.address,
        value: depositAmount,
      });

      const totalSupply = await wdot.read.totalSupply();
      expect(totalSupply).to.equal(depositAmount);
    });

    it("should allow withdrawal and reduce balance", async function () {
      const { wdot, owner, publicClient } = await loadFixture(deployWDOT);
      const depositAmount = parseEther("3");
      const withdrawAmount = parseEther("1");

      await owner.sendTransaction({
        to: wdot.address,
        value: depositAmount,
      });

      await wdot.write.withdraw([withdrawAmount]);

      const balance = await wdot.read.balanceOf([owner.account.address]);
      expect(balance).to.equal(depositAmount - withdrawAmount);
    });
  });

  // =========== Factory Tests ===========
  describe("PolkSwapFactory", function () {
    async function deployFactory() {
      const [owner] = await hre.viem.getWalletClients();
      const factory = await hre.viem.deployContract("PolkSwapFactory");
      const tokenA = await hre.viem.deployContract("MockERC20", [
        "Token A",
        "TKA",
        18,
      ]);
      const tokenB = await hre.viem.deployContract("MockERC20", [
        "Token B",
        "TKB",
        18,
      ]);
      return { factory, tokenA, tokenB, owner };
    }

    it("should create a pair and return its address", async function () {
      const { factory, tokenA, tokenB } = await loadFixture(deployFactory);

      await factory.write.createPair([tokenA.address, tokenB.address]);

      const pairAddress = await factory.read.getPair([
        tokenA.address,
        tokenB.address,
      ]);
      expect(pairAddress).to.not.equal(
        "0x0000000000000000000000000000000000000000"
      );
    });

    it("should track pair in allPairs and increment length", async function () {
      const { factory, tokenA, tokenB } = await loadFixture(deployFactory);

      await factory.write.createPair([tokenA.address, tokenB.address]);

      const length = await factory.read.allPairsLength();
      expect(length).to.equal(1n);
    });

    it("should revert on duplicate pair creation", async function () {
      const { factory, tokenA, tokenB } = await loadFixture(deployFactory);

      await factory.write.createPair([tokenA.address, tokenB.address]);

      await expect(
        factory.write.createPair([tokenA.address, tokenB.address])
      ).to.be.rejectedWith("PolkSwap: PAIR_EXISTS");
    });

    it("should return same pair for reversed token order", async function () {
      const { factory, tokenA, tokenB } = await loadFixture(deployFactory);

      await factory.write.createPair([tokenA.address, tokenB.address]);

      const pairAB = await factory.read.getPair([
        tokenA.address,
        tokenB.address,
      ]);
      const pairBA = await factory.read.getPair([
        tokenB.address,
        tokenA.address,
      ]);
      expect(pairAB).to.equal(pairBA);
    });
  });

  // =========== Pair + Router Integration Tests ===========
  describe("Pair and Router", function () {
    async function deployFullStack() {
      const [owner, user] = await hre.viem.getWalletClients();
      const publicClient = await hre.viem.getPublicClient();

      // Deploy WDOT
      const wdot = await hre.viem.deployContract("WDOT");

      // Deploy Factory
      const factory = await hre.viem.deployContract("PolkSwapFactory");

      // Deploy Router
      const router = await hre.viem.deployContract("PolkSwapRouter", [
        factory.address,
        wdot.address,
      ]);

      // Deploy mock tokens
      const tokenA = await hre.viem.deployContract("MockERC20", [
        "Token A",
        "TKA",
        18,
      ]);
      const tokenB = await hre.viem.deployContract("MockERC20", [
        "Token B",
        "TKB",
        18,
      ]);

      // Mint tokens to owner
      const mintAmount = parseEther("10000");
      await tokenA.write.mint([owner.account.address, mintAmount]);
      await tokenB.write.mint([owner.account.address, mintAmount]);

      // Approve router
      await tokenA.write.approve([router.address, mintAmount]);
      await tokenB.write.approve([router.address, mintAmount]);

      return {
        wdot,
        factory,
        router,
        tokenA,
        tokenB,
        owner,
        user,
        publicClient,
      };
    }

    it("should add liquidity and mint LP tokens", async function () {
      const { factory, router, tokenA, tokenB, owner } =
        await loadFixture(deployFullStack);

      const amountA = parseEther("100");
      const amountB = parseEther("100");
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);

      await router.write.addLiquidity([
        tokenA.address,
        tokenB.address,
        amountA,
        amountB,
        0n,
        0n,
        owner.account.address,
        deadline,
      ]);

      // Check pair was created
      const pairAddress = await factory.read.getPair([
        tokenA.address,
        tokenB.address,
      ]);
      expect(pairAddress).to.not.equal(
        "0x0000000000000000000000000000000000000000"
      );

      // Check LP tokens were minted (get pair contract)
      const pair = await hre.viem.getContractAt(
        "PolkSwapPair",
        pairAddress
      );
      const lpBalance = await pair.read.balanceOf([owner.account.address]);
      expect(lpBalance > 0n).to.be.true;
    });

    it("should lock MINIMUM_LIQUIDITY on first mint", async function () {
      const { factory, router, tokenA, tokenB, owner } =
        await loadFixture(deployFullStack);

      const amountA = parseEther("100");
      const amountB = parseEther("100");
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);

      await router.write.addLiquidity([
        tokenA.address,
        tokenB.address,
        amountA,
        amountB,
        0n,
        0n,
        owner.account.address,
        deadline,
      ]);

      const pairAddress = await factory.read.getPair([
        tokenA.address,
        tokenB.address,
      ]);
      const pair = await hre.viem.getContractAt(
        "PolkSwapPair",
        pairAddress
      );

      // MINIMUM_LIQUIDITY (1000) should be locked at address(0)
      const lockedLP = await pair.read.balanceOf([
        "0x0000000000000000000000000000000000000000",
      ]);
      expect(lockedLP).to.equal(1000n);
    });

    it("should execute swap with correct output (0.3% fee)", async function () {
      const { factory, router, tokenA, tokenB, owner, user } =
        await loadFixture(deployFullStack);

      const liquidityA = parseEther("1000");
      const liquidityB = parseEther("1000");
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);

      // Add liquidity first
      await router.write.addLiquidity([
        tokenA.address,
        tokenB.address,
        liquidityA,
        liquidityB,
        0n,
        0n,
        owner.account.address,
        deadline,
      ]);

      // Mint tokens to user for swap
      const swapAmount = parseEther("10");
      await tokenA.write.mint([user.account.address, swapAmount]);

      // User approves router
      const tokenAAsUser = await hre.viem.getContractAt(
        "MockERC20",
        tokenA.address,
        { client: { wallet: user } }
      );
      await tokenAAsUser.write.approve([router.address, swapAmount]);

      // Get expected output: 10 * 997 * 1000 / (1000 * 1000 + 10 * 997) = ~9.871...
      // With 0.3% fee, output should be less than 10 (due to price impact + fee)

      // Check user's tokenB balance before swap
      const balanceBefore = await tokenB.read.balanceOf([
        user.account.address,
      ]);

      // Execute swap
      const routerAsUser = await hre.viem.getContractAt(
        "PolkSwapRouter",
        router.address,
        { client: { wallet: user } }
      );
      await routerAsUser.write.swapExactTokensForTokens([
        swapAmount,
        0n,
        [tokenA.address, tokenB.address],
        user.account.address,
        deadline,
      ]);

      const balanceAfter = await tokenB.read.balanceOf([
        user.account.address,
      ]);
      const received = balanceAfter - balanceBefore;

      // Should receive ~9.87 tokens (less than input due to fee + price impact)
      expect(received > 0n).to.be.true;
      expect(received < swapAmount).to.be.true;

      // Verify the 0.3% fee: amountOut = 10 * 997 * 1000 / (1000000 + 9970) = 9970000 / 1009970 = ~9.871...
      const expectedOut = (swapAmount * 997n * liquidityB) / (liquidityA * 1000n + swapAmount * 997n);
      expect(received).to.equal(expectedOut);
    });

    it("should add liquidity with native token (addLiquidityETH)", async function () {
      const { factory, router, wdot, tokenA, owner } =
        await loadFixture(deployFullStack);

      const amountToken = parseEther("100");
      const amountETH = parseEther("1");
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);

      await router.write.addLiquidityETH(
        [tokenA.address, amountToken, 0n, 0n, owner.account.address, deadline],
        { value: amountETH }
      );

      // Check pair was created with WDOT
      const pairAddress = await factory.read.getPair([
        tokenA.address,
        wdot.address,
      ]);
      expect(pairAddress).to.not.equal(
        "0x0000000000000000000000000000000000000000"
      );

      // Check WDOT balance in pair
      const wdotBalance = await wdot.read.balanceOf([pairAddress]);
      expect(wdotBalance).to.equal(amountETH);
    });

    it("should remove liquidity and return tokens", async function () {
      const { factory, router, tokenA, tokenB, owner } =
        await loadFixture(deployFullStack);

      const amountA = parseEther("100");
      const amountB = parseEther("100");
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);

      // Add liquidity
      await router.write.addLiquidity([
        tokenA.address,
        tokenB.address,
        amountA,
        amountB,
        0n,
        0n,
        owner.account.address,
        deadline,
      ]);

      const pairAddress = await factory.read.getPair([
        tokenA.address,
        tokenB.address,
      ]);
      const pair = await hre.viem.getContractAt(
        "PolkSwapPair",
        pairAddress
      );

      const lpBalance = await pair.read.balanceOf([owner.account.address]);

      // Approve router to spend LP tokens
      await pair.write.approve([router.address, lpBalance]);

      // Record balances before remove
      const balanceABefore = await tokenA.read.balanceOf([
        owner.account.address,
      ]);
      const balanceBBefore = await tokenB.read.balanceOf([
        owner.account.address,
      ]);

      // Remove liquidity
      await router.write.removeLiquidity([
        tokenA.address,
        tokenB.address,
        lpBalance,
        0n,
        0n,
        owner.account.address,
        deadline,
      ]);

      const balanceAAfter = await tokenA.read.balanceOf([
        owner.account.address,
      ]);
      const balanceBAfter = await tokenB.read.balanceOf([
        owner.account.address,
      ]);

      // Should have received tokens back (slightly less than deposited due to MINIMUM_LIQUIDITY lock)
      expect(balanceAAfter > balanceABefore).to.be.true;
      expect(balanceBAfter > balanceBBefore).to.be.true;
    });
  });
});
