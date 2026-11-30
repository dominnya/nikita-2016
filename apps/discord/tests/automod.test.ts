import { describe, expect, test } from 'bun:test';

import { AUTOMOD, detectViolation } from '~/features/moderation/automod';
import { createRateTracker, slideWindow } from '~/features/moderation/window';

const clean = { content: 'привет', mentions: 0, recent: 1 };

describe('detectViolation', () => {
  test('lets ordinary messages through', () => {
    expect(detectViolation(clean)).toBeNull();
  });

  test('flags flooding only above the limit', () => {
    expect(detectViolation({ ...clean, recent: AUTOMOD.floodMessages })).toBeNull();
    expect(detectViolation({ ...clean, recent: AUTOMOD.floodMessages + 1 })).toBe('flood');
  });

  test('flags mention spam from the limit on', () => {
    expect(detectViolation({ ...clean, mentions: AUTOMOD.maxMentions - 1 })).toBeNull();
    expect(detectViolation({ ...clean, mentions: AUTOMOD.maxMentions })).toBe('mentions');
  });

  test('flags invites to other servers', () => {
    expect(detectViolation({ ...clean, content: 'заходите discord.gg/abc123' })).toBe('invite');
    expect(detectViolation({ ...clean, content: 'https://discord.com/invite/abc-123' })).toBe('invite');
    expect(detectViolation({ ...clean, content: 'https://discord.com/channels/1/2' })).toBeNull();
  });

  test('reports the most harmful rule when several break', () => {
    expect(detectViolation({ content: 'discord.gg/x', mentions: 10, recent: 20 })).toBe('mentions');
  });
});

describe('slideWindow', () => {
  test('drops timestamps that left the window and appends the new one', () => {
    expect(slideWindow([1_000, 4_000, 5_500], 6_000, 2_500)).toEqual([4_000, 5_500, 6_000]);
  });

  test('tracks each key separately', () => {
    const track = createRateTracker(1_000);
    track('a', 0);
    track('a', 100);
    expect(track('a', 200)).toHaveLength(3);
    expect(track('b', 200)).toHaveLength(1);
    expect(track('a', 1_150)).toEqual([200, 1_150]);
  });
});
