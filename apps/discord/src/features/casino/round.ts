import { AttachmentBuilder, EmbedBuilder } from 'discord.js';

import { SPIN_SECONDS } from '~/features/casino/gif';
import { logger } from '~/utils/logger';

import type { GamePath, PlayResult, Round, RoundSummary } from '~/api/casino';
import type { Table } from '~/features/casino/table';

const FILE = 'round.gif';

/** Mirrors the backend's payout for voice time (apps/backend/src/utils/casino/economy.ts) */
export const CREDITS_PER_VOICE_MINUTE = 10;

export interface Game<Path extends GamePath> {
  readonly title: string;
  readonly play: () => Promise<PlayResult<Path>>;
  readonly render: (round: Round<Path>) => Promise<Buffer>;
  /** How the round ended, revealed once the animation lands */
  readonly verdict: (round: Round<Path>) => string;
}

const coins = new Intl.NumberFormat('ru-RU');

/** Play money as shown to players: "12 500 кр." (Valorant credits). */
export function formatCredits(amount: number): string {
  return `${coins.format(amount)} кр.`;
}

/** The animation message: posted once and never edited, since an edit makes Discord replay the GIF. */
function spinEmbed(title: string, round: RoundSummary): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(0x8b978f)
    .setTitle(title)
    .setDescription(`Ставка ${formatCredits(round.stake)}`)
    .setImage(`attachment://${FILE}`);
}

/** The result: verdict, stake, net result and balance. */
function resultEmbed(title: string, round: RoundSummary, verdict: string): EmbedBuilder {
  const net = round.payout - round.stake;

  return new EmbedBuilder()
    .setColor(net >= 0 ? 0x3ee6a8 : 0xff4655)
    .setTitle(title)
    .setDescription(verdict)
    .addFields(
      { name: 'Ставка', value: formatCredits(round.stake), inline: true },
      { name: 'Итог', value: `${net >= 0 ? '+' : '-'}${formatCredits(Math.abs(net))}`, inline: true },
      { name: 'Баланс', value: formatCredits(round.balance), inline: true },
      ...(round.earned > 0 ? [{ name: '🎙️ За войс', value: `+${formatCredits(round.earned)} за время в голосовых каналах.` }] : [])
    );
}

/** Plays a round end to end: the backend decides and settles, the bot animates, the result follows up when the GIF lands. */
export async function playRound<Path extends GamePath>(table: Table, game: Game<Path>): Promise<void> {
  const result = await game.play();

  if (result.status !== 'played') {
    const reason =
      result.status === 'insufficient'
        ? `💸 Не хватает кредитов: на балансе ${formatCredits(result.balance)}. Сидите в голосовых каналах: ${CREDITS_PER_VOICE_MINUTE} кр. за минуту.`
        : '❌ Казино недоступно, попробуйте позже.';
    await table.open({ content: reason });
    return;
  }

  const { round } = result;
  const gif = await game.render(round).catch((error: unknown) => logger.error('Casino render failed:', error));

  // The round is already settled: without an animation the result is shown right away
  if (!gif) {
    await table.open({ embeds: [resultEmbed(game.title, round, game.verdict(round))] });
    return;
  }

  await table.open({ embeds: [spinEmbed(game.title, round)], files: [new AttachmentBuilder(gif, { name: FILE })] });
  await Bun.sleep(SPIN_SECONDS * 1000);
  await table.follow({ embeds: [resultEmbed(game.title, round, game.verdict(round))] });
}
