import { type } from 'arktype';

import { spinWheel } from '~/utils/casino/games';
import { casinoRoute, roundBody } from '~/utils/casino/route';

export default casinoRoute({
  game: 'wheel',
  summary: 'Spin the wheel',
  description: 'Sixteen equal segments from 0x to 5x. The outcome carries the whole layout so the bot draws exactly this wheel.',
  body: type(roundBody),
  outcome: type({ segment: 'number.integer', segments: 'number[]' }),
  resolve: (_body, random) => spinWheel(random),
});
