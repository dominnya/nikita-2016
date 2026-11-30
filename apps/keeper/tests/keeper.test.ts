import { describe, expect, test } from 'bun:test';

import { decide, nextDelay } from '~/keeper';

import type { BotVoice } from '~/bot';

const HOME = 'home';
const OTHER = 'other';

/** Builds the bot's report with a player in `channel` (null for no player). */
function bot(channel: string | null, overrides: { connected?: boolean; busy?: boolean } = {}): BotVoice {
  return {
    channel_id: channel,
    player: channel ? { channel_id: channel, connected: overrides.connected ?? true, playing: false } : null,
    home_channel_id: HOME,
    busy: overrides.busy ?? false,
  };
}

describe('decide', () => {
  test('healthy when Discord and Lavalink both place the bot home', () => {
    expect(decide({ homeChannelId: HOME, discordChannelId: HOME, bot: bot(HOME) })).toBe('healthy');
  });

  test('rejoins when Discord says the bot is in no voice channel', () => {
    expect(decide({ homeChannelId: HOME, discordChannelId: null, bot: bot(null) })).toBe('rejoin');
  });

  test('rejoins a zombie: Discord shows the bot home but Lavalink has no voice connection', () => {
    expect(decide({ homeChannelId: HOME, discordChannelId: HOME, bot: bot(HOME, { connected: false }) })).toBe('rejoin');
  });

  test('rejoins after a bot restart: Discord still lists the bot but it has no player', () => {
    expect(decide({ homeChannelId: HOME, discordChannelId: HOME, bot: bot(null) })).toBe('rejoin');
  });

  test('rejoins when the bot was moved out and is idle', () => {
    expect(decide({ homeChannelId: HOME, discordChannelId: OTHER, bot: bot(OTHER) })).toBe('rejoin');
  });

  test('yields while music plays in another channel of the guild', () => {
    expect(decide({ homeChannelId: HOME, discordChannelId: OTHER, bot: bot(OTHER, { busy: true }) })).toBe('yield');
  });

  test('stays healthy at home even while busy', () => {
    expect(decide({ homeChannelId: HOME, discordChannelId: HOME, bot: bot(HOME, { busy: true }) })).toBe('healthy');
  });
});

describe('nextDelay', () => {
  test('uses the base interval while healthy and after a first failure', () => {
    expect(nextDelay(0, 15_000, 300_000)).toBe(15_000);
    expect(nextDelay(1, 15_000, 300_000)).toBe(15_000);
  });

  test('doubles per consecutive failure', () => {
    expect(nextDelay(2, 15_000, 300_000)).toBe(30_000);
    expect(nextDelay(3, 15_000, 300_000)).toBe(60_000);
  });

  test('caps at the max backoff', () => {
    expect(nextDelay(20, 15_000, 300_000)).toBe(300_000);
  });
});
