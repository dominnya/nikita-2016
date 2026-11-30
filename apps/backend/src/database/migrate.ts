import { readFileSync } from 'fs';
import { resolve } from 'path';

import { Glob } from 'bun';

import { db } from '~/database';

const MIGRATIONS_DIR = resolve('src/database/migrations');

/** Creates the bookkeeping table that records applied migrations. */
async function ensureMigrationsTable(): Promise<void> {
  await db`
    CREATE TABLE IF NOT EXISTS _migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
}

/** Returns the names of migrations that were already applied. */
async function getAppliedMigrations(): Promise<Set<string>> {
  const rows = (await db`SELECT name FROM _migrations ORDER BY name`) as {
    name: string;
  }[];
  return new Set(rows.map(row => row.name));
}

/** Lists migration files in apply order. */
function discoverMigrations(): string[] {
  const glob = new Glob('*.sql');
  const files = Array.from(glob.scanSync({ cwd: MIGRATIONS_DIR }));
  return files.sort();
}

/** Applies every pending migration, each in its own transaction. */
export async function migrate(): Promise<void> {
  await ensureMigrationsTable();

  const applied = await getAppliedMigrations();
  const allMigrations = discoverMigrations();
  const pending = allMigrations.filter(name => !applied.has(name));

  if (pending.length === 0) {
    console.log('✓ No pending migrations.');
    return;
  }

  console.log(`Found ${pending.length} pending migration(s):`);

  await pending.reduce(async (previous, name) => {
    await previous;
    const filePath = resolve(MIGRATIONS_DIR, name);
    const sqlContent = readFileSync(filePath, 'utf-8');

    console.log(`↑ Applying ${name}...`);

    await db.begin(async tx => {
      await tx.unsafe(sqlContent);
      await tx`INSERT INTO _migrations (name) VALUES (${name})`;
    });

    console.log(`✓ Applied ${name}`);
  }, Promise.resolve());

  console.log('All migrations applied successfully.');
}

// `bun run sql:up` - applies migrations without starting the server
if (import.meta.main) {
  migrate()
    .then(() => db.close())
    .catch(async (error: unknown) => {
      console.error('Migration failed:', error);
      await db.close();
      process.exit(1);
    });
}
