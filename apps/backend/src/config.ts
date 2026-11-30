import type { FastifyListenOptions } from 'fastify';

export interface AppConfig {
  readonly port: number;
  readonly host: string;
  readonly prefix: `/${string}`;
  readonly routeDirectory: string;
  readonly databaseUrl: string;

  readonly ownUrl: string;

  readonly serviceToken: string;
}

/** Builds the Postgres connection URL from the POSTGRES_* variables. */
function createDatabaseUrl(): string {
  const user = encodeURIComponent(process.env.POSTGRES_USER ?? 'nikita_2016');
  const password = encodeURIComponent(process.env.POSTGRES_PASSWORD ?? 'nikita_2016');
  const host = process.env.POSTGRES_HOST ?? 'localhost';
  const port = process.env.POSTGRES_PORT ?? '5432';
  const database = process.env.POSTGRES_DB ?? 'nikita_2016';

  return `postgres://${user}:${password}@${host}:${port}/${database}`;
}

/** Reads environment variables into a typed config object. */
function createConfig(): AppConfig {
  const port = Number(process.env.PORT ?? 1303);
  const prefix = (process.env.API_PREFIX ?? '/api/v1') as `/${string}`;

  return {
    port,
    host: process.env.HOST ?? '0.0.0.0',
    prefix,
    routeDirectory: 'src/routes',
    databaseUrl: createDatabaseUrl(),
    ownUrl: process.env.OWN_URL ?? `http://localhost:${port}${prefix}`,
    serviceToken: process.env.SERVICE_TOKEN ?? '',
  };
}

export const config: AppConfig = createConfig();

/** Converts an AppConfig into Fastify listen options. */
export function toListenOptions(cfg: AppConfig): FastifyListenOptions {
  return { port: cfg.port, host: cfg.host };
}
