import type { Player, Track } from 'lavalink-client';

export const AUTOPLAY_KEY = 'autoplay';
const AUTOPLAY_BATCH = 5;

/** Builds a query for tracks related to the last one: YouTube's own mix when possible. */
function relatedQuery(track: Track): string {
  if (track.info.sourceName === 'youtube') {
    return `https://www.youtube.com/watch?v=${track.info.identifier}&list=RD${track.info.identifier}`;
  }
  return `ytmsearch:${track.info.author}`;
}

/** Fills an empty queue with related tracks when autoplay is on (lavalink-client onEmptyQueue hook). */
export async function autoplay(player: Player, lastTrack: Track): Promise<void> {
  if (!player.getData<boolean>(AUTOPLAY_KEY) || !lastTrack) return;

  const result = await player.search({ query: relatedQuery(lastTrack) }, lastTrack.requester).catch(() => null);
  const played = new Set([lastTrack, ...player.queue.previous].map(track => track.info.identifier));
  const fresh = (result?.tracks ?? [])
    .filter(track => track.info.identifier && !played.has(track.info.identifier))
    .slice(0, AUTOPLAY_BATCH);

  if (fresh.length > 0) await player.queue.add(fresh);
}
