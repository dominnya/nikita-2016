import { define } from '@storona/discord.js';

import { messageDeleteEntry } from '~/features/audit/entries';
import { audit } from '~/features/audit/log';

/** Logs deleted messages with their text (the author's own deletions never reach Discord's audit log). */
export default define<'message_delete'>(async message => {
  const entry = messageDeleteEntry(message);
  if (entry && message.guildId) await audit(message.guildId, entry);
});
