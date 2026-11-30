import { ChannelType, OverwriteType, PermissionFlagsBits, SnowflakeUtil } from 'discord.js';

import { client } from '~/client';
import { config } from '~/config';
import { logger } from '~/utils/logger';

import type { Guild, GuildBasedChannel, TextChannel, User } from 'discord.js';

/** A room is deleted after this long without any message in it */
export const ROOM_IDLE_MS = 30 * 60_000;
const SWEEP_INTERVAL_MS = 60_000;
const NAME_PREFIX = 'комната-';

// Rooms being created, so two quick commands never open two rooms for one player
const opening = new Map<string, Promise<TextChannel | null>>();

/** Room name: "комната-<username>", with characters Discord does not allow in channel names turned into hyphens. */
export function roomName(username: string): string {
  return `${NAME_PREFIX}${username}`
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_-]+/gu, '-')
    .slice(0, 100);
}

/** When a room was last used: its newest message (any author), or its creation while nobody has written yet. */
export function lastActivity(room: { readonly id: string; readonly lastMessageId: string | null }): number {
  return SnowflakeUtil.timestampFrom(room.lastMessageId ?? room.id);
}

/** A casino room: a text channel in the casino category, named like one, with a player's permission overwrite. */
function isRoom(channel: GuildBasedChannel): channel is TextChannel {
  return (
    channel.type === ChannelType.GuildText &&
    channel.parentId === config.casinoCategoryId &&
    channel.name.startsWith(NAME_PREFIX) &&
    channel.permissionOverwrites.cache.some(overwrite => overwrite.type === OverwriteType.Member)
  );
}

/** Creates a room only the player, the bot and admins can see. */
async function createRoom(guild: Guild, user: User): Promise<TextChannel> {
  const { ViewChannel, SendMessages, ReadMessageHistory, UseApplicationCommands, EmbedLinks, AttachFiles, ManageChannels } =
    PermissionFlagsBits;

  return guild.channels.create({
    name: roomName(user.username),
    type: ChannelType.GuildText,
    parent: config.casinoCategoryId,
    topic: `Личная комната казино ${user}. Закрывается после 30 минут без сообщений.`,
    reason: `Комната казино для ${user.username}`,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, deny: [ViewChannel] },
      { id: user.id, type: OverwriteType.Member, allow: [ViewChannel, SendMessages, ReadMessageHistory, UseApplicationCommands] },
      { id: guild.client.user.id, type: OverwriteType.Member, allow: [ViewChannel, SendMessages, EmbedLinks, AttachFiles, ManageChannels] },
    ],
  });
}

/** The player's room, created on first use; null when the casino category is not set up in this guild or creation fails. */
export async function openRoom(guild: Guild, user: User): Promise<TextChannel | null> {
  if (!config.casinoCategoryId || !guild.channels.cache.has(config.casinoCategoryId)) return null;

  const existing = guild.channels.cache.find(channel => isRoom(channel) && channel.permissionOverwrites.cache.has(user.id));
  if (existing?.type === ChannelType.GuildText) return existing;

  const key = `${guild.id}:${user.id}`;
  const pending =
    opening.get(key) ??
    createRoom(guild, user)
      .catch((error: Error) => {
        logger.warn('Casino room creation failed:', error.message);
        return null;
      })
      .finally(() => opening.delete(key));

  opening.set(key, pending);
  return pending;
}

/** Deletes every room nobody has written in for 30 minutes. */
async function sweepRooms(): Promise<void> {
  const now = Date.now();
  const idle = client.guilds.cache
    .flatMap(guild => guild.channels.cache.filter(isRoom))
    .filter(room => now - lastActivity(room) > ROOM_IDLE_MS);

  await Promise.all(
    idle.map(room =>
      room
        .delete('Комната казино: 30 минут без сообщений')
        .catch((error: Error) => logger.warn('Casino room cleanup failed:', error.message))
    )
  );
  if (idle.size > 0) logger.info(`Closed ${idle.size} idle casino room(s)`);
}

/** Closes idle rooms now and then every minute, also cleaning up rooms left over from before a restart. */
export function startRoomSweeper(): void {
  if (!config.casinoCategoryId) return;

  const loop = async (): Promise<void> => {
    await sweepRooms().catch((error: unknown) => logger.warn('Casino room sweep failed:', error));
    setTimeout(() => void loop(), SWEEP_INTERVAL_MS);
  };
  void loop();
}
