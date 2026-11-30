/** Source of uniform floats in [0, 1); injectable so the games stay pure and testable. */
export type Random = () => number;

/** What a game decides: the payout multiplier and how the round ended (sent to the bot to animate). */
export interface GameResult<Outcome> {
  readonly multiplier: number;
  readonly outcome: Outcome;
}

/** Uniform float in [0, 1) from the system CSPRNG. */
export function secureRandom(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
}

/** Picks an item with probability proportional to its weight. */
export function pickWeighted<T extends { readonly weight: number }>(items: readonly T[], random: Random): T {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  const roll = random() * total;
  const bounds = items.reduce<number[]>((acc, item) => [...acc, (acc.at(-1) ?? 0) + item.weight], []);

  return items[bounds.findIndex(bound => roll < bound)] ?? items[items.length - 1];
}
