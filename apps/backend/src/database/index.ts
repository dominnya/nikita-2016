import { SQL } from 'bun';

import { config } from '~/config';

// Fail fast when Postgres is down instead of hanging requests for the 30s default
export const db = new SQL(config.databaseUrl, { connectionTimeout: 5 });

/** Resolves true when Postgres answers a trivial query. */
export async function ping(): Promise<boolean> {
  try {
    await db`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
