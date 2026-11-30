import { createRateTracker } from '~/features/moderation/window';

export const RAID = {
  /** This many joins inside the window looks like a raid */
  joins: 10,
  windowMs: 60_000,
  /** One alert per guild per cooldown, however long the raid lasts */
  cooldownMs: 10 * 60_000,
} as const;

const trackJoin = createRateTracker(RAID.windowMs);
const lastAlerts = new Map<string, number>();

/** Records a join; returns the number of recent joins when it is time to raise a raid alert, null otherwise. */
export function registerJoin(guildId: string, now: number): number | null {
  const joins = trackJoin(guildId, now).length;
  const cooledDown = now - (lastAlerts.get(guildId) ?? 0) >= RAID.cooldownMs;

  if (joins < RAID.joins || !cooledDown) return null;

  lastAlerts.set(guildId, now);
  return joins;
}
