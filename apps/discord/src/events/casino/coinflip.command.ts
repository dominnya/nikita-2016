import { ApplicationCommandOptionType } from 'discord.js';

import { playGame } from '~/api/casino';
import { room, seat } from '~/features/casino/guards';
import { STAKE_OPTION, stakeOption } from '~/features/casino/options';
import { renderCoinflip } from '~/features/casino/render/coinflip';
import { formatCredits, playRound } from '~/features/casino/round';
import { define } from '~/utils/define';

const SIDE_OPTION = 'сторона';
const SIDES = { vandal: 'Vandal', phantom: 'Phantom' } as const;

export const route = 'coinflip';
export const description = 'Монетка Vandal или Phantom: угадали сторону - x1.96';
export const dmPermission = false;

export const options = [
  {
    type: ApplicationCommandOptionType.String,
    name: SIDE_OPTION,
    description: 'На какую сторону ставите',
    required: true,
    choices: Object.entries(SIDES).map(([value, name]) => ({ name, value })),
  },
  stakeOption(),
];

export default define<'command'>()
  .guard([seat, room])
  .handle(async interaction => {
    await playRound(interaction.table, {
      title: '🪙 Vandal или Phantom',
      play: () =>
        playGame('/casino/coinflip', {
          discord_id: interaction.user.id,
          guild_id: interaction.guildId,
          stake: interaction.options.getInteger(STAKE_OPTION, true),
          choice: interaction.options.getString(SIDE_OPTION, true) as keyof typeof SIDES,
        }),
      render: renderCoinflip,
      verdict: round =>
        round.multiplier > 0
          ? `Выпал ${SIDES[round.outcome.result]}: угадали, выплата ${formatCredits(round.payout)}.`
          : `Выпал ${SIDES[round.outcome.result]}: не угадали.`,
    });
  });
