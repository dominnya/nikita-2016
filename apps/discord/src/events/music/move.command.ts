import { ApplicationCommandOptionType } from 'discord.js';

import { trackLink } from '~/features/music/format';
import { player } from '~/features/music/guards';
import { define } from '~/utils/define';

export const route = 'move';
export const description = 'Переставить трек в очереди';

export const options = [
  {
    type: ApplicationCommandOptionType.Integer,
    name: 'откуда',
    description: 'Текущая позиция трека в /queue',
    required: true,
    minValue: 1,
  },
  {
    type: ApplicationCommandOptionType.Integer,
    name: 'куда',
    description: 'Новая позиция',
    required: true,
    minValue: 1,
  },
];

export default define<'command'>()
  .guard([player])
  .handle(async interaction => {
    const from = interaction.options.getInteger('откуда', true);
    const to = interaction.options.getInteger('куда', true);
    const { queue } = interaction.player;
    const target = queue.tracks[from - 1];

    if (!target || to > queue.tracks.length) {
      return interaction.reply({ content: `❌ Позиции должны быть от 1 до ${queue.tracks.length}.`, flags: ['Ephemeral'] });
    }

    await queue.remove(from - 1);
    await queue.add(target, to - 1);
    await interaction.reply({ content: `↕️ ${trackLink(target)} теперь на позиции ${to}.`, flags: ['Ephemeral'] });
  });
