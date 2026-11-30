import { define } from '@storona/discord.js';

import { voiceEntry } from '~/features/audit/entries';
import { audit } from '~/features/audit/log';

/** Logs members joining, leaving and switching voice channels. */
export default define<'voice_state_update'>(async (before, after) => {
  const entry = voiceEntry(before, after);
  if (entry) await audit(after.guild.id, entry);
});
