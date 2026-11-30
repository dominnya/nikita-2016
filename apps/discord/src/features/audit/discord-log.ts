import { AuditLogEvent } from 'discord.js';

import { truncate } from '~/utils/format';

import type { AuditLogChange, GuildAuditLogsEntry, User } from 'discord.js';
import type { AuditEntry } from '~/features/audit/log';

const MAX_CHANGES = 10;

const LABELS: Partial<Record<AuditLogEvent, string>> = {
  [AuditLogEvent.MemberBanAdd]: '🔨 Бан',
  [AuditLogEvent.MemberBanRemove]: '♻️ Разбан',
  [AuditLogEvent.MemberKick]: '👢 Кик',
  [AuditLogEvent.MemberPrune]: '🧹 Чистка участников',
  [AuditLogEvent.MemberUpdate]: '👤 Участник изменён',
  [AuditLogEvent.MemberRoleUpdate]: '🎭 Роли участника',
  [AuditLogEvent.MemberMove]: '🔀 Перемещение в войсе',
  [AuditLogEvent.MemberDisconnect]: '🔌 Отключение от войса',
  [AuditLogEvent.MessageDelete]: '🗑️ Сообщение удалено модератором',
  [AuditLogEvent.MessageBulkDelete]: '🧹 Массовое удаление',
  [AuditLogEvent.MessagePin]: '📌 Сообщение закреплено',
  [AuditLogEvent.ChannelCreate]: '➕ Канал создан',
  [AuditLogEvent.ChannelUpdate]: '⚙️ Канал изменён',
  [AuditLogEvent.ChannelDelete]: '➖ Канал удалён',
  [AuditLogEvent.ChannelOverwriteCreate]: '🔒 Права канала добавлены',
  [AuditLogEvent.ChannelOverwriteUpdate]: '🔒 Права канала изменены',
  [AuditLogEvent.ChannelOverwriteDelete]: '🔓 Права канала удалены',
  [AuditLogEvent.RoleCreate]: '➕ Роль создана',
  [AuditLogEvent.RoleUpdate]: '⚙️ Роль изменена',
  [AuditLogEvent.RoleDelete]: '➖ Роль удалена',
  [AuditLogEvent.GuildUpdate]: '⚙️ Настройки сервера',
  [AuditLogEvent.InviteCreate]: '✉️ Приглашение создано',
  [AuditLogEvent.InviteDelete]: '✉️ Приглашение удалено',
  [AuditLogEvent.WebhookCreate]: '🪝 Вебхук создан',
  [AuditLogEvent.WebhookDelete]: '🪝 Вебхук удалён',
  [AuditLogEvent.BotAdd]: '🤖 Бот добавлен',
  [AuditLogEvent.AutoModerationBlockMessage]: '🛡️ AutoMod заблокировал сообщение',
};

const TARGET_MENTIONS: Readonly<Record<string, (id: string) => string>> = {
  User: id => `<@${id}>`,
  Channel: id => `<#${id}>`,
  Role: id => `<@&${id}>`,
};

/** "MemberBanAdd" -> "Member ban add" for events without a label. */
function fallbackLabel(action: AuditLogEvent): string {
  const words = (AuditLogEvent[action] ?? String(action)).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return `📋 ${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

/** A changed value as text: timeouts as dates, role lists as names, objects as JSON. */
function formatValue(key: string, value: unknown): string {
  if (value === undefined || value === null) return '-';
  if (key === 'communication_disabled_until' && typeof value === 'string') return `<t:${Math.floor(Date.parse(value) / 1000)}:f>`;
  if (Array.isArray(value)) return value.map(item => (item as { name?: string }).name ?? JSON.stringify(item)).join(', ');

  return truncate(typeof value === 'object' ? JSON.stringify(value) : String(value), 100);
}

/** "key: old → new" lines for the changed fields. */
function formatChanges(changes: readonly AuditLogChange[]): string {
  const lines = changes
    .slice(0, MAX_CHANGES)
    .map(change => `**${change.key}:** ${formatValue(change.key, change.old)} → ${formatValue(change.key, change.new)}`);
  return truncate(lines.join('\n'), 1024);
}

/** Mirrors one entry of Discord's own audit log: actions by anyone, through Discord or any bot. */
export function discordLogEntry(entry: GuildAuditLogsEntry, executor: User | null): AuditEntry {
  const mention = entry.targetId ? (TARGET_MENTIONS[entry.targetType]?.(entry.targetId) ?? entry.targetId) : null;
  const changes = formatChanges(entry.changes);

  return {
    kind: 'server',
    title: LABELS[entry.action] ?? fallbackLabel(entry.action),
    actor: executor,
    description: [mention && `Цель: ${mention}`, entry.reason && `Причина: ${entry.reason}`].filter(Boolean).join('\n') || undefined,
    fields: changes ? [{ name: 'Изменения', value: changes }] : [],
  };
}
