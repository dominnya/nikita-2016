import { ApplicationCommandOptionType, EmbedBuilder } from 'discord.js';

import { formatVoiceTime } from '~/features/profile/format';
import { leaderboard, voiceStats } from '~/features/profile/guards';
import { define } from '~/utils/define';

import type { LeaderboardEntry } from '~/api/voice';

const USER_OPTION = 'пользователь';

export const route = 'profile';
export const description = 'Время в голосовых каналах и топ сервера';
export const dmPermission = false;

export const options = [
  {
    type: ApplicationCommandOptionType.User,
    name: USER_OPTION,
    description: 'Чей профиль показать (по умолчанию ваш)',
    required: false,
  },
];

/** Top of the server, with the profile's owner in bold. */
function leaderboardLines(entries: readonly LeaderboardEntry[], highlightId: string): string {
  if (entries.length === 0) return 'Пока никто не сидел в голосовых каналах.';

  return entries
    .map(entry => {
      const line = `\`${entry.rank}.\` <@${entry.discord_id}> - ${formatVoiceTime(entry.voice_seconds)}`;
      return entry.discord_id === highlightId ? `**${line}**` : line;
    })
    .join('\n');
}

export default define<'command'>()
  .guard([voiceStats(USER_OPTION), leaderboard])
  .handle(async interaction => {
    const user = interaction.options.getUser(USER_OPTION) ?? interaction.user;
    const stats = interaction.voiceStats;

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setAuthor({ name: user.tag, iconURL: user.displayAvatarURL() })
      .addFields(
        { name: 'Время в войсе', value: formatVoiceTime(stats.voice_seconds), inline: true },
        { name: 'Место', value: stats.rank ? `#${stats.rank}` : '-', inline: true },
        { name: 'Топ по времени в войсе', value: leaderboardLines(interaction.leaderboard, user.id) }
      );

    await interaction.reply({ embeds: [embed], flags: ['Ephemeral'] });
  });
