import { EmbedBuilder } from 'discord.js';

import { trackLink } from '~/features/music/format';
import { player, track } from '~/features/music/guards';
import { define } from '~/utils/define';
import { truncate } from '~/utils/format';

export const route = 'lyrics';
export const description = 'Текст текущей песни';

const MAX_LYRICS_LENGTH = 4000;

export default define<'command'>()
  .guard([player, track])
  .handle(async interaction => {
    await interaction.deferReply({ flags: ['Ephemeral'] });

    // skipTrackSource: the YouTube video lyrics source fails on most tracks, YouTube Music / LRCLIB answer instead
    const lyrics = await interaction.player.getCurrentLyrics(true).catch(() => null);
    const text = lyrics?.text ?? lyrics?.lines.map(line => line.line).join('\n') ?? '';

    if (!text.trim()) {
      return interaction.editReply(`📝 Не нашёл текст для ${trackLink(interaction.track)}.`);
    }

    const embed = new EmbedBuilder()
      .setColor(0xe0245e)
      .setTitle(truncate(interaction.track.info.title, 256))
      .setDescription(truncate(text, MAX_LYRICS_LENGTH))
      .setFooter({ text: `Источник: ${lyrics?.provider ?? lyrics?.sourceName ?? 'неизвестен'}` });

    await interaction.editReply({ embeds: [embed] });
  });
