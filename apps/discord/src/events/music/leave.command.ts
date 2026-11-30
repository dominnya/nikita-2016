import { player } from '~/features/music/guards';
import { leave } from '~/features/music/home';
import { define } from '~/utils/define';

export const route = 'leave';
export const description = 'Остановить музыку и отпустить бота';

export default define<'command'>()
  .guard([player])
  .handle(async interaction => {
    const result = await leave(interaction.player);

    await interaction.reply({
      content: result === 'home' ? '🏠 Музыка остановлена, бот вернулся в свой канал.' : '👋 Отключился.',
      flags: ['Ephemeral'],
    });
  });
