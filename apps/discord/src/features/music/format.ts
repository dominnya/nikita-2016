import { escapeMarkdown } from 'discord.js';

import { truncate } from '~/utils/format';

import type { RepeatMode, Track, UnresolvedTrack } from 'lavalink-client';

const BAR_SIZE = 16;

export const REPEAT_LABELS: Record<RepeatMode, string> = {
  off: 'выключен',
  track: '🔂 трек',
  queue: '🔁 очередь',
};

/** Formats milliseconds as m:ss or h:mm:ss. */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(Math.floor(ms / 1000), 0);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');

  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}

/** Parses "90", "1:30" or "1:02:03" into milliseconds; null when malformed. */
export function parseDuration(text: string): number | null {
  const parts = text.trim().split(':');
  if (parts.length > 3 || parts.some(part => !/^\d+$/.test(part))) return null;

  return parts.reduce((total, part) => total * 60 + Number(part), 0) * 1000;
}

/** Duration of a track, or LIVE for streams. */
export function trackLength(track: Track | UnresolvedTrack): string {
  return track.info.isStream ? '🔴 LIVE' : formatDuration(track.info.duration ?? 0);
}

/** Markdown link to a track with its author, safe for embeds. */
export function trackLink(track: Track | UnresolvedTrack, maxTitle = 60): string {
  const title = escapeMarkdown(truncate(track.info.title, maxTitle));
  const author = track.info.author ? ` - ${escapeMarkdown(truncate(track.info.author, 30))}` : '';
  return track.info.uri ? `[${title}](${track.info.uri})${author}` : `${title}${author}`;
}

/** Text progress bar for the current position. */
export function progressBar(position: number, duration: number): string {
  const filled = duration > 0 ? Math.min(Math.round((position / duration) * BAR_SIZE), BAR_SIZE) : 0;
  return `${'▬'.repeat(filled)}🔘${'▬'.repeat(BAR_SIZE - filled)}`;
}

/** Mention of the user who queued the track, if known. */
export function requesterMention(track: Track | UnresolvedTrack): string | null {
  const requester = track.requester as { id?: string } | undefined;
  return requester?.id ? `<@${requester.id}>` : null;
}
