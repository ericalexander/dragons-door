import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_RARITY, boosted, forgeCost, honeCost } from "./rarity.js";

test("a caster's teacher takes a spell up the same steps as the forge, for the same gold and gems in place of ore", () => {
  for (let r = 0; r < MAX_RARITY; r++) {
    const f = forgeCost(10_000_000, r)!, h = honeCost(10_000_000, r)!;
    assert.equal(h.gold, f.gold);
    assert.ok(h.gems > 0);
  }
  assert.equal(honeCost(10_000_000, MAX_RARITY), null);
  // Mythic is the same power either way: a 150 blade and a 150 spell both reach 218.
  assert.equal(boosted(150, MAX_RARITY), 218);
});
