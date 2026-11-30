import { ApplicationCommandOptionType } from 'discord.js';

import { FILTER_PRESETS, applyPreset } from '~/features/music/filters';
import { player } from '~/features/music/guards';
import { define } from '~/utils/define';

export const route = 'filter';
export const description = 'Звуковой эффект: басбуст, найткор, 8D...';

export const options = [
  {
    type: ApplicationCommandOptionType.String,
    name: 'эффект',
    description: 'Эффект (выбранный заменяет предыдущий)',
    required: true,
    choices: Object.entries(FILTER_PRESETS).map(([value, preset]) => ({ name: preset.label, value })),
  },
];

export default define<'command'>()
  .guard([player])
  .handle(async interaction => {
    const preset = interaction.options.getString('эффект', true);

    await interaction.deferReply({ flags: ['Ephemeral'] });
    await applyPreset(interaction.player.filterManager, preset);

    await interaction.editReply(preset === 'off' ? '🎚️ Эффекты выключены.' : `🎚️ Эффект: ${FILTER_PRESETS[preset].label}.`);
  });
