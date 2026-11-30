import { client } from '~/client';
import { trackStartEmbed } from '~/features/music/embeds';
import { trackLink } from '~/features/music/format';
import { cancelIdle, getHome, scheduleIdle } from '~/features/music/home';
import { lavalink } from '~/features/music/lavalink';
import { hasListeners, joinChannel } from '~/features/music/voice';
import { logger } from '~/utils/logger';

import type { EmbedBuilder } from 'discord.js';
import type { Player } from 'lavalink-client';

const RECONNECT_DELAY_MS = 1_500;

/** Posts to the text channel the player was started from, ignoring failures (deleted channel, no perms). */
async function announce(player: Player, message: string | EmbedBuilder): Promise<void> {
  if (!player.textChannelId) return;

  const channel = await client.channels.fetch(player.textChannelId).catch(() => null);
  if (!channel?.isSendable()) return;

  const payload = typeof message === 'string' ? { content: message } : { embeds: [message] };
  await channel.send(payload).catch(() => undefined);
}

/** Rejoins the home channel after a kick or a voice drop, resuming the track where it stopped. */
async function reconnectHome(player: Player, channelId: string): Promise<void> {
  // The disconnect handler nulls voiceChannelId after this event; wait so a manual move/rejoin can win
  await Bun.sleep(RECONNECT_DELAY_MS);
  if (player.voiceChannelId || !lavalink.getPlayer(player.guildId)) return;

  const position = player.position;
  await joinChannel({ guildId: player.guildId, voiceChannelId: channelId });
  if (player.queue.current) await player.play({ clientTrack: player.queue.current, position, paused: player.paused });
}

/** Wires Lavalink player and node events: announcements, idle policy and disconnect recovery. */
export function registerMusicEvents(): void {
  lavalink.on('trackStart', (player, track) => {
    cancelIdle(player.guildId);
    if (track) void announce(player, trackStartEmbed(track));
  });

  lavalink.on('queueEnd', player => {
    void announce(player, '⏹️ Очередь закончилась.');
    scheduleIdle(player);
  });

  lavalink.on('trackError', (player, track, payload) => {
    const reason = payload.exception?.message ?? 'неизвестная ошибка';
    void announce(player, `⚠️ Не удалось воспроизвести ${track ? trackLink(track) : 'трек'}: ${reason}`);
  });

  lavalink.on('trackStuck', (player, track) => {
    void announce(player, `⚠️ Трек ${track ? trackLink(track) : ''} завис, пропускаю.`);
  });

  lavalink.on('playerVoiceLeave', player => {
    if (!hasListeners(player)) scheduleIdle(player);
  });

  // Typed as string, but null when we left on purpose: player.disconnect() clears the channel before Discord confirms
  lavalink.on('playerDisconnect', (player, voiceChannelId: string | null) => {
    // Our own leave (joinChannel's reconnect): destroying here would leave the rejoin without a player, seated but silent
    if (!voiceChannelId) return;
    if (voiceChannelId === getHome(player.guildId)) {
      void reconnectHome(player, voiceChannelId).catch(error => logger.error('Home reconnect failed:', error));
      return;
    }
    // Kicked from a session channel: drop the player, like a /leave
    void player.destroy('Disconnected');
  });

  lavalink.on('playerDestroy', player => cancelIdle(player.guildId));
  // Discord dropped the voice connection (server move, region change): the keeper sees it as not connected and rejoins
  lavalink.on('playerSocketClosed', (player, payload) =>
    logger.warn(`Voice socket closed in guild ${player.guildId}: ${payload.code} ${payload.reason}`)
  );

  lavalink.nodeManager.on('connect', node => logger.success(`Lavalink node "${node.id}" connected`));
  lavalink.nodeManager.on('reconnecting', node => logger.info(`Lavalink node "${node.id}" reconnecting...`));
  lavalink.nodeManager.on('disconnect', (node, reason) => logger.warn(`Lavalink node "${node.id}" disconnected:`, reason));
  lavalink.nodeManager.on('error', (node, error) => logger.error(`Lavalink node "${node.id}" error:`, error.message));
}
