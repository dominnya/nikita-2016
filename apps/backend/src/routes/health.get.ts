import { type } from 'arktype';

import { ping } from '~/database';
import { GeneralMessage } from '~/types/response';
import { define } from '~/utils/define';
import { send } from '~/utils/response';

const reply200 = type({
  message: "'HEALTHY'",
  timestamp: 'number',
});

const reply503 = type({
  message: "'UNHEALTHY'",
});

export default define()
  .meta({
    path: '/health',
    method: 'get',
    summary: 'Health check',
    description: 'Returns healthy when the database is reachable.',
    tags: ['General'],
    responses: {
      200: {
        description: 'Healthy response.',
        schema: reply200,
      },
      503: {
        description: 'Database is unreachable.',
        schema: reply503,
      },
    },
  })
  .handle<{
    Reply: typeof reply200.infer | typeof reply503.infer;
  }>(async (_request, reply) => {
    if (!(await ping())) return send(reply).status(503, GeneralMessage.UNHEALTHY);

    return send(reply).ok(GeneralMessage.HEALTHY, {
      timestamp: Date.now(),
    });
  });
