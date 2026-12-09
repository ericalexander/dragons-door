import { test } from "node:test";
import assert from "node:assert/strict";
import { KNOCK, nerveOf, nerveTonight, outcomeOf, rollPair, stakeCap, theirTurn, winnings, type Rand } from "./dice.js";

// A seeded generator, so the numbers below are the same every run.
const seeded = (seed: number): Rand => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

/** The player's average result a game, standing at a fixed pot, against one temperament. */
function edge(standAt: number, nerve: number, loaded = false, n = 60_000): number {
  const r = seeded(standAt * 1000 + nerve);
  let total = 0;
  for (let i = 0; i < n; i++) {
    const mine = theirTurn(r, standAt).pot;
    const theirs = theirTurn(r, nerve - KNOCK.wobble + Math.floor(r() * (2 * KNOCK.wobble + 1)), loaded).pot;
    const o = outcomeOf(mine, theirs);
    total += o === "won" ? winnings(100) / 100 : o === "lost" ? -1 : 0;
  }
  return total / n;
}

test("a one on either die knocks the pot out", () => {
  const r = seeded(7);
  for (let i = 0; i < 500; i++) { const t = rollPair(r); assert.equal(t.knocked, t.dice.includes(1)); }
});

test("the best you can do knowing someone's nerve is about break even; playing blind loses a little", () => {
  for (const nerve of [12, 15, 18]) {
    const best = Math.max(...[6, 8, 10, 12, 14, 16, 18, 20, 24].map((s) => edge(s, nerve)));
    assert.ok(best < 0.04, `nerve ${nerve}: best ${best}`);
    assert.ok(best > -0.06, `nerve ${nerve}: best ${best}`);
  }
  assert.ok(edge(14, 15) < 0, "standing at 14 against an average player loses a little");
});

test("loaded dice take a good deal more off you, enough to notice over a few nights", () => {
  assert.ok(edge(16, 15, true) < edge(16, 15) - 0.1);
});

test("nerve follows temperament and wobbles, but the same game always gets the same answer", () => {
  assert.ok(nerveOf("banker") < nerveOf("reckless"));
  assert.equal(nerveTonight("banker", "g1"), nerveTonight("banker", "g1"));
  const seen = new Set(Array.from({ length: 50 }, (_, i) => nerveTonight("gossip", `g${i}`)));
  assert.ok(seen.size > 3 && [...seen].every((n) => Math.abs(n - nerveOf("gossip")) <= KNOCK.wobble));
});

test("stakes grow with level, near a million at the top", () => {
  assert.equal(stakeCap(1), 500);
  assert.ok(stakeCap(12) > 800_000 && stakeCap(12) < 1_000_000);
  assert.equal(winnings(1000), 900);
});
