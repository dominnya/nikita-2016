import { config } from '~/config';

export interface VoiceTarget {
  readonly guildId: string;
  readonly channelId: string;
}

// GUILD_VOICE and GUILD_STAGE_VOICE
const VOICE_CHANNEL_TYPES = new Set([2, 13]);
const UNKNOWN_VOICE_STATE = 10065;

/** Calls the Discord REST API as the bot, over plain HTTP: the keeper never opens a gateway session. */
function discord(path: string): Promise<Response> {
  return fetch(`${config.discordApiUrl}${path}`, {
    headers: { Authorization: `Bot ${config.botToken}` },
    signal: AbortSignal.timeout(10_000),
  });
}

/** Resolves the guild of a voice channel, failing when the id is not a guild voice channel. */
export async function resolveTarget(channelId: string): Promise<VoiceTarget> {
  const response = await discord(`/channels/${channelId}`);
  if (!response.ok) throw new Error(`GET /channels/${channelId} answered ${response.status}`);

  const channel = (await response.json()) as { guild_id?: string; type: number };
  if (!channel.guild_id || !VOICE_CHANNEL_TYPES.has(channel.type)) {
    throw new Error(`Channel ${channelId} is not a guild voice channel`);
  }

  return { guildId: channel.guild_id, channelId };
}

/** Returns the voice channel the bot sits in according to Discord itself, or null when it is in none. */
export async function fetchDiscordChannelId(guildId: string): Promise<string | null> {
  const response = await discord(`/guilds/${guildId}/voice-states/@me`);

  if (response.status === 404) {
    const error = (await response.json()) as { code?: number };
    if (error.code === UNKNOWN_VOICE_STATE) return null;
    throw new Error(`Guild ${guildId} is unknown to the bot (code ${error.code})`);
  }
  if (!response.ok) throw new Error(`GET voice state answered ${response.status}`);

  const state = (await response.json()) as { channel_id: string | null };
  return state.channel_id;
}
