import { ApplicationCommandOptionType } from 'discord.js';

import { formatDuration, parseDuration } from '~/features/music/format';
import { player, track } from '~/features/music/guards';
import { define } from '~/utils/define';

export const route = 'seek';
export const description = 'Перемотать на нужное место трека';

export const options = [
  {
    type: ApplicationCommandOptionType.String,
    name: 'время',
    description: 'Например 90, 1:30 или 1:02:03',
    required: true,
  },
];

export default define<'command'>()
  .guard([player, track])
  .handle(async interaction => {
    const position = parseDuration(interaction.options.getString('время', true));
    const { duration, isSeekable } = interaction.track.info;

    if (!isSeekable) {
      return interaction.reply({ content: '❌ Этот трек нельзя перемотать.', flags: ['Ephemeral'] });
    }
    if (position === null || position > duration) {
      return interaction.reply({ content: `❌ Укажите время от 0:00 до ${formatDuration(duration)}.`, flags: ['Ephemeral'] });
    }

    await interaction.player.seek(position);
    await interaction.reply({ content: `⏩ Перемотано на ${formatDuration(position)}.`, flags: ['Ephemeral'] });
  });
