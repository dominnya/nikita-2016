import { ApplicationCommandOptionType } from 'discord.js';

import { queueEmbed } from '~/features/music/embeds';
import { player } from '~/features/music/guards';
import { define } from '~/utils/define';

export const route = 'queue';
export const description = 'Показать очередь';

export const options = [
  {
    type: ApplicationCommandOptionType.Integer,
    name: 'страница',
    description: 'Номер страницы',
    required: false,
    minValue: 1,
  },
];

export default define<'command'>()
  .guard([player])
  .handle(async interaction => {
    const page = interaction.options.getInteger('страница') ?? 1;
    await interaction.reply({ embeds: [queueEmbed(interaction.player, page)], flags: ['Ephemeral'] });
  });
