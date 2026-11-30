import { define } from '@storona/discord.js';

import { bulkDeleteEntry } from '~/features/audit/entries';
import { audit } from '~/features/audit/log';

/** Logs bulk deletions (purges, bans that wipe messages). */
export default define<'message_delete_bulk'>(async (messages, channel) => {
  await audit(channel.guildId, bulkDeleteEntry(messages.size, channel.id));
});
