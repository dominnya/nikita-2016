import { define } from '@storona/fastify';

import { client } from '~/client';
import { lavalink } from '~/features/music/lavalink';

/** Healthy once the gateway session is ready; Lavalink status is informational. */
export default define(async (_request, reply) => {
  const ready = client.isReady();

  return reply.code(ready ? 200 : 503).send({
    message: ready ? 'HEALTHY' : 'UNHEALTHY',
    lavalink: lavalink.useable,
  });
});
