import { player, track } from '~/features/music/guards';
import { define } from '~/utils/define';

export const route = 'resume';
export const description = 'Продолжить воспроизведение';

export default define<'command'>()
  .guard([player, track])
  .handle(async interaction => {
    if (!interaction.player.paused) {
      return interaction.reply({ content: '▶️ И так играет.', flags: ['Ephemeral'] });
    }

    await interaction.player.resume();
    await interaction.reply({ content: '▶️ Продолжаю.', flags: ['Ephemeral'] });
  });
