import { db } from '~/database';

export interface GuildVoiceSnapshot {
  readonly guild_id: string;
  /** Discord ids of the members sitting in voice right now */
  readonly members: readonly string[];
}

export interface SyncResult {
  readonly closed: number;
  readonly active: number;
}

export interface VoiceRanking {
  readonly discord_id: string;
  readonly voice_seconds: number;
  readonly rank: number;
}

/**
 * Applies a snapshot of who sits in voice: closes sessions of members who left, opens sessions for newcomers
 * and confirms the rest. Guilds missing from the snapshot (e.g. unavailable during an outage) are left alone.
 */
async function sync(snapshots: readonly GuildVoiceSnapshot[]): Promise<SyncResult> {
  const pairs = snapshots.flatMap(snapshot => snapshot.members.map(member => ({ guild: snapshot.guild_id, member })));
  const guilds = db.array(
    snapshots.map(snapshot => snapshot.guild_id),
    'TEXT'
  );
  const pairGuilds = db.array(
    pairs.map(pair => pair.guild),
    'TEXT'
  );
  const pairMembers = db.array(
    pairs.map(pair => pair.member),
    'TEXT'
  );

  return db.begin(async tx => {
    // Not confirmed for 5 minutes means the bot was away: end the session where it was last seen, never credit the gap
    await tx`UPDATE voice_session SET ended_at = last_seen_at WHERE ended_at IS NULL AND last_seen_at < now() - interval '5 minutes'`;

    const closed = await tx`
      UPDATE voice_session vs SET ended_at = vs.last_seen_at
      FROM profile p
      WHERE vs.profile_id = p.id AND vs.ended_at IS NULL AND vs.guild_id = ANY(${guilds})
        AND NOT EXISTS (
          SELECT 1 FROM unnest(${pairGuilds}::TEXT[], ${pairMembers}::TEXT[]) AS s(guild_id, discord_id)
          WHERE s.guild_id = vs.guild_id AND s.discord_id = p.discord_id
        )
      RETURNING vs.id
    `;

    await tx`INSERT INTO profile (discord_id) SELECT DISTINCT unnest(${pairMembers}::TEXT[]) ON CONFLICT (discord_id) DO NOTHING`;

    const active = await tx`
      INSERT INTO voice_session (profile_id, guild_id)
      SELECT p.id, s.guild_id
      FROM unnest(${pairGuilds}::TEXT[], ${pairMembers}::TEXT[]) AS s(guild_id, discord_id)
      JOIN profile p ON p.discord_id = s.discord_id
      ON CONFLICT (profile_id, guild_id) WHERE ended_at IS NULL DO UPDATE SET last_seen_at = now()
      RETURNING id
    `;

    return { closed: closed.length, active: active.length };
  });
}

/** Members of a guild ranked by voice time, best first. */
async function leaderboard(guildId: string, limit: number): Promise<VoiceRanking[]> {
  return db<VoiceRanking[]>`
    SELECT p.discord_id, t.voice_seconds, RANK() OVER (ORDER BY t.voice_seconds DESC)::INTEGER AS rank
    FROM voice_total t
    JOIN profile p ON p.id = t.profile_id
    WHERE t.guild_id = ${guildId} AND t.voice_seconds > 0
    ORDER BY t.voice_seconds DESC, p.discord_id
    LIMIT ${limit}
  `;
}

/** A member's voice time and rank in a guild; null when they never sat in voice there. */
async function ranking(discordId: string, guildId: string): Promise<VoiceRanking | null> {
  const rows = await db<VoiceRanking[]>`
    SELECT * FROM (
      SELECT p.discord_id, t.voice_seconds, RANK() OVER (ORDER BY t.voice_seconds DESC)::INTEGER AS rank
      FROM voice_total t
      JOIN profile p ON p.id = t.profile_id
      WHERE t.guild_id = ${guildId} AND t.voice_seconds > 0
    ) ranked
    WHERE discord_id = ${discordId}
  `;

  return rows[0] ?? null;
}

export const voice = {
  sync,
  leaderboard,
  ranking,
};
