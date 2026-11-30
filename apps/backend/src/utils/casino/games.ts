import { pickWeighted } from '~/utils/casino/random';

import type { GameResult, Random } from '~/utils/casino/random';

// Payout tables are tuned so every game returns 98-99% of stakes on average (tests/casino.test.ts checks it).

export interface SlotSymbol {
  readonly key: string;
  readonly weight: number;
  /** Multiplier for exactly two of this symbol */
  readonly pair: number;
  /** Multiplier for three of this symbol */
  readonly triple: number;
}

/** Valorant roles are the common symbols, ranks the rare ones; three Radiants is the jackpot. */
export const SLOT_SYMBOLS: readonly SlotSymbol[] = [
  { key: 'duelist', weight: 5, pair: 1.5, triple: 10 },
  { key: 'controller', weight: 5, pair: 1.5, triple: 10 },
  { key: 'initiator', weight: 5, pair: 1.5, triple: 10 },
  { key: 'sentinel', weight: 5, pair: 1.5, triple: 10 },
  { key: 'gold', weight: 4, pair: 2, triple: 20 },
  { key: 'diamond', weight: 3, pair: 3, triple: 40 },
  { key: 'immortal', weight: 2, pair: 5, triple: 80 },
  { key: 'radiant', weight: 1, pair: 10, triple: 250 },
];

/** Wheel segments clockwise from the top, as payout multipliers. */
export const WHEEL_SEGMENTS: readonly number[] = [0, 1.5, 0.5, 2, 0, 0.5, 1.8, 0, 5, 0, 0.5, 1.5, 0, 2, 0.5, 0];

export const COIN_SIDES = ['vandal', 'phantom'] as const;
export const COINFLIP_PAYOUT = 1.96;

/** Share of stakes crash returns: the crash point satisfies P(point >= m) = CRASH_RETURN / m. */
export const CRASH_RETURN = 0.98;
const CRASH_CAP = 1_000_000;

export type CoinSide = (typeof COIN_SIDES)[number];

export interface SlotsOutcome {
  readonly reels: string[];
  readonly combo: 'triple' | 'pair' | 'none';
  readonly symbol: string | null;
}

/** Payout of three reels: three of a kind, a pair, or nothing. */
export function slotsPayout(reels: readonly string[]): { multiplier: number; combo: SlotsOutcome['combo']; symbol: string | null } {
  const counts = reels.map(key => [key, reels.filter(other => other === key).length] as const);
  const [symbol, count] = counts.reduce((best, entry) => (entry[1] > best[1] ? entry : best));
  const config = SLOT_SYMBOLS.find(entry => entry.key === symbol);

  if (!config || count < 2) return { multiplier: 0, combo: 'none', symbol: null };
  return count === 3 ? { multiplier: config.triple, combo: 'triple', symbol } : { multiplier: config.pair, combo: 'pair', symbol };
}

/** Three independent weighted reels. */
export function spinSlots(random: Random): GameResult<SlotsOutcome> {
  const reels = [0, 1, 2].map(() => pickWeighted(SLOT_SYMBOLS, random).key);
  const { multiplier, combo, symbol } = slotsPayout(reels);

  return { multiplier, outcome: { reels, combo, symbol } };
}

/** A fair coin; guessing the side pays 1.96x. */
export function flipCoin(choice: CoinSide, random: Random): GameResult<{ choice: CoinSide; result: CoinSide }> {
  const result = random() < 0.5 ? COIN_SIDES[0] : COIN_SIDES[1];
  return { multiplier: result === choice ? COINFLIP_PAYOUT : 0, outcome: { choice, result } };
}

/** One of the equal wheel segments. */
export function spinWheel(random: Random): GameResult<{ segment: number; segments: number[] }> {
  const segment = Math.floor(random() * WHEEL_SEGMENTS.length);
  return { multiplier: WHEEL_SEGMENTS[segment], outcome: { segment, segments: [...WHEEL_SEGMENTS] } };
}

/** Crash point in hundredths, at least 1x (an instant crash) and capped. */
export function crashPoint(random: Random): number {
  return Math.min(Math.max(1, Math.floor((CRASH_RETURN / (1 - random())) * 100) / 100), CRASH_CAP);
}

/** The multiplier climbs until the crash point; cashing out at `target` pays only if it crashed later. */
export function playCrash(target: number, random: Random): GameResult<{ target: number; crash_point: number }> {
  const point = crashPoint(random);
  return { multiplier: point >= target ? target : 0, outcome: { target, crash_point: point } };
}
