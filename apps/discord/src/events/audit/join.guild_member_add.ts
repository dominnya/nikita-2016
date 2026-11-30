import { define } from '@storona/discord.js';

import { joinEntry } from '~/features/audit/entries';
import { audit } from '~/features/audit/log';

/** Logs members joining, flagging fresh accounts. */
export default define<'guild_member_add'>(async member => {
  await audit(member.guild.id, joinEntry(member));
});
