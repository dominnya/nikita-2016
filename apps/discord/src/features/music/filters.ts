import type { FilterManager } from 'lavalink-client';

interface FilterPreset {
  readonly label: string;
  readonly apply: (filters: FilterManager) => Promise<unknown>;
}

// One preset at a time: /filter resets everything before applying the chosen one
export const FILTER_PRESETS: Readonly<Record<string, FilterPreset>> = {
  'off': { label: 'Выключить', apply: async () => undefined },
  'bassboost': { label: 'Басбуст', apply: filters => filters.setEQPreset('BassboostMedium') },
  'bassboost-hard': { label: 'Басбуст (сильный)', apply: filters => filters.setEQPreset('BassboostHigh') },
  'nightcore': { label: 'Найткор', apply: filters => filters.toggleNightcore() },
  'vaporwave': { label: 'Вейпорвейв', apply: filters => filters.toggleVaporwave() },
  '8d': { label: '8D', apply: filters => filters.toggleRotation(0.2) },
  'karaoke': { label: 'Караоке', apply: filters => filters.toggleKaraoke() },
  'tremolo': { label: 'Тремоло', apply: filters => filters.toggleTremolo() },
  'vibrato': { label: 'Вибрато', apply: filters => filters.toggleVibrato() },
  'lowpass': { label: 'Приглушить высокие', apply: filters => filters.toggleLowPass() },
  'pop': { label: 'Эквалайзер: поп', apply: filters => filters.setEQPreset('Pop') },
  'rock': { label: 'Эквалайзер: рок', apply: filters => filters.setEQPreset('Rock') },
  'electronic': { label: 'Эквалайзер: электроника', apply: filters => filters.setEQPreset('Electronic') },
};

/** Clears every filter and EQ, then applies one preset. */
export async function applyPreset(filters: FilterManager, presetKey: string): Promise<void> {
  await filters.resetFilters();
  await filters.clearEQ();
  await FILTER_PRESETS[presetKey].apply(filters);
}
