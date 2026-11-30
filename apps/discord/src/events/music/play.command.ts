import { ApplicationCommandOptionType } from 'discord.js';

import { queuedEmbed } from '~/features/music/embeds';
import { music, voice } from '~/features/music/guards';
import { busyElsewhere, joinChannel } from '~/features/music/voice';
import { define } from '~/utils/define';

export const route = 'play';
export const description = 'Включить трек или плейлист по ссылке или названию';

export const options = [
  {
    type: ApplicationCommandOptionType.String,
    name: 'запрос',
    description: 'Название или ссылка: YouTube, YouTube Music, Spotify, Яндекс Музыка...',
    required: true,
    autocomplete: true,
  },
];

export default define<'command'>()
  .guard([voice, music])
  .handle(async interaction => {
    const busyChannel = busyElsewhere(interaction.guildId, interaction.voiceChannelId);
    if (busyChannel) {
      return interaction.reply({ content: `🎶 Бот уже играет в <#${busyChannel}>.`, flags: ['Ephemeral'] });
    }

    await interaction.deferReply({ flags: ['Ephemeral'] });

    const player = await joinChannel({
      guildId: interaction.guildId,
      voiceChannelId: interaction.voiceChannelId,
      textChannelId: interaction.channelId,
    });

    const query = interaction.options.getString('запрос', true);
    const result = await player.search({ query }, interaction.user).catch(() => null);

    if (!result || result.tracks.length === 0) {
      const reason = result?.exception?.message;
      return interaction.editReply(reason ? `❌ Не удалось загрузить: ${reason}` : '❌ Ничего не найдено.');
    }

    const tracks = result.loadType === 'playlist' ? result.tracks : result.tracks.slice(0, 1);
    const position = player.queue.current ? player.queue.tracks.length + 1 : 0;

    await player.queue.add(tracks);
    if (!player.queue.current) await player.play({ paused: false });

    await interaction.editReply({ embeds: [queuedEmbed(tracks, result.playlist?.name ?? null, position)] });
  });
