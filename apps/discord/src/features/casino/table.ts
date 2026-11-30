import type { AttachmentBuilder, ChatInputCommandInteraction, EmbedBuilder, TextChannel } from 'discord.js';

export interface TablePost {
  readonly content?: string;
  readonly embeds?: readonly EmbedBuilder[];
  readonly files?: readonly AttachmentBuilder[];
}

/**
 * Where a casino command answers. Two steps because the round's GIF message is never edited
 * (Discord replays a GIF on every edit): the result always comes as a new message.
 */
export interface Table {
  /** The command's first message: the round's GIF, the balance */
  readonly open: (post: TablePost) => Promise<unknown>;
  /** Every message after it: the round's result */
  readonly follow: (post: TablePost) => Promise<unknown>;
}

/** Message body shared by interaction replies and channel messages. */
function body(post: TablePost): { content?: string; embeds: EmbedBuilder[]; files: AttachmentBuilder[] } {
  return { content: post.content, embeds: [...(post.embeds ?? [])], files: [...(post.files ?? [])] };
}

/** Answers on the interaction itself, which must already be deferred. */
export function interactionTable(interaction: ChatInputCommandInteraction): Table {
  return {
    open: post => interaction.editReply(body(post)),
    follow: post => interaction.followUp({ ...body(post), flags: ['Ephemeral'] }),
  };
}

/** Answers in the player's room, pinging them on the first message. */
export function roomTable(room: TextChannel, userId: string): Table {
  return {
    open: post =>
      room.send({ ...body(post), content: [`<@${userId}>`, post.content].filter(Boolean).join(' '), allowedMentions: { users: [userId] } }),
    follow: post => room.send({ ...body(post), allowedMentions: { parse: [] } }),
  };
}
