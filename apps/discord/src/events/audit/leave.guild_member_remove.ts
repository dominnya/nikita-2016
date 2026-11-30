import { define } from '@storona/discord.js';

import { leaveEntry } from '~/features/audit/entries';
import { audit } from '~/features/audit/log';

/** Logs members leaving, with the roles they had. */
export default define<'guild_member_remove'>(async member => {
  await audit(member.guild.id, leaveEntry(member));
});
