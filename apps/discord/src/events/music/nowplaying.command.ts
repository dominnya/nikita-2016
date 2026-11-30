import { nowPlayingEmbed } from '~/features/music/embeds';
import { player, track } from '~/features/music/guards';
import { define } from '~/utils/define';

export const route = 'nowplaying';
export const description = 'Что сейчас играет';

export default define<'command'>()
  .guard([player, track])
  .handle(async interaction => {
    await interaction.reply({ embeds: [nowPlayingEmbed(interaction.player, interaction.track)], flags: ['Ephemeral'] });
  });
