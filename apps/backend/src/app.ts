import ScalarApiReference from '@scalar/fastify-api-reference';
import { adapter } from '@storona/fastify';
import Fastify from 'fastify';
import { createRouter } from 'storona';

import { config } from '~/config';
import { buildSpec, defineYaml, exportSpec, SPEC_PATH_YAML } from '~/utils/openapi';

import type { FastifyInstance } from 'fastify';

/** Builds the Fastify app with routes and docs, and exports the OpenAPI spec. Does not listen. */
export async function createApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      transport: {
        target: 'pino-pretty',
        options: {
          translateTime: 'HH:MM:ss Z',
          ignore: 'pid,hostname',
        },
      },
    },
  });

  // Routes must be imported before building the spec - they register metadata on import
  await createRouter(app, {
    directory: config.routeDirectory,
    adapter: adapter({ prefix: config.prefix }),
    quiet: false,
  });

  const yaml = defineYaml('./src/docs/**/*.yaml');
  const spec = buildSpec(yaml);
  await exportSpec(spec);

  await app.register(ScalarApiReference, {
    routePrefix: '/docs',
    configuration: { url: `${config.prefix}/openapi/json` },
  });

  return app;
}

// `bun run openapi` - exports the spec for the Discord app's types without a database
if (import.meta.main) {
  createApp()
    .then(app => app.close())
    .then(() => console.log(`✓ Exported ${SPEC_PATH_YAML}`))
    .catch((error: unknown) => {
      console.error(error);
      process.exit(1);
    });
}
