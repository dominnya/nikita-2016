import { define } from '@storona/discord.js';

import { lavalink } from '~/features/music/lavalink';
import { truncate } from '~/utils/format';

const MIN_QUERY_LENGTH = 2;
const MAX_CHOICES = 10;

/** Suggests YouTube Music results while the user types /play. */
export default define<'interaction_create'>(async interaction => {
  if (!interaction.isAutocomplete() || interaction.commandName !== 'play') return;

  const query = interaction.options.getFocused().trim();
  const node = lavalink.nodeManager.leastUsedNodes()[0];

  // Links are played as-is, nothing to suggest
  if (!node || query.length < MIN_QUERY_LENGTH || /^https?:\/\//.test(query)) {
    await interaction.respond([]).catch(() => undefined);
    return;
  }

  const result = await node.search({ query, source: 'ytmsearch' }, interaction.user).catch(() => null);
  const choices = (result?.tracks ?? [])
    .filter(track => track.info.uri && track.info.uri.length <= 100)
    .slice(0, MAX_CHOICES)
    .map(track => ({
      name: truncate(`${track.info.title} - ${track.info.author}`, 100),
      value: track.info.uri as string,
    }));

  // The interaction expires after 3 seconds; a late answer is simply dropped
  await interaction.respond(choices).catch(() => undefined);
});
