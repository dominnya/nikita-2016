import { define } from '@storona/discord.js';

import { messageEditEntry } from '~/features/audit/entries';
import { audit } from '~/features/audit/log';

/** Logs edited messages with the text before and after. */
export default define<'message_update'>(async (before, after) => {
  const entry = messageEditEntry(before, after);
  if (entry && after.guildId) await audit(after.guildId, entry);
});
