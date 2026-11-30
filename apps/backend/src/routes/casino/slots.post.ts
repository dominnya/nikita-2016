import { type } from 'arktype';

import { spinSlots } from '~/utils/casino/games';
import { casinoRoute, roundBody } from '~/utils/casino/route';

export default casinoRoute({
  game: 'slots',
  summary: 'Spin the slots',
  description: 'Three reels of Valorant roles and ranks. Two of a kind pay 1.5-10x, three of a kind 10-250x (three Radiants).',
  body: type(roundBody),
  outcome: type({ reels: 'string[]', combo: "'triple' | 'pair' | 'none'", symbol: 'string | null' }),
  resolve: (_body, random) => spinSlots(random),
});
