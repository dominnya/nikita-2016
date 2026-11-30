import { type } from 'arktype';

import { repo } from '~/database/repositories';
import { CasinoMessage } from '~/types/response';
import { secureRandom } from '~/utils/casino/random';
import { define } from '~/utils/define';
import { serviceAuth } from '~/utils/guards/auth';
import { validate } from '~/utils/guards/validate';
import { send } from '~/utils/response';

import type { Type } from 'arktype';
import type { CasinoGame } from '~/database/repositories/casino';
import type { GameResult, Random } from '~/utils/casino/random';

export const MIN_STAKE = 10;
export const MAX_STAKE = 100_000;

/** Fields of every round request; games spread it into their own body schema. */
export const roundBody = {
  discord_id: 'string',
  guild_id: 'string',
  stake: `${MIN_STAKE} <= number.integer <= ${MAX_STAKE}`,
} as const;

interface RoundBody {
  readonly discord_id: string;
  readonly guild_id: string;
  readonly stake: number;
}

interface CasinoRoute<Body extends RoundBody, Outcome> {
  readonly game: CasinoGame;
  readonly summary: string;
  readonly description: string;
  readonly body: Type<Body>;
  /** Outcome schema, for the OpenAPI spec the bot's types are generated from */
  readonly outcome: Type<Outcome>;
  readonly resolve: (body: Body, random: Random) => GameResult<Outcome>;
}

const insufficient = type({ message: "'INSUFFICIENT_FUNDS'", balance: 'number.integer', earned: 'number.integer' });
const unauthorized = type({ message: "'MISSING_SERVICE_TOKEN' | 'INVALID_SERVICE_TOKEN'" });

/** Response of a played round, with the game's own outcome. */
function playedSchema(outcome: Type): Type {
  return type({
    message: "'ROUND_PLAYED'",
    round: {
      id: 'number.integer',
      stake: 'number.integer',
      payout: 'number.integer',
      multiplier: 'number',
      balance: 'number.integer',
      earned: 'number.integer',
      outcome,
    },
  }) as Type;
}

/** POST /casino/{game}: validates the stake, plays the round atomically and returns its outcome for the bot to animate. */
export function casinoRoute<Body extends RoundBody, Outcome>(
  route: CasinoRoute<Body, Outcome>
): ReturnType<ReturnType<typeof define>['handle']> {
  return define()
    .meta({
      path: `/casino/${route.game}`,
      method: 'post',
      summary: route.summary,
      description: route.description,
      tags: ['Casino'],
      security: [{ serviceAuth: [] }],
      requestBody: { schema: route.body },
      responses: {
        200: { description: 'Round played; the balance already includes the payout.', schema: playedSchema(route.outcome as Type) },
        401: { description: 'Missing or invalid service token.', schema: unauthorized },
        402: { description: 'The stake is above the balance.', schema: insufficient },
      },
    })
    .guard([serviceAuth, validate({ body: route.body as Type })])
    .handle(async (request, reply) => {
      // `validate` already replaced the body with its parsed, typed form
      const body = request.body as Body;
      const round = await repo.casino.play({
        discordId: body.discord_id,
        guildId: body.guild_id,
        game: route.game,
        stake: body.stake,
        resolve: () => route.resolve(body, secureRandom),
      });

      if (round.status === 'insufficient') {
        return send(reply).status(402, CasinoMessage.INSUFFICIENT_FUNDS, { balance: round.balance, earned: round.earned });
      }

      send(reply).ok(CasinoMessage.ROUND_PLAYED, {
        round: {
          id: round.id,
          stake: body.stake,
          payout: round.payout,
          multiplier: round.multiplier,
          balance: round.balance,
          earned: round.earned,
          outcome: round.outcome,
        },
      });
    });
}
