export interface AppConfig {
  readonly botToken: string;
  readonly voiceChannelId: string;
  readonly botApiUrl: string;
  readonly serviceToken: string;
  readonly discordApiUrl: string;

  readonly intervalMs: number;
  readonly maxBackoffMs: number;
}

/** Reads environment variables into a typed config object. */
function createConfig(): AppConfig {
  return {
    botToken: process.env.BOT_TOKEN ?? '',
    voiceChannelId: process.env.VOICE_CHANNEL_ID ?? '',
    botApiUrl: process.env.BOT_API_URL ?? 'http://localhost:1304/api/v1',
    serviceToken: process.env.SERVICE_TOKEN ?? '',
    discordApiUrl: 'https://discord.com/api/v10',
    intervalMs: Number(process.env.KEEPER_INTERVAL_MS ?? 15_000),
    maxBackoffMs: Number(process.env.KEEPER_MAX_BACKOFF_MS ?? 300_000),
  };
}

export const config: AppConfig = createConfig();
