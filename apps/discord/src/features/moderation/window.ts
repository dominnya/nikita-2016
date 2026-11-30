/** Timestamps still inside the window, plus the new one. */
export function slideWindow(timestamps: readonly number[], now: number, windowMs: number): readonly number[] {
  return [...timestamps.filter(time => now - time < windowMs), now];
}

/** Keeps one sliding window per key (user, guild) and returns the window after recording an event. */
export function createRateTracker(windowMs: number): (key: string, now: number) => readonly number[] {
  const windows = new Map<string, readonly number[]>();

  return (key, now) => {
    const window = slideWindow(windows.get(key) ?? [], now, windowMs);
    windows.set(key, window);
    return window;
  };
}
