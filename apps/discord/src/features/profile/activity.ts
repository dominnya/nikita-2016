import { syncVoiceActivity } from '~/api/voice';
import { client } from '~/client';
import { config } from '~/config';
import { logger } from '~/utils/logger';

import type { Guild } from 'discord.js';

/** Members whose voice time counts: in a voice channel, not in the AFK channel, not bots. */
function activeMembers(guild: Guild): string[] {
  return guild.voiceStates.cache
    .filter(state => state.channelId && state.channelId !== guild.afkChannelId)
    .filter(state => state.id !== client.user?.id && !state.member?.user.bot)
    .map(state => state.id);
}

/** Who sits in voice right now, per guild. Unavailable guilds (outages) are left out so their sessions stay open. */
function snapshot(): { guild_id: string; members: string[] }[] {
  return client.guilds.cache.filter(guild => guild.available).map(guild => ({ guild_id: guild.id, members: activeMembers(guild) }));
}

/** Reports voice activity now, then every VOICE_ACTIVITY_INTERVAL_MS. A failed sync is logged and retried on the next tick. */
export function startVoiceActivity(): void {
  const loop = async (): Promise<void> => {
    await syncVoiceActivity(snapshot()).catch((error: unknown) => logger.warn('Voice activity sync failed:', error));
    setTimeout(() => void loop(), config.voiceActivityIntervalMs);
  };

  logger.success(`Tracking voice activity every ${config.voiceActivityIntervalMs / 1000}s`);
  void loop();
}
