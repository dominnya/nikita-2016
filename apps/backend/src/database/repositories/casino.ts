import { db } from '~/database';
import { voiceAccrual } from '~/utils/casino/economy';

import type { TransactionSQL } from 'bun';
import type { GameResult } from '~/utils/casino/random';

export type CasinoGame = 'slots' | 'coinflip' | 'wheel' | 'crash';

interface OpenWallet {
  readonly profileId: number;
  /** Balance with the voice credits earned since the last payout already added */
  readonly balance: number;
  /** Credits earned in voice and paid out by this request (0 when none) */
  readonly earned: number;
  /** Voice minutes paid out, including this payout */
  readonly creditedMinutes: number;
}

export interface Wallet {
  readonly balance: number;
  /** Credits earned in voice and paid out by this request (0 when none) */
  readonly earned: number;
}

export interface RoundInput<Outcome> {
  readonly discordId: string;
  readonly guildId: string;
  readonly game: CasinoGame;
  readonly stake: number;
  /** Decides the round; only called once the stake is known to be covered */
  readonly resolve: () => GameResult<Outcome>;
}

export type Round<Outcome> =
  | { readonly status: 'insufficient'; readonly balance: number; readonly earned: number }
  | ({
      readonly status: 'played';
      readonly id: number;
      readonly payout: number;
      readonly balance: number;
      readonly earned: number;
    } & GameResult<Outcome>);

/** Creates (at the starting balance) or locks a member's wallet for the transaction, paying out new voice minutes. */
async function openWallet(tx: TransactionSQL, discordId: string, guildId: string): Promise<OpenWallet> {
  await tx`INSERT INTO profile (discord_id) VALUES (${discordId}) ON CONFLICT (discord_id) DO NOTHING`;

  // The no-op update returns the existing row and keeps it locked until the transaction ends
  const [row] = await tx<{ profile_id: number; balance: number; credited_minutes: number }[]>`
    INSERT INTO wallet (profile_id, guild_id)
    SELECT id, ${guildId} FROM profile WHERE discord_id = ${discordId}
    ON CONFLICT (profile_id, guild_id) DO UPDATE SET updated_at = now()
    RETURNING profile_id, balance, credited_minutes
  `;
  const [voice] = await tx<{ voice_seconds: number }[]>`
    SELECT voice_seconds FROM voice_total WHERE profile_id = ${row.profile_id} AND guild_id = ${guildId}
  `;

  const accrual = voiceAccrual(voice?.voice_seconds ?? 0, row.credited_minutes);
  return { profileId: row.profile_id, balance: row.balance + accrual.credits, earned: accrual.credits, creditedMinutes: accrual.minutes };
}

/** Stores a wallet's new balance and the voice minutes paid out. */
async function saveWallet(tx: TransactionSQL, wallet: OpenWallet & { readonly guildId: string }): Promise<void> {
  await tx`
    UPDATE wallet SET balance = ${wallet.balance}, credited_minutes = ${wallet.creditedMinutes}
    WHERE profile_id = ${wallet.profileId} AND guild_id = ${wallet.guildId}
  `;
}

/** A member's balance in a guild, with the voice credits earned since the last read paid out. */
async function wallet(discordId: string, guildId: string): Promise<Wallet> {
  return db.begin(async tx => {
    const opened = await openWallet(tx, discordId, guildId);
    if (opened.earned > 0) await saveWallet(tx, { ...opened, guildId });

    return { balance: opened.balance, earned: opened.earned };
  });
}

/** Plays one round atomically: pays out voice credits, checks the stake, lets the game decide, settles and records the round. */
async function play<Outcome>(input: RoundInput<Outcome>): Promise<Round<Outcome>> {
  return db.begin(async tx => {
    const opened = await openWallet(tx, input.discordId, input.guildId);

    if (input.stake > opened.balance) {
      if (opened.earned > 0) await saveWallet(tx, { ...opened, guildId: input.guildId });
      return { status: 'insufficient', balance: opened.balance, earned: opened.earned } as const;
    }

    const result = input.resolve();
    const payout = Math.floor(input.stake * result.multiplier);
    const balance = opened.balance - input.stake + payout;

    await saveWallet(tx, { ...opened, balance, guildId: input.guildId });
    const [round] = await tx<{ id: number }[]>`
      INSERT INTO casino_round (profile_id, guild_id, game, stake, payout, multiplier, outcome)
      VALUES (
        ${opened.profileId}, ${input.guildId}, ${input.game}::casino_game, ${input.stake},
        ${payout}, ${result.multiplier}, ${JSON.stringify(result.outcome)}::JSONB
      )
      RETURNING id
    `;

    return { status: 'played', id: round.id, payout, balance, earned: opened.earned, ...result } as const;
  });
}

export const casino = {
  wallet,
  play,
};
