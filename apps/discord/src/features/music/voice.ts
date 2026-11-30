import { client } from '~/client';
import { config } from '~/config';
import { lavalink } from '~/features/music/lavalink';

import type { Player } from 'lavalink-client';

export interface JoinOptions {
  readonly guildId: string;
  readonly voiceChannelId: string;
  readonly textChannelId?: string;
  /** Drop and re-open the voice connection even if the bot already sits in the channel */
  readonly reconnect?: boolean;
}

/** Puts the bot in a voice channel: creates the player, moves it, or revives its voice connection. */
export async function joinChannel(options: JoinOptions): Promise<Player> {
  const player =
    lavalink.getPlayer(options.guildId) ??
    lavalink.createPlayer({
      guildId: options.guildId,
      voiceChannelId: options.voiceChannelId,
      textChannelId: options.textChannelId,
      selfDeaf: true,
      volume: config.defaultVolume,
    });

  if (options.textChannelId) Object.assign(player, { textChannelId: options.textChannelId });

  if (player.options.voiceChannelId !== options.voiceChannelId) {
    await player.changeVoiceState({ voiceChannelId: options.voiceChannelId, selfDeaf: true });
    return player;
  }

  // Trust the gateway, not player.voiceChannelId: a new player already carries the target channel before it ever joined
  const seated = userVoiceChannelId(options.guildId, client.user?.id ?? '') === options.voiceChannelId;

  if (options.reconnect && seated) {
    // A join to the current channel is not guaranteed to hand out fresh voice credentials: leave first
    await player.disconnect(true);
    await Bun.sleep(1_000);
  }

  if (options.reconnect || !seated) await player.connect();
  return player;
}

/** Channel where the bot is playing for someone else: another channel with a track loaded. */
export function busyElsewhere(guildId: string, channelId: string): string | null {
  const player = lavalink.getPlayer(guildId);
  return player?.voiceChannelId && player.voiceChannelId !== channelId && player.queue.current ? player.voiceChannelId : null;
}

/** Asks Lavalink itself whether it holds a live voice connection for the player. */
export async function isVoiceConnected(player: Player): Promise<boolean> {
  if (!player.node.sessionId) return false;

  const state = (await player.node.request(`/sessions/${player.node.sessionId}/players/${player.guildId}`).catch(() => null)) as {
    state?: { connected?: boolean };
  } | null;

  return state?.state?.connected ?? false;
}

/** True when at least one human sits in the player's voice channel. */
export function hasListeners(player: Player): boolean {
  const guild = client.guilds.cache.get(player.guildId);
  return Boolean(guild?.voiceStates.cache.some(state => state.channelId === player.voiceChannelId && !state.member?.user.bot));
}

/** Voice channel the user sits in, from the gateway cache. */
export function userVoiceChannelId(guildId: string, userId: string): string | null {
  return client.guilds.cache.get(guildId)?.voiceStates.cache.get(userId)?.channelId ?? null;
}
