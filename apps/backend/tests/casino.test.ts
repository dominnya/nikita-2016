import { describe, expect, test } from 'bun:test';

import { voiceAccrual } from '~/utils/casino/economy';
import {
  COINFLIP_PAYOUT,
  crashPoint,
  flipCoin,
  playCrash,
  SLOT_SYMBOLS,
  slotsPayout,
  spinWheel,
  WHEEL_SEGMENTS,
} from '~/utils/casino/games';
import { pickWeighted } from '~/utils/casino/random';

/** A "random" source that always returns the same value. */
const fixed = (value: number) => () => value;

/** Expected return of the slots: every reel combination weighted by its probability. */
function slotsReturn(): { rtp: number; winChance: number } {
  const total = SLOT_SYMBOLS.reduce((sum, symbol) => sum + symbol.weight, 0);
  const combos = SLOT_SYMBOLS.flatMap(first => SLOT_SYMBOLS.flatMap(second => SLOT_SYMBOLS.map(third => [first, second, third])));

  return combos.reduce(
    (acc, reels) => {
      const chance = reels.reduce((product, symbol) => (product * symbol.weight) / total, 1);
      const { multiplier } = slotsPayout(reels.map(symbol => symbol.key));
      return { rtp: acc.rtp + chance * multiplier, winChance: acc.winChance + (multiplier > 1 ? chance : 0) };
    },
    { rtp: 0, winChance: 0 }
  );
}

describe('return to player: close to fair, slightly below 100%', () => {
  test('slots', () => {
    const { rtp, winChance } = slotsReturn();
    expect(rtp).toBeGreaterThan(0.97);
    expect(rtp).toBeLessThan(1);
    expect(winChance).toBeGreaterThan(0.35);
  });

  test('wheel', () => {
    const rtp = WHEEL_SEGMENTS.reduce((sum, multiplier) => sum + multiplier, 0) / WHEEL_SEGMENTS.length;
    expect(rtp).toBeGreaterThan(0.97);
    expect(rtp).toBeLessThan(1);
  });

  test('coinflip', () => {
    expect(0.5 * COINFLIP_PAYOUT).toBeCloseTo(0.98);
  });
});

describe('slots', () => {
  test('pays three of a kind, pairs, and nothing else', () => {
    expect(slotsPayout(['radiant', 'radiant', 'radiant'])).toEqual({ multiplier: 250, combo: 'triple', symbol: 'radiant' });
    expect(slotsPayout(['gold', 'duelist', 'gold'])).toEqual({ multiplier: 2, combo: 'pair', symbol: 'gold' });
    expect(slotsPayout(['gold', 'duelist', 'radiant'])).toEqual({ multiplier: 0, combo: 'none', symbol: null });
  });

  test('weighted picks follow the cumulative weights', () => {
    expect(pickWeighted(SLOT_SYMBOLS, fixed(0)).key).toBe('duelist');
    expect(pickWeighted(SLOT_SYMBOLS, fixed(0.999)).key).toBe('radiant');
  });
});

describe('coinflip and wheel', () => {
  test('a guessed side pays, a missed one does not', () => {
    expect(flipCoin('vandal', fixed(0.1))).toEqual({ multiplier: COINFLIP_PAYOUT, outcome: { choice: 'vandal', result: 'vandal' } });
    expect(flipCoin('vandal', fixed(0.9)).multiplier).toBe(0);
  });

  test('the wheel lands on the segment the roll points at', () => {
    expect(spinWheel(fixed(0.5)).outcome.segment).toBe(8);
    expect(spinWheel(fixed(0.5)).multiplier).toBe(WHEEL_SEGMENTS[8]);
  });
});

describe('crash', () => {
  test('crash point follows P(point >= m) = 0.98 / m', () => {
    expect(crashPoint(fixed(0))).toBe(1);
    expect(crashPoint(fixed(0.51))).toBe(2);
    expect(crashPoint(fixed(0.902))).toBe(10);
  });

  test('cashing out pays only when the crash comes later', () => {
    expect(playCrash(2, fixed(0.51)).multiplier).toBe(2);
    expect(playCrash(2.5, fixed(0.51)).multiplier).toBe(0);
  });
});

describe('voice credits', () => {
  test('pays 10 credits per full minute in voice', () => {
    expect(voiceAccrual(0, 0)).toEqual({ minutes: 0, credits: 0 });
    expect(voiceAccrual(59, 0)).toEqual({ minutes: 0, credits: 0 });
    expect(voiceAccrual(3_600, 0)).toEqual({ minutes: 60, credits: 600 });
  });

  test('pays each minute once and keeps partial minutes for later', () => {
    expect(voiceAccrual(150, 1)).toEqual({ minutes: 2, credits: 10 });
    expect(voiceAccrual(150, 2)).toEqual({ minutes: 2, credits: 0 });
  });

  test('never takes credits back when the voice total shrinks', () => {
    expect(voiceAccrual(60, 5)).toEqual({ minutes: 5, credits: 0 });
  });
});
