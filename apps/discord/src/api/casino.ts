import { bfetch } from '~/api/client';

import type { paths } from '~types';

export type GamePath = '/casino/slots' | '/casino/coinflip' | '/casino/wheel' | '/casino/crash';
export type RoundRequest<Path extends GamePath> = paths[Path]['post']['requestBody']['content']['application/json'];
/** What every round reports, whatever the game. */
export interface RoundSummary {
  readonly id: number;
  readonly stake: number;
  readonly payout: number;
  readonly multiplier: number;
  readonly balance: number;
  /** Credits earned in voice and paid out by this round */
  readonly earned: number;
}

type Outcome<Path extends GamePath> = paths[Path]['post']['responses'] extends {
  200: { content: { 'application/json': { round: { outcome: infer Played } } } };
}
  ? Played
  : never;

export type Round<Path extends GamePath> = RoundSummary & { readonly outcome: Outcome<Path> };
export type Wallet = paths['/casino/wallet']['get']['responses']['200']['content']['application/json'];

export type PlayResult<Path extends GamePath> =
  | { readonly status: 'played'; readonly round: Round<Path> }
  | { readonly status: 'insufficient'; readonly balance: number }
  | { readonly status: 'unavailable' };

/** Plays one round: the backend decides the outcome and settles the wallet. */
export async function playGame<Path extends GamePath>(path: Path, body: RoundRequest<Path>): Promise<PlayResult<Path>> {
  const response = (await bfetch(path, { method: 'post', body } as never).catch(() => null)) as {
    readonly message: string;
    readonly round?: Round<Path>;
    readonly balance?: number;
  } | null;

  if (response?.message === 'ROUND_PLAYED' && response.round) return { status: 'played', round: response.round };
  if (response?.message === 'INSUFFICIENT_FUNDS') return { status: 'insufficient', balance: response.balance ?? 0 };
  return { status: 'unavailable' };
}

/** A member's balance (topped up when below the threshold); null when the backend is unavailable. */
export async function fetchWallet(discordId: string, guildId: string): Promise<Wallet | null> {
  const response = await bfetch('/casino/wallet', { method: 'get', query: { discord_id: discordId, guild_id: guildId } }).catch(() => null);
  return response?.message === 'WALLET_FETCHED' ? response : null;
}
