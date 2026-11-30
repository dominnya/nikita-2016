import { define } from '@storona/discord.js';

import { startRoomSweeper } from '~/features/casino/rooms';
import { lavalink } from '~/features/music/lavalink';
import { startVoiceActivity } from '~/features/profile/activity';
import { logger } from '~/utils/logger';

export default define<'client_ready'>(async client => {
  logger.success(`Logged in as ${client.user.tag}`);

  // Guild and voice state caches are complete only now: safe to report who sits in voice and to sweep casino rooms
  startVoiceActivity();
  startRoomSweeper();

  // Lavalink needs the bot's user id to open its session
  await lavalink.init({ id: client.user.id, username: client.user.username });
});
