import { LavalinkManager } from 'lavalink-client';

import { client } from '~/client';
import { config } from '~/config';
import { autoplay } from '~/features/music/autoplay';

import type { User } from 'discord.js';

export const lavalink = new LavalinkManager({
  nodes: [
    {
      id: 'main',
      host: config.lavalink.host,
      port: config.lavalink.port,
      authorization: config.lavalink.password,
      secure: config.lavalink.secure,
      // Lavalink restarts on every deploy: keep retrying instead of giving up on the node
      retryAmount: 1_000_000,
      retryDelay: 5_000,
    },
  ],
  sendToShard: (guildId, payload) => client.guilds.cache.get(guildId)?.shard?.send(payload),
  autoSkip: true,
  playerOptions: {
    defaultSearchPlatform: 'ytmsearch',
    // Disconnects are handled in ~/features/music/events: home channels reconnect, others are destroyed
    onDisconnect: { autoReconnect: false, destroyPlayer: false },
    onEmptyQueue: { autoPlayFunction: autoplay },
    useUnresolvedData: true,
    // Queued tracks keep only what embeds need from the requesting user
    requesterTransformer: requester => {
      const user = requester as User;
      return { id: user.id, username: user.username };
    },
  },
  queueOptions: {
    maxPreviousTracks: 25,
  },
});
