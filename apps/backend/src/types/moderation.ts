import { type } from 'arktype';

import type { ModerationCase } from '~/database/repositories/moderation';

export const moderationAction = type("'warn' | 'timeout' | 'untimeout' | 'kick' | 'ban' | 'unban'");

export type ModerationAction = typeof moderationAction.infer;

export const moderationCase = type({
  id: 'number.integer',
  guild_id: 'string',
  action: moderationAction,
  target_id: 'string',
  moderator_id: 'string',
  reason: 'string | null',
  expires_at: 'string.date.iso | null',
  created_at: 'string.date.iso',
});

/** Case row as JSON: timestamps as ISO strings. */
export function serializeCase(record: ModerationCase): typeof moderationCase.infer {
  return {
    ...record,
    expires_at: record.expires_at?.toISOString() ?? null,
    created_at: record.created_at.toISOString(),
  };
}
