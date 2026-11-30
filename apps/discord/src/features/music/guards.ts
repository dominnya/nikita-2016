import { lavalink } from '~/features/music/lavalink';
import { userVoiceChannelId } from '~/features/music/voice';
import { deny } from '~/utils/reply';

import type { ChatInputCommandInteraction } from 'discord.js';
import type { Player, Track } from 'lavalink-client';
import type { Guard } from '~/types/middleware';

type Interaction = ChatInputCommandInteraction;

/** Requires the caller to sit in a voice channel of this guild. */
export const voice: Guard<{ readonly guildId: string; readonly voiceChannelId: string }, Interaction> = async (
  interaction: Interaction
) => {
  const channelId = interaction.guildId ? userVoiceChannelId(interaction.guildId, interaction.user.id) : null;
  if (!interaction.guildId || !channelId) return deny(interaction, '🔇 Сначала зайдите в голосовой канал.');

  return Object.assign(interaction, { guildId: interaction.guildId, voiceChannelId: channelId });
};

/** Halts with a notice while no Lavalink node is connected. */
export const music: Guard<object, Interaction> = async (interaction: Interaction) =>
  lavalink.useable ? interaction : deny(interaction, '⚠️ Музыкальный сервер недоступен, попробуйте позже.');

/** Requires an active player and the caller in the same voice channel as the bot. */
export const player: Guard<{ readonly player: Player }, Interaction> = async (interaction: Interaction) => {
  const found = interaction.guildId ? lavalink.getPlayer(interaction.guildId) : undefined;
  if (!found?.voiceChannelId) return deny(interaction, '💤 Бот сейчас ничего не играет.');

  const sameChannel = userVoiceChannelId(found.guildId, interaction.user.id) === found.voiceChannelId;
  if (!sameChannel) return deny(interaction, `🔇 Зайдите в <#${found.voiceChannelId}>, чтобы управлять музыкой.`);

  return Object.assign(interaction, { player: found });
};

/** Requires a track to be loaded. Place after `player`. */
export const track: Guard<{ readonly track: Track }, Interaction> = async (interaction: Interaction) => {
  const current = interaction.guildId ? lavalink.getPlayer(interaction.guildId)?.queue.current : null;
  return current ? Object.assign(interaction, { track: current }) : deny(interaction, '💤 Сейчас ничего не играет.');
};
