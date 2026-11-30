import { ApplicationCommandOptionType } from 'discord.js';

import { player } from '~/features/music/guards';
import { define } from '~/utils/define';

export const route = 'volume';
export const description = 'Показать или изменить громкость';

export const options = [
  {
    type: ApplicationCommandOptionType.Integer,
    name: 'громкость',
    description: 'От 0 до 150 процентов',
    required: false,
    minValue: 0,
    maxValue: 150,
  },
];

export default define<'command'>()
  .guard([player])
  .handle(async interaction => {
    const volume = interaction.options.getInteger('громкость');

    if (volume === null) {
      return interaction.reply({ content: `🔊 Громкость: ${interaction.player.volume}%`, flags: ['Ephemeral'] });
    }

    await interaction.player.setVolume(volume);
    await interaction.reply({ content: `${volume === 0 ? '🔇' : '🔊'} Громкость: ${volume}%`, flags: ['Ephemeral'] });
  });
