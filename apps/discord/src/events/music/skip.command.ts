import { ApplicationCommandOptionType } from 'discord.js';

import { trackLink } from '~/features/music/format';
import { player, track } from '~/features/music/guards';
import { define } from '~/utils/define';

export const route = 'skip';
export const description = 'Пропустить трек или сразу несколько';

export const options = [
  {
    type: ApplicationCommandOptionType.Integer,
    name: 'количество',
    description: 'Сколько треков пропустить (по умолчанию 1)',
    required: false,
    minValue: 1,
  },
];

export default define<'command'>()
  .guard([player, track])
  .handle(async interaction => {
    const count = interaction.options.getInteger('количество') ?? 1;
    const queued = interaction.player.queue.tracks.length;

    // Nothing queued: stop the track and let autoplay (if on) pick what comes next
    if (queued === 0) await interaction.player.stopPlaying(false, true);
    else await interaction.player.skip(Math.min(count, queued));

    const skipped = count > 1 && queued > 0 ? `${Math.min(count, queued)} тр.` : trackLink(interaction.track);
    await interaction.reply({ content: `⏭️ Пропущено: ${skipped}`, flags: ['Ephemeral'] });
  });
