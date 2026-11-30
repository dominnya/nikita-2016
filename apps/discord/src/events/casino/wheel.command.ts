import { playGame } from '~/api/casino';
import { room, seat } from '~/features/casino/guards';
import { STAKE_OPTION, stakeOption } from '~/features/casino/options';
import { renderWheel } from '~/features/casino/render/wheel';
import { formatCredits, playRound } from '~/features/casino/round';
import { formatMultiplier } from '~/features/casino/theme';
import { define } from '~/utils/define';

export const route = 'wheel';
export const description = 'Колесо фортуны с рангами Valorant: от x0 до x5';
export const dmPermission = false;

export const options = [stakeOption()];

export default define<'command'>()
  .guard([seat, room])
  .handle(async interaction => {
    await playRound(interaction.table, {
      title: '🎡 Колесо рангов',
      play: () =>
        playGame('/casino/wheel', {
          discord_id: interaction.user.id,
          guild_id: interaction.guildId,
          stake: interaction.options.getInteger(STAKE_OPTION, true),
        }),
      render: renderWheel,
      verdict: round => `Колесо остановилось на ${formatMultiplier(round.multiplier)}: выплата ${formatCredits(round.payout)}.`,
    });
  });
