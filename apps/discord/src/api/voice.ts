import { bfetch } from '~/api/client';

import type { paths } from '~types';

export type VoiceStats = paths['/profile/voice']['get']['responses']['200']['content']['application/json'];
export type LeaderboardEntry = paths['/leaderboard']['get']['responses']['200']['content']['application/json']['entries'][number];
export type VoiceSnapshot = paths['/voice/activity']['put']['requestBody']['content']['application/json']['guilds'];

/** Reports who sits in voice right now; throws when the backend does not confirm. */
export async function syncVoiceActivity(guilds: VoiceSnapshot): Promise<void> {
  const response = await bfetch('/voice/activity', { method: 'put', body: { guilds } });
  if (response.message !== 'VOICE_ACTIVITY_SYNCED') throw new Error(response.message);
}

/** A member's voice time and rank in a guild; null when the backend is unavailable. */
export async function fetchVoiceStats(discordId: string, guildId: string): Promise<VoiceStats | null> {
  const response = await bfetch('/profile/voice', { method: 'get', query: { discord_id: discordId, guild_id: guildId } }).catch(() => null);
  return response?.message === 'VOICE_STATS_FETCHED' ? response : null;
}

/** A guild's top members by voice time; null when the backend is unavailable. */
export async function fetchLeaderboard(guildId: string, limit: number): Promise<readonly LeaderboardEntry[] | null> {
  const response = await bfetch('/leaderboard', { method: 'get', query: { guild_id: guildId, limit } }).catch(() => null);
  return response?.message === 'LEADERBOARD_FETCHED' ? response.entries : null;
}
