import { db } from '~/database';

export interface Profile {
  readonly id: number;
  readonly discord_id: string;
  readonly created_at: Date;
}

/** Returns the profile of a Discord user, creating it on first sight. */
async function findOrCreate(discordId: string): Promise<Profile> {
  // The no-op update makes RETURNING yield the existing row on conflict
  const rows = await db<Profile[]>`
    INSERT INTO profile (discord_id) VALUES (${discordId})
    ON CONFLICT (discord_id) DO UPDATE SET discord_id = EXCLUDED.discord_id
    RETURNING *
  `;

  return rows[0];
}

export const profile = {
  findOrCreate,
};
