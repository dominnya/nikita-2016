import { define } from '@storona/discord.js';

import { discordLogEntry } from '~/features/audit/discord-log';
import { audit } from '~/features/audit/log';

/** Mirrors Discord's own audit log. The bot's own actions are skipped: they already have richer entries (cases, automod). */
export default define<'guild_audit_log_entry_create'>(async (entry, guild) => {
  if (!entry.executorId || entry.executorId === guild.client.user.id) return;

  const executor = await guild.client.users.fetch(entry.executorId).catch(() => null);
  await audit(guild.id, discordLogEntry(entry, executor));
});
