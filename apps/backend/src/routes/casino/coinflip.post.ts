import { type } from 'arktype';

import { flipCoin } from '~/utils/casino/games';
import { casinoRoute, roundBody } from '~/utils/casino/route';

const side = "'vandal' | 'phantom'";

export default casinoRoute({
  game: 'coinflip',
  summary: 'Flip the coin',
  description: 'Vandal or Phantom: guessing the side pays 1.96x.',
  body: type({ ...roundBody, choice: side }),
  outcome: type({ choice: side, result: side }),
  resolve: (body, random) => flipCoin(body.choice, random),
});
