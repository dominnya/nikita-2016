import { playGame } from '~/api/casino';
import { room, seat } from '~/features/casino/guards';
import { STAKE_OPTION, stakeOption } from '~/features/casino/options';
import { renderSlots } from '~/features/casino/render/slots';
import { formatCredits, playRound } from '~/features/casino/round';
import { formatMultiplier } from '~/features/casino/theme';
import { define } from '~/utils/define';

export const route = 'slots';
export const description = 'Слоты с ролями и рангами Valorant: три Радианта - x250';
export const dmPermission = false;

export const options = [stakeOption()];

export default define<'command'>()
  .guard([seat, room])
  .handle(async interaction => {
    await playRound(interaction.table, {
      title: '🎰 Слоты',
      play: () =>
        playGame('/casino/slots', {
          discord_id: interaction.user.id,
          guild_id: interaction.guildId,
          stake: interaction.options.getInteger(STAKE_OPTION, true),
        }),
      render: renderSlots,
      verdict: round =>
        round.multiplier > 0
          ? `${round.outcome.combo === 'triple' ? 'Три' : 'Два'} одинаковых: ${formatMultiplier(round.multiplier)}, выплата ${formatCredits(round.payout)}.`
          : 'Совпадений нет.',
    });
  });
