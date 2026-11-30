import { player } from '~/features/music/guards';
import { define } from '~/utils/define';

export const route = 'shuffle';
export const description = 'Перемешать очередь';

export default define<'command'>()
  .guard([player])
  .handle(async interaction => {
    if (interaction.player.queue.tracks.length < 2) {
      return interaction.reply({ content: '🔀 В очереди слишком мало треков.', flags: ['Ephemeral'] });
    }

    await interaction.player.queue.shuffle();
    await interaction.reply({ content: `🔀 Перемешано: ${interaction.player.queue.tracks.length} треков.`, flags: ['Ephemeral'] });
  });
