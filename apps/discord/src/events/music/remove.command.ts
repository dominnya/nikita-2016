import { ApplicationCommandOptionType } from 'discord.js';

import { trackLink } from '~/features/music/format';
import { player } from '~/features/music/guards';
import { define } from '~/utils/define';

export const route = 'remove';
export const description = 'Убрать трек из очереди';

export const options = [
  {
    type: ApplicationCommandOptionType.Integer,
    name: 'позиция',
    description: 'Номер трека в /queue',
    required: true,
    minValue: 1,
  },
];

export default define<'command'>()
  .guard([player])
  .handle(async interaction => {
    const position = interaction.options.getInteger('позиция', true);
    const target = interaction.player.queue.tracks[position - 1];

    if (!target) {
      return interaction.reply({ content: `❌ В очереди нет позиции ${position}.`, flags: ['Ephemeral'] });
    }

    await interaction.player.queue.remove(position - 1);
    await interaction.reply({ content: `🗑️ Убрано: ${trackLink(target)}`, flags: ['Ephemeral'] });
  });
