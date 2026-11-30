import { ApplicationCommandOptionType } from 'discord.js';

import type { ApplicationCommandOptionData } from 'discord.js';

export const STAKE_OPTION = 'ставка';
export const MIN_STAKE = 10;
export const MAX_STAKE = 100_000;

/** Required stake in credits, within the backend's limits. */
export function stakeOption(): ApplicationCommandOptionData {
  return {
    type: ApplicationCommandOptionType.Integer,
    name: STAKE_OPTION,
    description: `Ставка в кредитах (${MIN_STAKE} - ${MAX_STAKE.toLocaleString('ru-RU')})`,
    required: true,
    minValue: MIN_STAKE,
    maxValue: MAX_STAKE,
  };
}
