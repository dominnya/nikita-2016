import { type } from 'arktype';

import { repo } from '~/database/repositories';
import { VoiceMessage } from '~/types/response';
import { define } from '~/utils/define';
import { serviceAuth } from '~/utils/guards/auth';
import { validate } from '~/utils/guards/validate';
import { send } from '~/utils/response';

const guildSnapshot = type({
  guild_id: 'string',
  members: 'string[]',
});

const body = type({
  guilds: guildSnapshot.array(),
});

const reply200 = type({
  message: "'VOICE_ACTIVITY_SYNCED'",
  closed: 'number.integer',
  active: 'number.integer',
});

const reply401 = type({
  message: "'MISSING_SERVICE_TOKEN' | 'INVALID_SERVICE_TOKEN'",
});

export default define()
  .meta({
    path: '/voice/activity',
    method: 'put',
    summary: 'Sync voice activity',
    description:
      'Takes who sits in voice right now, per guild. Opens sessions for newcomers, confirms present members and closes sessions of members who left. Guilds absent from the body are left untouched.',
    tags: ['Voice'],
    security: [{ serviceAuth: [] }],
    requestBody: {
      description: 'Members in voice per guild, without bots and AFK channels.',
      schema: body,
    },
    responses: {
      200: {
        description: 'Sessions closed and currently active.',
        schema: reply200,
      },
      401: {
        description: 'Missing or invalid service token.',
        schema: reply401,
      },
    },
  })
  .guard([serviceAuth, validate({ body })])
  .handle<{
    Body: typeof body.infer;
    Reply: typeof reply200.infer | typeof reply401.infer;
  }>(async (request, reply) => {
    const result = await repo.voice.sync(request.body.guilds);

    send(reply).ok<Omit<typeof reply200.infer, 'message'>>(VoiceMessage.VOICE_ACTIVITY_SYNCED, { ...result });
  });
