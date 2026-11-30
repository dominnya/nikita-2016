import { trackLink } from '~/features/music/format';
import { player } from '~/features/music/guards';
import { define } from '~/utils/define';

export const route = 'previous';
export const description = 'Включить предыдущий трек';

export default define<'command'>()
  .guard([player])
  .handle(async interaction => {
    const previous = await interaction.player.queue.shiftPrevious();
    if (!previous) {
      return interaction.reply({ content: '⏮️ История пуста.', flags: ['Ephemeral'] });
    }

    // The current track goes back to the front of the queue, so "skip" returns to it
    const current = interaction.player.queue.current;
    if (current) await interaction.player.queue.add(current, 0);
    await interaction.player.play({ clientTrack: previous });

    await interaction.reply({ content: `⏮️ Включаю: ${trackLink(previous)}`, flags: ['Ephemeral'] });
  });
