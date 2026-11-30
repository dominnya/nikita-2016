import { adapter } from '@storona/fastify';
import Fastify from 'fastify';
import { createRouter } from 'storona';

import { client } from '~/client';
import { config } from '~/config';
import { logger } from '~/utils/logger';

import type { FastifyReply, FastifyRequest } from 'fastify';

/**
 * Rejects calls without the shared service token, and calls made before the gateway is ready
 * (guilds are not cached yet). /health stays open for container healthchecks.
 */
async function authorize(request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply | undefined> {
  if (request.url === `${config.apiPrefix}/health`) return undefined;

  const authorized = Boolean(config.serviceToken) && request.headers.authorization === `Bearer ${config.serviceToken}`;
  if (!authorized) return reply.code(401).send({ message: 'INVALID_SERVICE_TOKEN' });
  if (!client.isReady()) return reply.code(503).send({ message: 'NOT_READY' });

  return undefined;
}

/** Starts the bot's internal HTTP API: how the keeper inspects and steers the voice connection. */
export async function startServer(): Promise<void> {
  const app = Fastify({ logger: false });
  app.addHook('onRequest', authorize);

  await createRouter(app, {
    directory: config.routeDirectory,
    adapter: adapter({ prefix: config.apiPrefix }),
    quiet: true,
  });

  await app.listen({ port: config.apiPort, host: config.apiHost });
  logger.success(`Bot API listening on :${config.apiPort}${config.apiPrefix}`);
}
