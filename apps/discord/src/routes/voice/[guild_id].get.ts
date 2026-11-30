import { define } from '@storona/fastify';

import { client } from '~/client';
import { describeVoice } from '~/features/music/home';

/** Reports where the bot sits in a guild according to its gateway cache and to Lavalink. */
export default define<{ Params: { guild_id: string } }>(async (request, reply) => {
  if (!client.guilds.cache.has(request.params.guild_id)) {
    return reply.code(404).send({ message: 'GUILD_NOT_FOUND' });
  }

  return reply.send(await describeVoice(request.params.guild_id));
});
