CREATE TYPE casino_game AS ENUM ('slots', 'coinflip', 'wheel', 'crash');

-- One wallet per member and guild. New wallets start at 10 000; the backend tops up 1 500 whenever the balance drops below 1 500.
CREATE TABLE wallet (
  profile_id      INTEGER NOT NULL,
  guild_id        TEXT NOT NULL,
  balance         INTEGER NOT NULL DEFAULT 10000 CHECK (balance >= 0),
  bonuses         INTEGER NOT NULL DEFAULT 0,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, guild_id),
  FOREIGN KEY (profile_id) REFERENCES profile(id) ON DELETE CASCADE
);

-- Every round played: what was staked, what came back and how the game ended
CREATE TABLE casino_round (
  id              SERIAL PRIMARY KEY,
  profile_id      INTEGER NOT NULL,
  guild_id        TEXT NOT NULL,
  game            casino_game NOT NULL,
  stake           INTEGER NOT NULL,
  payout          INTEGER NOT NULL,
  multiplier      DOUBLE PRECISION NOT NULL,
  outcome         JSONB NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (profile_id) REFERENCES profile(id) ON DELETE CASCADE
);

CREATE INDEX idx_casino_round_player ON casino_round(guild_id, profile_id, created_at DESC);
