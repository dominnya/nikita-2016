import { adapter } from '@storona/discord.js';
import { createRouter } from 'storona';

import { client } from '~/client';
import { config } from '~/config';
import { registerMusicEvents } from '~/features/music/events';
import { lavalink } from '~/features/music/lavalink';
import { startServer } from '~/server';
import { logger } from '~/utils/logger';

import type { VoicePacket } from 'lavalink-client';

/** Mounts Discord events and music listeners, starts the internal API, then logs the bot in. */
async function main(): Promise<void> {
  await createRouter(client, {
    directory: config.eventDirectory,
    adapter: adapter({ registerCommands: true }),
    quiet: false,
  });

  // Lavalink drives voice through the bot's gateway: feed it every raw voice packet
  client.on('raw', (packet: VoicePacket) => void lavalink.sendRawData(packet));
  client.on('error', error => logger.error('Discord client error:', error));
  registerMusicEvents();

  await startServer();
  await client.login(config.botToken);
}

// A failing handler must cost one interaction, never the whole bot
process.on('unhandledRejection', error => logger.error('Unhandled rejection:', error));

main().catch((error: unknown) => {
  logger.error('Failed to start the bot:', error);
  process.exit(1);
});
