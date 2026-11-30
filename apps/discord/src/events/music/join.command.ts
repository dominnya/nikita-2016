import { music, voice } from '~/features/music/guards';
import { scheduleIdle } from '~/features/music/home';
import { busyElsewhere, joinChannel } from '~/features/music/voice';
import { define } from '~/utils/define';

export const route = 'join';
export const description = 'Позвать бота в ваш голосовой канал';

export default define<'command'>()
  .guard([voice, music])
  .handle(async interaction => {
    const busyChannel = busyElsewhere(interaction.guildId, interaction.voiceChannelId);
    if (busyChannel) {
      return interaction.reply({ content: `🎶 Бот уже играет в <#${busyChannel}>.`, flags: ['Ephemeral'] });
    }

    const player = await joinChannel({
      guildId: interaction.guildId,
      voiceChannelId: interaction.voiceChannelId,
      textChannelId: interaction.channelId,
    });
    // Without a track the session would never start: leave after the idle timeout
    if (!player.queue.current) scheduleIdle(player);

    await interaction.reply({ content: `✅ Подключился к <#${interaction.voiceChannelId}>.`, flags: ['Ephemeral'] });
  });
