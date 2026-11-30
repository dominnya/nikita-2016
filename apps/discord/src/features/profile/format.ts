/** Voice time for people: "12.5 ч" from an hour on, "45 мин" below. */
export function formatVoiceTime(seconds: number): string {
  if (seconds < 3600) return `${Math.floor(seconds / 60)} мин`;

  const hours = seconds / 3600;
  return `${hours >= 100 ? Math.round(hours) : hours.toFixed(1)} ч`;
}
