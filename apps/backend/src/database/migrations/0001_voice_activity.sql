-- One row per stretch a member spent in voice in a guild. The bot reports who sits in voice every minute:
-- an open session (ended_at NULL) is confirmed via last_seen_at and closed at it once the member is gone.
CREATE TABLE voice_session (
  id              SERIAL PRIMARY KEY,
  profile_id      INTEGER NOT NULL,
  guild_id        TEXT NOT NULL,
  started_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at        TIMESTAMPTZ,
  FOREIGN KEY (profile_id) REFERENCES profile(id) ON DELETE CASCADE
);

-- At most one open session per member and guild; also the conflict target of the sync upsert
CREATE UNIQUE INDEX idx_voice_session_open ON voice_session(profile_id, guild_id) WHERE ended_at IS NULL;
CREATE INDEX idx_voice_session_guild ON voice_session(guild_id, profile_id);

-- Total voice time per member and guild. Open sessions count only up to their last confirmation,
-- so time the bot could not observe is never credited.
CREATE VIEW voice_total AS
SELECT
  profile_id,
  guild_id,
  FLOOR(SUM(EXTRACT(EPOCH FROM (COALESCE(ended_at, last_seen_at) - started_at))))::INTEGER AS voice_seconds
FROM voice_session
GROUP BY profile_id, guild_id;
