import { ApplicationCommandOptionType, time } from 'discord.js';

import { truncate } from '~/utils/format';

import type {
  ChatInputCommandInteraction,
  CommandInteractionOption,
  GuildMember,
  Message,
  PartialGuildMember,
  PartialMessage,
  VoiceState,
} from 'discord.js';
import type { AuditEntry } from '~/features/audit/log';

const NEW_ACCOUNT_MS = 7 * 24 * 60 * 60_000;

/** A command option as the user typed it: mentions for users, channels and roles. */
function optionValue(option: CommandInteractionOption): string {
  const mentions: Partial<Record<ApplicationCommandOptionType, string>> = {
    [ApplicationCommandOptionType.User]: `<@${option.value}>`,
    [ApplicationCommandOptionType.Channel]: `<#${option.value}>`,
    [ApplicationCommandOptionType.Role]: `<@&${option.value}>`,
  };
  return mentions[option.type] ?? truncate(String(option.value), 200);
}

/** A slash command someone used. */
export function commandEntry(interaction: ChatInputCommandInteraction): AuditEntry {
  const options = interaction.options.data.map(option => `**${option.name}:** ${optionValue(option)}`);

  return {
    kind: 'command',
    title: `⌨️ /${interaction.commandName}`,
    actor: interaction.user,
    description: [`в ${interaction.channel ?? 'неизвестном канале'}`, ...options].join('\n'),
  };
}

/** A member joined; young accounts are flagged. */
export function joinEntry(member: GuildMember): AuditEntry {
  const fresh = Date.now() - member.user.createdTimestamp < NEW_ACCOUNT_MS;

  return {
    kind: 'member',
    title: fresh ? '📥 Новый участник · ⚠️ свежий аккаунт' : '📥 Новый участник',
    actor: member.user,
    description: `${member} (${member.user.tag})\nАккаунт создан ${time(member.user.createdAt, 'R')}`,
  };
}

/** A member left (or was kicked/banned: those also show up as Discord audit entries). */
export function leaveEntry(member: GuildMember | PartialGuildMember): AuditEntry {
  const roles = member.roles.cache.filter(role => role.id !== member.guild.id).map(role => role.toString());

  return {
    kind: 'member',
    title: '📤 Участник ушёл',
    actor: member.user,
    description: `${member.user} (${member.user.tag})${member.joinedAt ? `\nБыл на сервере с ${time(member.joinedAt, 'D')}` : ''}`,
    fields: roles.length > 0 ? [{ name: 'Роли', value: truncate(roles.join(' '), 1024) }] : [],
  };
}

/** A deleted message whose content the bot saw; null for bots and messages from before the bot cached them. */
export function messageDeleteEntry(message: Message | PartialMessage): AuditEntry | null {
  if (message.partial || message.author.bot || !message.content) return null;

  return {
    kind: 'message',
    title: '🗑️ Сообщение удалено',
    actor: message.author,
    description: `${message.author} в ${message.channel}`,
    fields: [{ name: 'Текст', value: truncate(message.content, 1024) }],
  };
}

/** An edited message; null when the old text is unknown or did not change (embeds loading, pins). */
export function messageEditEntry(before: Message | PartialMessage, after: Message | PartialMessage): AuditEntry | null {
  if (before.partial || before.author.bot || !before.content || before.content === after.content) return null;

  return {
    kind: 'message',
    title: '✏️ Сообщение изменено',
    actor: before.author,
    description: `${before.author} в ${before.channel} · [к сообщению](${after.url})`,
    fields: [
      { name: 'Было', value: truncate(before.content, 1024) },
      { name: 'Стало', value: truncate(after.content ?? '', 1024) || '-' },
    ],
  };
}

/** Several messages deleted at once (purge, ban with message cleanup). */
export function bulkDeleteEntry(count: number, channelId: string): AuditEntry {
  return { kind: 'message', title: '🧹 Массовое удаление', description: `${count} сообщений в <#${channelId}>` };
}

/** Joining, leaving or switching voice channels; null for other voice changes (mute, stream) and bots. */
export function voiceEntry(before: VoiceState, after: VoiceState): AuditEntry | null {
  const member = after.member ?? before.member;
  if (!member || member.user.bot || before.channelId === after.channelId) return null;

  const description = !before.channelId
    ? `зашёл в <#${after.channelId}>`
    : !after.channelId
      ? `вышел из <#${before.channelId}>`
      : `<#${before.channelId}> → <#${after.channelId}>`;

  return { kind: 'voice', title: '🎙️ Голосовые каналы', actor: member.user, description: `${member} ${description}` };
}
