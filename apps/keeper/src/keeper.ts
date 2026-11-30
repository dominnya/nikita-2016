import { fetchBotVoice, joinVoice } from '~/bot';
import { config } from '~/config';
import { fetchDiscordChannelId, resolveTarget } from '~/discord';

import type { BotVoice } from '~/bot';
import type { VoiceTarget } from '~/discord';

export type Verdict = 'healthy' | 'yield' | 'rejoin';

export interface Observation {
  readonly homeChannelId: string;
  /** Channel per Discord REST: the authoritative answer to "is the bot in VC" */
  readonly discordChannelId: string | null;
  readonly bot: BotVoice;
}

interface LoopState {
  readonly channelId: string;
  readonly target: VoiceTarget | null;
  readonly failures: number;
  readonly status: string;
}

const STATUS_LOGS: Record<string, string> = {
  healthy: '✓ Bot is in the voice channel and Lavalink is connected',
  yield: '♪ Bot is busy with music elsewhere in the guild, waiting',
};

/** Decides whether the bot is where it should be, trusting it only when Discord and Lavalink agree. */
export function decide(observation: Observation): Verdict {
  const { homeChannelId, discordChannelId, bot } = observation;
  const inHome = discordChannelId === homeChannelId && bot.player?.channel_id === homeChannelId && bot.player.connected;

  if (inHome) return 'healthy';
  if (bot.busy) return 'yield';
  return 'rejoin';
}

/** Delay before the next check: the base interval, doubled per consecutive failure, capped. */
export function nextDelay(failures: number, intervalMs: number, maxBackoffMs: number): number {
  return Math.min(intervalMs * 2 ** Math.max(failures - 1, 0), maxBackoffMs);
}

/** Observes Discord and the bot, and asks the bot to rejoin when it is not home. */
async function cycle(state: LoopState): Promise<{ target: VoiceTarget; verdict: Verdict }> {
  const target = state.target ?? (await resolveTarget(state.channelId));
  const [discordChannelId, bot] = await Promise.all([fetchDiscordChannelId(target.guildId), fetchBotVoice(target.guildId)]);
  const verdict = decide({ homeChannelId: target.channelId, discordChannelId, bot });

  if (verdict === 'rejoin') {
    const lavalink = bot.player?.connected ? `connected to ${bot.player.channel_id}` : 'not connected';
    console.log(`↻ Rejoining ${target.channelId} (Discord: ${discordChannelId ?? 'not in voice'}, Lavalink: ${lavalink})`);
    await joinVoice(target.guildId, target.channelId);
  }

  return { target, verdict };
}

/** Runs one cycle, logs status changes and schedules the next run, backing off while it keeps failing. */
async function run(state: LoopState): Promise<void> {
  const result = await cycle(state).then(
    ({ target, verdict }) => ({ target, status: verdict, failed: verdict === 'rejoin' }),
    (error: unknown) => ({
      target: state.target,
      status: `✗ ${error instanceof Error ? error.message : String(error)}`,
      failed: true,
    })
  );

  const log = STATUS_LOGS[result.status] ?? (result.status.startsWith('✗') ? result.status : undefined);
  if (log && result.status !== state.status) console.log(log);

  const failures = result.failed ? state.failures + 1 : 0;
  const delay = nextDelay(failures, config.intervalMs, config.maxBackoffMs);

  setTimeout(() => void run({ ...state, target: result.target, failures, status: result.status }), delay);
}

/** Starts the watchdog loop for one voice channel. */
export function startKeeper(channelId: string): void {
  console.log(`✓ Keeping the bot in voice channel ${channelId}, checking every ${config.intervalMs / 1000}s`);
  void run({ channelId, target: null, failures: 0, status: '' });
}
