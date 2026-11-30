import { player } from '~/features/music/guards';
import { define } from '~/utils/define';

export const route = 'clear';
export const description = 'Очистить очередь, не трогая текущий трек';

export default define<'command'>()
  .guard([player])
  .handle(async interaction => {
    const count = interaction.player.queue.tracks.length;
    if (count === 0) {
      return interaction.reply({ content: '🧹 Очередь и так пуста.', flags: ['Ephemeral'] });
    }

    await interaction.player.queue.splice(0, count);
    await interaction.reply({ content: `🧹 Очередь очищена: ${count} треков.`, flags: ['Ephemeral'] });
  });
