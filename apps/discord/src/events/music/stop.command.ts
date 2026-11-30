import { player } from '~/features/music/guards';
import { scheduleIdle } from '~/features/music/home';
import { define } from '~/utils/define';

export const route = 'stop';
export const description = 'Остановить воспроизведение и очистить очередь';

export default define<'command'>()
  .guard([player])
  .handle(async interaction => {
    await interaction.player.stopPlaying(true, false);
    scheduleIdle(interaction.player);

    await interaction.reply({ content: '⏹️ Остановлено, очередь очищена.', flags: ['Ephemeral'] });
  });
