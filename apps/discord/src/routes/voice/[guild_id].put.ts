import { define } from '@storona/fastify';
import { type } from 'arktype';

import { client } from '~/client';
import { describeVoice, isBusy, setHome } from '~/features/music/home';
import { lavalink } from '~/features/music/lavalink';
import { joinChannel } from '~/features/music/voice';

const body = type({ channel_id: 'string' });

/** Makes a channel the guild's home and (re)joins it. Called by the keeper when the bot is not home. */
export default define<{ Params: { guild_id: string }; Body: unknown }>(async (request, reply) => {
  const parsed = body(request.body);
  if (parsed instanceof type.errors) {
    return reply.code(400).send({ message: 'VALIDATION_ERROR', detail: parsed.summary });
  }

  const guild = client.guilds.cache.get(request.params.guild_id);
  const channel = guild?.channels.cache.get(parsed.channel_id);

  if (!guild || !channel?.isVoiceBased()) return reply.code(404).send({ message: 'CHANNEL_NOT_FOUND' });
  if (!channel.joinable) return reply.code(403).send({ message: 'CHANNEL_NOT_JOINABLE' });
  if (!lavalink.useable) return reply.code(503).send({ message: 'LAVALINK_UNAVAILABLE' });

  setHome(guild.id, channel.id);

  const player = lavalink.getPlayer(guild.id);
  // A music session started elsewhere since the keeper looked: it goes home on its own once idle
  if (isBusy(player)) return reply.code(409).send({ message: 'BUSY' });

  // If the gateway already seats the bot there, the keeper only asks because the voice connection is stale: rebuild it
  await joinChannel({ guildId: guild.id, voiceChannelId: channel.id, reconnect: true });

  return reply.send(await describeVoice(guild.id));
});
