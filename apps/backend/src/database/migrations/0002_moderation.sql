CREATE TYPE moderation_action AS ENUM ('warn', 'timeout', 'untimeout', 'kick', 'ban', 'unban');

-- One row per moderation action taken through the bot (commands and automod). The id is the case number moderators see.
CREATE TABLE moderation_case (
  id              SERIAL PRIMARY KEY,
  guild_id        TEXT NOT NULL,
  action          moderation_action NOT NULL,
  target_id       TEXT NOT NULL,
  moderator_id    TEXT NOT NULL,
  reason          TEXT,
  expires_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_moderation_case_target ON moderation_case(guild_id, target_id, created_at DESC);
