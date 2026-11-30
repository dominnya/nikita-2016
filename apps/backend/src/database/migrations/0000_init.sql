CREATE TABLE profile (
  id              SERIAL PRIMARY KEY,
  discord_id      TEXT UNIQUE NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
