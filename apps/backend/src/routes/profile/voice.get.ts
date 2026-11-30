import { type } from 'arktype';

import { repo } from '~/database/repositories';
import { VoiceMessage } from '~/types/response';
import { define } from '~/utils/define';
import { serviceAuth } from '~/utils/guards/auth';
import { validate } from '~/utils/guards/validate';
import { send } from '~/utils/response';

const querystring = type({
  discord_id: 'string',
  guild_id: 'string',
});

const reply200 = type({
  message: "'VOICE_STATS_FETCHED'",
  discord_id: 'string',
  voice_seconds: 'number.integer',
  rank: 'number.integer | null',
});

const reply401 = type({
  message: "'MISSING_SERVICE_TOKEN' | 'INVALID_SERVICE_TOKEN'",
});

export default define()
  .meta({
    path: '/profile/voice',
    method: 'get',
    summary: 'Voice time',
    description: "A member's total voice time in a guild and their leaderboard rank (null before any voice time).",
    tags: ['Voice'],
    security: [{ serviceAuth: [] }],
    parameters: [
      { name: 'discord_id', in: 'query', required: true, schema: { type: 'string' } },
      { name: 'guild_id', in: 'query', required: true, schema: { type: 'string' } },
    ],
    responses: {
      200: {
        description: 'Voice stats.',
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
    const ranking = await repo.voice.ranking(request.query.discord_id, request.query.guild_id);

    send(reply).ok<Omit<typeof reply200.infer, 'message'>>(VoiceMessage.VOICE_STATS_FETCHED, {
      discord_id: request.query.discord_id,
      voice_seconds: ranking?.voice_seconds ?? 0,
      rank: ranking?.rank ?? null,
    });
  });
