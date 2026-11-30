import { createApp } from '~/app';
import { config, toListenOptions } from '~/config';
import { migrate } from '~/database/migrate';

/** Applies pending migrations, then starts the HTTP server. */
async function main(): Promise<void> {
  await migrate();
  const app = await createApp();
  await app.listen(toListenOptions(config));
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
