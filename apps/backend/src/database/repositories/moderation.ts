import { db } from '~/database';

import type { ModerationAction } from '~/types/moderation';

export interface ModerationCase {
  readonly id: number;
  readonly guild_id: string;
  readonly action: ModerationAction;
  readonly target_id: string;
  readonly moderator_id: string;
  readonly reason: string | null;
  readonly expires_at: Date | null;
  readonly created_at: Date;
}

export interface NewCase {
  readonly guild_id: string;
  readonly action: ModerationAction;
  readonly target_id: string;
  readonly moderator_id: string;
  readonly reason: string | null;
  readonly expires_at: string | null;
}

/** Records a moderation action and returns it with its case number. */
async function create(input: NewCase): Promise<ModerationCase> {
  const rows = await db<ModerationCase[]>`
    INSERT INTO moderation_case (guild_id, action, target_id, moderator_id, reason, expires_at)
    VALUES (
      ${input.guild_id}, ${input.action}::moderation_action, ${input.target_id},
      ${input.moderator_id}, ${input.reason}, ${input.expires_at}::TIMESTAMPTZ
    )
    RETURNING *
  `;

  return rows[0];
}

export const moderation = {
  create,
};
