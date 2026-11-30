import type { ChatInputCommandInteraction } from 'discord.js';

/** Answers the caller privately and halts a guard chain (guards return `undefined` to stop). */
export async function deny(interaction: ChatInputCommandInteraction, content: string): Promise<undefined> {
  await interaction.reply({ content, flags: ['Ephemeral'] });
  return undefined;
}
