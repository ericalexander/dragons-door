/**
 * Knock: the dice game at the back table of Brightwater's tavern. You roll two dice as often as you dare and add
 * them up; a one on either die is the Door knocking, and your pot is gone. Then the townsperson across the table
 * rolls the same way, to their own nerve, not watching yours. Higher pot wins the stake; level pots (both knocked
 * out too) hand the stakes back. The tavern takes a tenth of what the winner wins.
 *
 * Tuned in the simulator so the best a player can do, knowing a townsperson's nerve, is about break even, and
 * playing blind loses a few in a hundred: a pastime, not a living. A townsperson's nerve sits between 12 and 18 by
 * temperament and wobbles a little from game to game, so it can be learned, not read off.
 */
import { createHash } from "node:crypto";
import type { Personality } from "./schedule.js";

/** How far each temperament pushes before stopping. Unlisted: the middle. */
const NERVE: Partial<Record<Personality, number>> = {
  banker: 12, pious: 13, scholar: 13, prelate: 13, seer: 14, watchman: 14, veteran: 15, gossip: 15,
  scout: 16, drunk: 16, pickpocket: 17, braggart: 17, raider: 17, reckless: 18,
};
export const nerveOf = (p: Personality | null | undefined) => (p && NERVE[p]) ?? 15;

export const KNOCK = {
  /** The tavern's share of what a winner wins. */
  cut: 0.1,
  /** Games a day. */
  perDay: 5,
  /** The least you can put down. */
  minStake: 10,
  /** How far a nerve wobbles either way from one game to the next. */
  wobble: 4,
  /** Loaded dice show a one half as often. */
  loadedOne: 1 / 12,
} as const;

/** The most you can put down at your level: a few hundred at first, getting on for a million at the top. */
export const stakeCap = (level: number) => 500 * Math.max(1, level) ** 3;

/** Randomness for the table. A test can hand in its own. */
export type Rand = () => number;

/** One die. Loaded dice turn up a one less often. */
export function die(rand: Rand, loaded = false): number {
  return rand() < (loaded ? KNOCK.loadedOne : 1 / 6) ? 1 : 2 + Math.floor(rand() * 5);
}

export interface Throw { dice: [number, number]; knocked: boolean }
export function rollPair(rand: Rand, loaded = false): Throw {
  const dice: [number, number] = [die(rand, loaded), die(rand, loaded)];
  return { dice, knocked: dice[0] === 1 || dice[1] === 1 };
}

/** Tonight's nerve for this townsperson at this game: the same answer however often it's asked. */
export function nerveTonight(p: Personality | null | undefined, gameId: string): number {
  const h = createHash("sha256").update(`nerve|${gameId}`).digest().readUInt32BE(0) / 2 ** 32;
  return nerveOf(p) - KNOCK.wobble + Math.floor(h * (2 * KNOCK.wobble + 1));
}

/** The townsperson's turn: roll until the pot reaches their nerve, or the Door knocks. */
export function theirTurn(rand: Rand, nerve: number, loaded = false): { throws: Throw[]; pot: number } {
  const throws: Throw[] = [];
  let pot = 0;
  while (pot < nerve) {
    const t = rollPair(rand, loaded);
    throws.push(t);
    if (t.knocked) return { throws, pot: 0 };
    pot += t.dice[0] + t.dice[1];
  }
  return { throws, pot };
}

export type Outcome = "won" | "lost" | "push";
export const outcomeOf = (yours: number, theirs: number): Outcome => (yours > theirs ? "won" : yours < theirs ? "lost" : "push");

/** What a winner takes home on top of their stake, after the tavern's cut. */
export const winnings = (stake: number) => stake - Math.ceil(stake * KNOCK.cut);
