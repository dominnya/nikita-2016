export interface LavalinkConfig {
  readonly host: string;
  readonly port: number;
  readonly password: string;
  readonly secure: boolean;
}

export interface AppConfig {
  readonly botToken: string;
  readonly serviceUrl: string;
  readonly serviceToken: string;
  readonly logLevel: string;

  /** storona directory with Discord commands and events */
  readonly eventDirectory: string;
  /** storona directory with the internal HTTP API routes */
  readonly routeDirectory: string;

  readonly apiPort: number;
  readonly apiHost: string;
  readonly apiPrefix: `/${string}`;

  readonly lavalink: LavalinkConfig;
  readonly defaultVolume: number;
  readonly idleTimeoutMs: number;

  /** How often the bot reports who sits in voice; keep well under the backend's 5 min stale window */
  readonly voiceActivityIntervalMs: number;

  /** Channel that receives every audit entry of its guild; empty disables the audit log */
  readonly auditLogChannelId: string;

  /** Category that holds the players' private casino rooms; empty makes casino commands answer in place */
  readonly casinoCategoryId: string;
}

/** Reads environment variables into a typed config object. */
function createConfig(): AppConfig {
  return {
    botToken: process.env.BOT_TOKEN ?? '',
    serviceUrl: process.env.SERVICE_URL ?? 'http://localhost:1303/api/v1',
    serviceToken: process.env.SERVICE_TOKEN ?? '',
    logLevel: process.env.LOG_LEVEL ?? 'info',

    eventDirectory: 'src/events',
    routeDirectory: 'src/routes',

    apiPort: Number(process.env.BOT_API_PORT ?? 1304),
    apiHost: process.env.HOST ?? '0.0.0.0',
    apiPrefix: (process.env.API_PREFIX ?? '/api/v1') as `/${string}`,

    lavalink: {
      host: process.env.LAVALINK_HOST ?? 'localhost',
      port: Number(process.env.LAVALINK_PORT ?? 2333),
      password: process.env.LAVALINK_PASSWORD ?? '',
      secure: process.env.LAVALINK_SECURE === 'true',
    },
    defaultVolume: Number(process.env.MUSIC_DEFAULT_VOLUME ?? 80),
    idleTimeoutMs: Number(process.env.MUSIC_IDLE_TIMEOUT_MS ?? 180_000),

    voiceActivityIntervalMs: Number(process.env.VOICE_ACTIVITY_INTERVAL_MS ?? 60_000),

    auditLogChannelId: process.env.AUDIT_LOG_CHANNEL_ID ?? '',

    casinoCategoryId: process.env.CASINO_CATEGORY_ID ?? '',
  };
}

export const config: AppConfig = createConfig();
