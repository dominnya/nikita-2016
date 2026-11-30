import { AUTOPLAY_KEY } from '~/features/music/autoplay';
import { player } from '~/features/music/guards';
import { define } from '~/utils/define';

export const route = 'autoplay';
export const description = 'Включить или выключить автоплей похожих треков';

export default define<'command'>()
  .guard([player])
  .handle(async interaction => {
    const enabled = !interaction.player.getData<boolean>(AUTOPLAY_KEY);
    interaction.player.setData(AUTOPLAY_KEY, enabled);

    await interaction.reply({
      content: enabled ? '♾️ Автоплей включён: когда очередь кончится, включу похожее.' : '♾️ Автоплей выключен.',
      flags: ['Ephemeral'],
    });
  });
