import { ApplicationCommandOptionType } from 'discord.js';

import { REPEAT_LABELS } from '~/features/music/format';
import { player } from '~/features/music/guards';
import { define } from '~/utils/define';

import type { RepeatMode } from 'lavalink-client';

export const route = 'loop';
export const description = 'Режим повтора';

export const options = [
  {
    type: ApplicationCommandOptionType.String,
    name: 'режим',
    description: 'Что повторять',
    required: true,
    choices: [
      { name: 'Выключить', value: 'off' },
      { name: 'Трек', value: 'track' },
      { name: 'Очередь', value: 'queue' },
    ],
  },
];

export default define<'command'>()
  .guard([player])
  .handle(async interaction => {
    const mode = interaction.options.getString('режим', true) as RepeatMode;

    await interaction.player.setRepeatMode(mode);
    await interaction.reply({ content: `🔁 Повтор: ${REPEAT_LABELS[mode]}.`, flags: ['Ephemeral'] });
  });
