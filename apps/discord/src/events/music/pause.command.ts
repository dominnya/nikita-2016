import { player, track } from '~/features/music/guards';
import { define } from '~/utils/define';

export const route = 'pause';
export const description = 'Поставить на паузу';

export default define<'command'>()
  .guard([player, track])
  .handle(async interaction => {
    if (interaction.player.paused) {
      return interaction.reply({ content: '⏸️ Уже на паузе.', flags: ['Ephemeral'] });
    }

    await interaction.player.pause();
    await interaction.reply({ content: '⏸️ Пауза.', flags: ['Ephemeral'] });
  });
