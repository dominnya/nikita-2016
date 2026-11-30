import { SPIN_SECONDS } from '~/features/casino/gif';
import { openRoom } from '~/features/casino/rooms';
import { interactionTable, roomTable } from '~/features/casino/table';
import { deny } from '~/utils/reply';

import type { ChatInputCommandInteraction } from 'discord.js';
import type { Table } from '~/features/casino/table';
import type { Guard } from '~/types/middleware';

type Interaction = ChatInputCommandInteraction;

/** One round per player at a time: the next one opens when the previous animation has landed */
const COOLDOWN_MS = SPIN_SECONDS * 1000 + 500;
const lastRounds = new Map<string, number>();

/** Takes a seat at the table: guild only, one round at a time per player. */
export const seat: Guard<{ readonly guildId: string }, Interaction> = async (interaction: Interaction) => {
  if (!interaction.guildId) return deny(interaction, '❌ Казино работает только на сервере.');

  const now = Date.now();
  const wait = (lastRounds.get(interaction.user.id) ?? 0) + COOLDOWN_MS - now;
  if (wait > 0) return deny(interaction, `⏳ Подождите ${Math.ceil(wait / 1000)} с: прошлый раунд ещё крутится.`);

  lastRounds.set(interaction.user.id, now);
  return Object.assign(interaction, { guildId: interaction.guildId });
};

/**
 * Picks where the command answers: in place inside the player's private room (or anywhere, without a casino category),
 * otherwise in the room with a ping, leaving only a private pointer in the channel it was used in.
 */
export const room: Guard<{ readonly table: Table }, Interaction> = async (interaction: Interaction) => {
  const playerRoom = interaction.guild ? await openRoom(interaction.guild, interaction.user) : null;

  if (!playerRoom || playerRoom.id === interaction.channelId) {
    await interaction.deferReply({ flags: ['Ephemeral'] });
    return Object.assign(interaction, { table: interactionTable(interaction) });
  }

  await interaction.reply({ content: `🎰 Играем в вашей комнате: ${playerRoom}`, flags: ['Ephemeral'] });
  return Object.assign(interaction, { table: roomTable(playerRoom, interaction.user.id) });
};
