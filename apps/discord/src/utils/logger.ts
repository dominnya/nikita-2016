import { createConsola } from 'consola';

import { config } from '~/config';

const LEVELS: Record<string, number> = { error: 0, warn: 1, info: 3, debug: 4 };

export const logger = createConsola({
  level: LEVELS[config.logLevel] ?? LEVELS.info,
  formatOptions: { date: true, compact: true },
});
