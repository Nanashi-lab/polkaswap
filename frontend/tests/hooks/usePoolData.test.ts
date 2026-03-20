import { describe, it } from "vitest";

describe("usePoolData", () => {
  it.todo("returns reserves from pair contract getReserves");
  it.todo("returns user LP balance from pair balanceOf");
  it.todo("computes pool share as userLpBalance / totalSupply * 100");
  it.todo("returns isEmptyPool when both reserves are zero");
  it.todo("skips balanceOf when user address is undefined");
  it.todo("identifies token0 and token1 addresses");
});
