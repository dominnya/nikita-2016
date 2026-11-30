import { EmbedBuilder } from 'discord.js';

import { client } from '~/client';
import { config } from '~/config';
import { logger } from '~/utils/logger';

import type { APIEmbedField, User } from 'discord.js';

export type AuditKind = 'moderation' | 'automod' | 'server' | 'member' | 'message' | 'voice' | 'command';

export interface AuditEntry {
  readonly kind: AuditKind;
  readonly title: string;
  readonly description?: string;
  /** Who did it: shown as the embed author */
  readonly actor?: User | null;
  readonly fields?: readonly APIEmbedField[];
}

const COLORS: Readonly<Record<AuditKind, number>> = {
  moderation: 0xed4245,
  automod: 0xeb459e,
  server: 0xe67e22,
  member: 0x57f287,
  message: 0xfee75c,
  voice: 0x5865f2,
  command: 0x99aab5,
};

/** Builds the embed of one audit entry. */
function toEmbed(entry: AuditEntry): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(COLORS[entry.kind])
    .setTitle(entry.title)
    .setDescription(entry.description ?? null)
    .addFields(...(entry.fields ?? []))
    .setTimestamp();

  return entry.actor ? embed.setAuthor({ name: entry.actor.tag, iconURL: entry.actor.displayAvatarURL() }) : embed;
}

/** Posts an entry to the audit channel when the event happened in that channel's guild. Never throws, never pings. */
export async function audit(guildId: string, entry: AuditEntry): Promise<void> {
  if (!config.auditLogChannelId) return;

  const channel = await client.channels.fetch(config.auditLogChannelId).catch(() => null);
  if (!channel?.isSendable() || channel.isDMBased() || channel.guildId !== guildId) return;

  await channel
    .send({ embeds: [toEmbed(entry)], allowedMentions: { parse: [] } })
    .catch((error: Error) => logger.warn('Audit log post failed:', error.message));
}
