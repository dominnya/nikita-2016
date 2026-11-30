import { type } from 'arktype';

import { repo } from '~/database/repositories';
import { moderationAction, moderationCase, serializeCase } from '~/types/moderation';
import { ModerationMessage } from '~/types/response';
import { define } from '~/utils/define';
import { serviceAuth } from '~/utils/guards/auth';
import { validate } from '~/utils/guards/validate';
import { send } from '~/utils/response';

const body = type({
  guild_id: 'string',
  action: moderationAction,
  target_id: 'string',
  moderator_id: 'string',
  reason: 'string | null',
  expires_at: 'string.date.iso | null',
});

const reply200 = type({
  message: "'CASE_CREATED'",
  case: moderationCase,
});

const reply401 = type({
  message: "'MISSING_SERVICE_TOKEN' | 'INVALID_SERVICE_TOKEN'",
});

export default define()
  .meta({
    path: '/moderation/cases',
    method: 'post',
    summary: 'Record a moderation case',
    description: 'Stores an automod action and returns it with its case number.',
    tags: ['Moderation'],
    security: [{ serviceAuth: [] }],
    requestBody: { schema: body },
    responses: {
      200: { description: 'Recorded case.', schema: reply200 },
      401: { description: 'Missing or invalid service token.', schema: reply401 },
    },
  })
  .guard([serviceAuth, validate({ body })])
  .handle<{
    Body: typeof body.infer;
    Reply: typeof reply200.infer | typeof reply401.infer;
  }>(async (request, reply) => {
    const record = await repo.moderation.create(request.body);

    send(reply).ok<Omit<typeof reply200.infer, 'message'>>(ModerationMessage.CASE_CREATED, { case: serializeCase(record) });
  });
