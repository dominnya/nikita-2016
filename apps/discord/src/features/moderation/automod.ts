import { PermissionFlagsBits } from 'discord.js';

import { recordCase } from '~/api/moderation';
import { audit } from '~/features/audit/log';
import { createRateTracker } from '~/features/moderation/window';
import { truncate } from '~/utils/format';
import { logger } from '~/utils/logger';

import type { Message } from 'discord.js';

export type Violation = 'flood' | 'mentions' | 'invite';

export const AUTOMOD = {
  /** More messages than this inside the window is flooding */
  floodMessages: 6,
  floodWindowMs: 5_000,
  /** Mentioning this many users or roles in one message is mention spam */
  maxMentions: 5,
  timeoutMs: 10 * 60_000,
} as const;

const INVITE = /(discord\.gg|discord(?:app)?\.com\/invite)\/[\w-]+/i;

const RULES: Readonly<Record<Violation, { readonly label: string; readonly timeout: boolean }>> = {
  flood: { label: 'флуд', timeout: true },
  mentions: { label: 'массовые упоминания', timeout: true },
  invite: { label: 'приглашение на другой сервер', timeout: false },
};

const trackMessage = createRateTracker(AUTOMOD.floodWindowMs);

/** The rule a message breaks, most harmful first; null when it is clean. */
export function detectViolation(message: {
  readonly content: string;
  readonly mentions: number;
  readonly recent: number;
}): Violation | null {
  const rules: readonly (readonly [Violation, boolean])[] = [
    ['mentions', message.mentions >= AUTOMOD.maxMentions],
    ['flood', message.recent > AUTOMOD.floodMessages],
    ['invite', INVITE.test(message.content)],
  ];

  return rules.find(([, broken]) => broken)?.[0] ?? null;
}

/** Staff and bots are exempt from automod. */
function isExempt(message: Message<true>): boolean {
  return message.author.bot || Boolean(message.member?.permissions.has(PermissionFlagsBits.ManageMessages));
}

/** Checks a guild message against the automod rules; null when it may stay. */
export function inspect(message: Message<true>): Violation | null {
  if (isExempt(message)) return null;

  const recent = trackMessage(`${message.guildId}:${message.author.id}`, message.createdTimestamp).length;
  const mentions = message.mentions.users.size + message.mentions.roles.size + (message.mentions.everyone ? AUTOMOD.maxMentions : 0);

  return detectViolation({ content: message.content, mentions, recent });
}

/** Deletes the message, times the author out for flood and mention spam, and records it. */
export async function enforce(message: Message<true>, violation: Violation): Promise<void> {
  const rule = RULES[violation];
  const reason = `Автомодерация: ${rule.label}`;
  const timedOut = rule.timeout && Boolean(message.member?.moderatable);

  await message.delete().catch(error => logger.warn('Automod could not delete a message:', error.message));

  if (timedOut) {
    await message.member?.timeout(AUTOMOD.timeoutMs, reason).catch(error => logger.warn('Automod timeout failed:', error.message));
  }

  const record = timedOut
    ? await recordCase({
        guild_id: message.guildId,
        action: 'timeout',
        target_id: message.author.id,
        moderator_id: message.client.user.id,
        reason,
        expires_at: new Date(Date.now() + AUTOMOD.timeoutMs).toISOString(),
      })
    : null;

  await audit(message.guildId, {
    kind: 'automod',
    title: `🛡️ Автомодерация: ${rule.label}${record ? ` · случай #${record.id}` : ''}`,
    actor: message.author,
    description: `${message.author} в ${message.channel}${timedOut ? ', тайм-аут 10 минут' : ''}`,
    fields: message.content ? [{ name: 'Сообщение', value: truncate(message.content, 1024) }] : [],
  });
}
