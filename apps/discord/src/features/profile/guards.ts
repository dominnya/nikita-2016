import { fetchLeaderboard, fetchVoiceStats } from '~/api/voice';
import { deny } from '~/utils/reply';

import type { ChatInputCommandInteraction } from 'discord.js';
import type { LeaderboardEntry, VoiceStats } from '~/api/voice';
import type { Guard } from '~/types/middleware';

type Interaction = ChatInputCommandInteraction;

const LEADERBOARD_SIZE = 10;

/** Fetches voice time and rank of the user in `userOption` (the caller when omitted) in this guild. */
export function voiceStats(userOption: string): Guard<{ readonly voiceStats: VoiceStats }, Interaction> {
  return async (interaction: Interaction) => {
    const user = interaction.options.getUser(userOption) ?? interaction.user;
    const stats = interaction.guildId ? await fetchVoiceStats(user.id, interaction.guildId) : null;

    return stats ? Object.assign(interaction, { voiceStats: stats }) : deny(interaction, '❌ Не удалось загрузить профиль.');
  };
}

/** Fetches this guild's top members by voice time. */
export const leaderboard: Guard<{ readonly leaderboard: readonly LeaderboardEntry[] }, Interaction> = async (interaction: Interaction) => {
  const entries = interaction.guildId ? await fetchLeaderboard(interaction.guildId, LEADERBOARD_SIZE) : null;
  return entries ? Object.assign(interaction, { leaderboard: entries }) : deny(interaction, '❌ Не удалось загрузить рейтинг.');
};
