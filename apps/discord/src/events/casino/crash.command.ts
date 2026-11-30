import { ApplicationCommandOptionType } from 'discord.js';

import { playGame } from '~/api/casino';
import { room, seat } from '~/features/casino/guards';
import { STAKE_OPTION, stakeOption } from '~/features/casino/options';
import { renderCrash } from '~/features/casino/render/crash';
import { formatCredits, playRound } from '~/features/casino/round';
import { formatMultiplier } from '~/features/casino/theme';
import { define } from '~/utils/define';

const TARGET_OPTION = 'забрать_на';

export const route = 'crash';
export const description = 'Краш «Ранкед»: множитель растёт по рангам до деранка, заберите вовремя';
export const dmPermission = false;

export const options = [
  stakeOption(),
  {
    type: ApplicationCommandOptionType.Number,
    name: TARGET_OPTION,
    description: 'Множитель, на котором забрать выигрыш (1.01 - 100)',
    required: true,
    minValue: 1.01,
    maxValue: 100,
  },
];

export default define<'command'>()
  .guard([seat, room])
  .handle(async interaction => {
    await playRound(interaction.table, {
      title: '📈 Краш: Ранкед',
      play: () =>
        playGame('/casino/crash', {
          discord_id: interaction.user.id,
          guild_id: interaction.guildId,
          stake: interaction.options.getInteger(STAKE_OPTION, true),
          target: interaction.options.getNumber(TARGET_OPTION, true),
        }),
      render: renderCrash,
      verdict: round => {
        const { crash_point: point, target } = round.outcome;
        return round.multiplier > 0
          ? `Деранк на ${formatMultiplier(point)}, вы забрали на ${formatMultiplier(target)}: выплата ${formatCredits(round.payout)}.`
          : `Деранк на ${formatMultiplier(point)}, раньше цели ${formatMultiplier(target)}.`;
      },
    });
  });
