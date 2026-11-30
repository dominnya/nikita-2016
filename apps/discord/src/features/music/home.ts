import { client } from '~/client';
import { config } from '~/config';
import { lavalink } from '~/features/music/lavalink';
import { hasListeners, isVoiceConnected, joinChannel } from '~/features/music/voice';

import type { Player } from 'lavalink-client';

/** The bot's view of its voice connection in a guild, as reported to the keeper. */
export interface VoiceReport {
  readonly message: 'VOICE_STATE';
  readonly channel_id: string | null;
  readonly player: { readonly channel_id: string | null; readonly connected: boolean; readonly playing: boolean } | null;
  readonly home_channel_id: string | null;
  readonly busy: boolean;
}

// Guild -> channel the keeper asked the bot to hold. Kept in memory: the keeper re-sends it after a restart.
const homes = new Map<string, string>();
const idleTimers = new Map<string, ReturnType<typeof setTimeout>>();

/** Remembers the channel the bot should return to when idle. */
export function setHome(guildId: string, channelId: string): void {
  homes.set(guildId, channelId);
}

/** Returns the guild's home channel, if the keeper set one. */
export function getHome(guildId: string): string | null {
  return homes.get(guildId) ?? null;
}

/** True while a music session holds the bot outside its home channel: the keeper must not pull it back. */
export function isBusy(player: Player | undefined): boolean {
  if (!player?.voiceChannelId || player.voiceChannelId === getHome(player.guildId)) return false;
  return Boolean(player.queue.current) || idleTimers.has(player.guildId);
}

/** Cancels a pending idle countdown. */
export function cancelIdle(guildId: string): void {
  clearTimeout(idleTimers.get(guildId));
  idleTimers.delete(guildId);
}

/** Starts (or restarts) the idle countdown. The home channel never idles out. */
export function scheduleIdle(player: Player): void {
  cancelIdle(player.guildId);
  if (player.voiceChannelId && player.voiceChannelId === getHome(player.guildId)) return;

  idleTimers.set(
    player.guildId,
    setTimeout(() => void settle(player.guildId), config.idleTimeoutMs)
  );
}

/** Sends an idle player home, or destroys it in guilds without a home channel. */
async function settle(guildId: string): Promise<void> {
  idleTimers.delete(guildId);

  const player = lavalink.getPlayer(guildId);
  const inUse = player?.queue.current && !player.paused && hasListeners(player);
  if (!player || inUse) return;

  const home = getHome(guildId);
  if (!home) {
    await player.destroy();
    return;
  }

  await player.stopPlaying(true, false);
  await joinChannel({ guildId, voiceChannelId: home });
}

/** Reports the gateway's and Lavalink's view of the bot's voice connection in a guild. */
export async function describeVoice(guildId: string): Promise<VoiceReport> {
  const player = lavalink.getPlayer(guildId);
  const botId = client.user?.id ?? '';

  return {
    message: 'VOICE_STATE',
    channel_id: client.guilds.cache.get(guildId)?.voiceStates.cache.get(botId)?.channelId ?? null,
    player: player
      ? {
          channel_id: player.voiceChannelId,
          connected: await isVoiceConnected(player),
          playing: Boolean(player.queue.current) && !player.paused,
        }
      : null,
    home_channel_id: getHome(guildId),
    busy: isBusy(player),
  };
}

/** Leaves the user's session: back to the home channel if the guild has one, otherwise out of voice. */
export async function leave(player: Player): Promise<'home' | 'left'> {
  cancelIdle(player.guildId);
  const home = getHome(player.guildId);

  if (!home) {
    await player.destroy();
    return 'left';
  }

  await player.stopPlaying(true, false);
  if (player.voiceChannelId !== home) await joinChannel({ guildId: player.guildId, voiceChannelId: home });
  return 'home';
}
