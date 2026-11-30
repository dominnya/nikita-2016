import { define } from '@storona/discord.js';

import { enforce, inspect } from '~/features/moderation/automod';

/** Checks every guild message against the automod rules (flood, mention spam, invites). */
export default define<'message_create'>(async message => {
  if (!message.inGuild()) return;

  const violation = inspect(message);
  if (violation) await enforce(message, violation);
});
