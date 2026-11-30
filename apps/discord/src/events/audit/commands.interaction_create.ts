import { define } from '@storona/discord.js';

import { commandEntry } from '~/features/audit/entries';
import { audit } from '~/features/audit/log';

/** Logs every slash command used. */
export default define<'interaction_create'>(async interaction => {
  if (!interaction.isChatInputCommand() || !interaction.guildId) return;

  await audit(interaction.guildId, commandEntry(interaction));
});
