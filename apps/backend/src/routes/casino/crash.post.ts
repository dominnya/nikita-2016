import { type } from 'arktype';

import { playCrash } from '~/utils/casino/games';
import { casinoRoute, roundBody } from '~/utils/casino/route';

export default casinoRoute({
  game: 'crash',
  summary: 'Play crash',
  description:
    'The multiplier climbs until it crashes. Cashing out at `target` pays target x stake when the crash point is at or above it.',
  body: type({ ...roundBody, target: '1.01 <= number <= 100' }),
  outcome: type({ target: 'number', crash_point: 'number' }),
  resolve: (body, random) => playCrash(Math.round(body.target * 100) / 100, random),
});
