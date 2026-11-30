import { config } from '~/config';

/** What the bot reports about its voice connection in one guild (GET /voice/{guild_id}). */
export interface BotVoice {
  /** Channel the bot is in according to its own gateway cache */
  readonly channel_id: string | null;
  readonly player: {
    readonly channel_id: string | null;
    /** Whether Lavalink holds a live voice connection for the player */
    readonly connected: boolean;
    readonly playing: boolean;
  } | null;
  readonly home_channel_id: string | null;
  /** A music session is running outside the home channel */
  readonly busy: boolean;
}

/** Calls the bot's internal API with the shared service token. */
async function request(path: string, init?: RequestInit): Promise<BotVoice> {
  const response = await fetch(`${config.botApiUrl}${path}`, {
    ...init,
    headers: {
      'Authorization': `Bearer ${config.serviceToken}`,
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(20_000),
  });

  const body = (await response.json().catch(() => ({}))) as BotVoice & { message?: string };
  if (!response.ok) throw new Error(`Bot ${init?.method ?? 'GET'} ${path} answered ${response.status} ${body.message ?? ''}`.trim());

  return body;
}

/** Reads the bot's view of its voice connection in a guild. */
export function fetchBotVoice(guildId: string): Promise<BotVoice> {
  return request(`/voice/${guildId}`);
}

/** Asks the bot to (re)join a channel and hold it as the guild's home channel. */
export function joinVoice(guildId: string, channelId: string): Promise<BotVoice> {
  return request(`/voice/${guildId}`, {
    method: 'PUT',
    body: JSON.stringify({ channel_id: channelId }),
  });
}
