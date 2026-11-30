import { describe, expect, test } from 'bun:test';
import { SnowflakeUtil } from 'discord.js';

import { lastActivity, ROOM_IDLE_MS, roomName } from '~/features/casino/rooms';

/** A Discord id minted at a given time, as channels and messages get. */
const idAt = (timestamp: number): string => SnowflakeUtil.generate({ timestamp }).toString();

describe('roomName', () => {
  test('prefixes the username', () => {
    expect(roomName('dominnya')).toBe('комната-dominnya');
  });

  test('turns characters Discord rejects in channel names into hyphens', () => {
    expect(roomName('John.Doe')).toBe('комната-john-doe');
    expect(roomName('a b')).toBe('комната-a-b');
  });

  test('fits the 100 character limit', () => {
    expect(roomName('x'.repeat(200))).toHaveLength(100);
  });
});

describe('lastActivity', () => {
  const created = Date.UTC(2026, 9, 28, 12, 0);

  test('is the creation time while the room has no messages', () => {
    expect(lastActivity({ id: idAt(created), lastMessageId: null })).toBe(created);
  });

  test('is the newest message once someone wrote', () => {
    const written = created + ROOM_IDLE_MS / 2;
    expect(lastActivity({ id: idAt(created), lastMessageId: idAt(written) })).toBe(written);
  });
});
