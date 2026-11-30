/** Balance of a new wallet (the `wallet.balance` column default). */
export const STARTING_BALANCE = 10_000;
/** Credits paid for every full minute spent in voice */
export const CREDITS_PER_VOICE_MINUTE = 10;

export interface VoiceAccrual {
  /** Voice minutes paid out after this accrual */
  readonly minutes: number;
  /** Credits earned since the last payout */
  readonly credits: number;
}

/** Credits owed for voice time not paid out yet. Partial minutes wait for the next payout; the count never goes back. */
export function voiceAccrual(voiceSeconds: number, creditedMinutes: number): VoiceAccrual {
  const minutes = Math.max(Math.floor(voiceSeconds / 60), creditedMinutes);
  return { minutes, credits: (minutes - creditedMinutes) * CREDITS_PER_VOICE_MINUTE };
}
