import { EmbedBuilder } from 'discord.js';

import { AUTOPLAY_KEY } from '~/features/music/autoplay';
import { formatDuration, progressBar, REPEAT_LABELS, requesterMention, trackLength, trackLink } from '~/features/music/format';

import type { Player, Track, UnresolvedTrack } from 'lavalink-client';

export const QUEUE_PAGE_SIZE = 10;
const COLOR = 0xe0245e;

/** Announcement for a track that just started. */
export function trackStartEmbed(track: Track): EmbedBuilder {
  const requester = requesterMention(track);

  return new EmbedBuilder()
    .setColor(COLOR)
    .setAuthor({ name: 'Сейчас играет' })
    .setDescription(trackLink(track, 80))
    .setThumbnail(track.info.artworkUrl ?? null)
    .addFields(
      { name: 'Длительность', value: trackLength(track), inline: true },
      ...(requester ? [{ name: 'Заказал', value: requester, inline: true }] : [])
    );
}

/** Current track with progress and player settings. */
export function nowPlayingEmbed(player: Player, track: Track): EmbedBuilder {
  const position = track.info.isStream ? '🔴 LIVE' : `${formatDuration(player.position)} / ${formatDuration(track.info.duration)}`;
  const state = player.paused ? '⏸️ Пауза' : '▶️ Играет';

  return new EmbedBuilder()
    .setColor(COLOR)
    .setAuthor({ name: state })
    .setDescription(`${trackLink(track, 80)}\n\n${progressBar(player.position, track.info.duration)}\n\`${position}\``)
    .setThumbnail(track.info.artworkUrl ?? null)
    .addFields(
      { name: 'Громкость', value: `${player.volume}%`, inline: true },
      { name: 'Повтор', value: REPEAT_LABELS[player.repeatMode], inline: true },
      { name: 'Автоплей', value: player.getData<boolean>(AUTOPLAY_KEY) ? 'включён' : 'выключен', inline: true },
      { name: 'В очереди', value: String(player.queue.tracks.length), inline: true }
    );
}

/** Confirmation for tracks added to the queue. */
export function queuedEmbed(tracks: readonly (Track | UnresolvedTrack)[], playlistName: string | null, position: number): EmbedBuilder {
  const [first] = tracks;
  const description = playlistName
    ? `Плейлист **${playlistName}**: ${tracks.length} треков`
    : `${trackLink(first, 80)} \`${trackLength(first)}\``;

  return new EmbedBuilder()
    .setColor(COLOR)
    .setAuthor({ name: position === 0 ? 'Включаю' : 'Добавлено в очередь' })
    .setDescription(description)
    .setFooter(position > 0 ? { text: `Позиция в очереди: ${position}` } : null);
}

/** One page of the queue. */
export function queueEmbed(player: Player, page: number): EmbedBuilder {
  const tracks = player.queue.tracks;
  const pages = Math.max(Math.ceil(tracks.length / QUEUE_PAGE_SIZE), 1);
  const current = Math.min(Math.max(page, 1), pages);
  const offset = (current - 1) * QUEUE_PAGE_SIZE;

  const lines = tracks
    .slice(offset, offset + QUEUE_PAGE_SIZE)
    .map((track, index) => `\`${offset + index + 1}.\` ${trackLink(track, 50)} \`${trackLength(track)}\``);

  const now = player.queue.current ? `**Сейчас:** ${trackLink(player.queue.current, 60)}\n\n` : '';
  const total = formatDuration(player.queue.utils.totalDuration());

  return new EmbedBuilder()
    .setColor(COLOR)
    .setAuthor({ name: 'Очередь' })
    .setDescription(`${now}${lines.join('\n') || 'Очередь пуста.'}`)
    .setFooter({ text: `Страница ${current}/${pages} · ${tracks.length} треков · ${total}` });
}
