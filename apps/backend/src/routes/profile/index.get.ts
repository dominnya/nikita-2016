import { type } from 'arktype';

import { repo } from '~/database/repositories';
import { ProfileMessage } from '~/types/response';
import { define } from '~/utils/define';
import { serviceAuth } from '~/utils/guards/auth';
import { validate } from '~/utils/guards/validate';
import { send } from '~/utils/response';

const querystring = type({
  discord_id: 'string',
});

const reply200 = type({
  message: "'PROFILE_FETCHED'",
  id: 'number.integer',
  discord_id: 'string',
  created_at: 'string.date.iso',
});

const reply401 = type({
  message: "'MISSING_SERVICE_TOKEN' | 'INVALID_SERVICE_TOKEN'",
});

export default define()
  .meta({
    path: '/profile',
    method: 'get',
    summary: 'Get or create a profile',
    description: 'Returns the profile of a Discord user, creating it on first request.',
    tags: ['Profile'],
    security: [{ serviceAuth: [] }],
    parameters: [
      {
        name: 'discord_id',
        in: 'query',
        required: true,
        schema: {
          type: 'string',
        },
      },
    ],
    responses: {
      200: {
        description: 'Profile.',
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
    const profile = await repo.profile.findOrCreate(request.query.discord_id);

    send(reply).ok<Omit<typeof reply200.infer, 'message'>>(ProfileMessage.PROFILE_FETCHED, {
      ...profile,
      created_at: profile.created_at.toISOString(),
    });
  });
