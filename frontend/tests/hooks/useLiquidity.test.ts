import { describe, it } from "vitest";

describe("useLiquidity", () => {
  it.todo("starts in idle status");
  it.todo("addLiquidity approves token then calls addLiquidityETH");
  it.todo("removeLiquidity approves LP token then calls removeLiquidityETH");
  it.todo("transitions through approving -> executing -> success");
  it.todo("returns txHash on successful add liquidity");
  it.todo("returns txHash on successful remove liquidity");
  it.todo("transitions to error status on revert");
  it.todo("reset returns to idle status");
});
