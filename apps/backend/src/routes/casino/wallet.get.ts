import { type } from 'arktype';

import { repo } from '~/database/repositories';
import { CasinoMessage } from '~/types/response';
import { CREDITS_PER_VOICE_MINUTE, STARTING_BALANCE } from '~/utils/casino/economy';
import { define } from '~/utils/define';
import { serviceAuth } from '~/utils/guards/auth';
import { validate } from '~/utils/guards/validate';
import { send } from '~/utils/response';

const querystring = type({
  discord_id: 'string',
  guild_id: 'string',
});

const reply200 = type({
  message: "'WALLET_FETCHED'",
  balance: 'number.integer',
  earned: 'number.integer',
});

const reply401 = type({
  message: "'MISSING_SERVICE_TOKEN' | 'INVALID_SERVICE_TOKEN'",
});

export default define()
  .meta({
    path: '/casino/wallet',
    method: 'get',
    summary: 'Wallet balance',
    description: `A member's play-money balance in a guild (${STARTING_BALANCE} to start). Every minute in voice earns ${CREDITS_PER_VOICE_MINUTE} credits, paid out on any read or round; \`earned\` is what this read just paid out.`,
    tags: ['Casino'],
    security: [{ serviceAuth: [] }],
    parameters: [
      { name: 'discord_id', in: 'query', required: true, schema: { type: 'string' } },
      { name: 'guild_id', in: 'query', required: true, schema: { type: 'string' } },
    ],
    responses: {
      200: { description: 'Balance.', schema: reply200 },
      401: { description: 'Missing or invalid service token.', schema: reply401 },
    },
  })
  .guard([serviceAuth, validate({ querystring })])
  .handle<{
    Querystring: typeof querystring.infer;
    Reply: typeof reply200.infer | typeof reply401.infer;
  }>(async (request, reply) => {
    const wallet = await repo.casino.wallet(request.query.discord_id, request.query.guild_id);

    send(reply).ok<Omit<typeof reply200.infer, 'message'>>(CasinoMessage.WALLET_FETCHED, { ...wallet });
  });
