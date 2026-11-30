import { player, track } from '~/features/music/guards';
import { define } from '~/utils/define';

export const route = 'replay';
export const description = 'Начать текущий трек сначала';

export default define<'command'>()
  .guard([player, track])
  .handle(async interaction => {
    if (!interaction.track.info.isSeekable) {
      return interaction.reply({ content: '❌ Этот трек нельзя перемотать.', flags: ['Ephemeral'] });
    }

    await interaction.player.seek(0);
    await interaction.reply({ content: '🔄 Сначала.', flags: ['Ephemeral'] });
  });
