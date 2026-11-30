import { define } from '@storona/discord.js';

import { audit } from '~/features/audit/log';
import { registerJoin } from '~/features/moderation/raid';

/** Raises a raid alert in the audit log when members pour in. */
export default define<'guild_member_add'>(async member => {
  const joins = registerJoin(member.guild.id, Date.now());
  if (!joins) return;

  await audit(member.guild.id, {
    kind: 'moderation',
    title: '🚨 Возможный рейд',
    description: `${joins} входов за минуту. Проверьте новых участников; при необходимости поднимите уровень проверки сервера.`,
  });
});
