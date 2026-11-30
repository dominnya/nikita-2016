import { type } from 'arktype';

import { repo } from '~/database/repositories';
import { VoiceMessage } from '~/types/response';
import { define } from '~/utils/define';
import { serviceAuth } from '~/utils/guards/auth';
import { validate } from '~/utils/guards/validate';
import { send } from '~/utils/response';

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 25;

const querystring = type({
  'guild_id': 'string',
  'limit?': 'string.integer.parse',
});

const entry = type({
  rank: 'number.integer',
  discord_id: 'string',
  voice_seconds: 'number.integer',
});

const reply200 = type({
  message: "'LEADERBOARD_FETCHED'",
  entries: entry.array(),
});

const reply401 = type({
  message: "'MISSING_SERVICE_TOKEN' | 'INVALID_SERVICE_TOKEN'",
});

export default define()
  .meta({
    path: '/leaderboard',
    method: 'get',
    summary: 'Voice time leaderboard',
    description: 'Members of a guild ranked by total voice time.',
    tags: ['Voice'],
    security: [{ serviceAuth: [] }],
    parameters: [
      { name: 'guild_id', in: 'query', required: true, schema: { type: 'string' } },
      { name: 'limit', in: 'query', required: false, schema: { type: 'integer', minimum: 1, maximum: MAX_LIMIT } },
    ],
    responses: {
      200: {
        description: 'Leaderboard, best first.',
        schema: reply200,
      },
      401: {
        description: 'Missing or invalid service token.',
        schema: reply401,
      },
    },
  })
  .guard([serviceAuth, validate({ querystring })])
  .handle<{
    Querystring: typeof querystring.infer;
    Reply: typeof reply200.infer | typeof reply401.infer;
  }>(async (request, reply) => {
    const limit = Math.min(Math.max(request.query.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const rankings = await repo.voice.leaderboard(request.query.guild_id, limit);

    send(reply).ok<Omit<typeof reply200.infer, 'message'>>(VoiceMessage.LEADERBOARD_FETCHED, { entries: rankings });
  });
