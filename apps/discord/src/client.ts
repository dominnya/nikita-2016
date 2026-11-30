import { Client, GatewayIntentBits, Partials } from 'discord.js';

// GuildMembers and MessageContent are privileged: enable them in the Developer Portal (Bot > Privileged Gateway Intents)
export const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates, // Lavalink voice handshakes, voice hours, voice audit
    GatewayIntentBits.GuildMembers, // join/leave audit, raid detection
    GatewayIntentBits.GuildMessages, // automod, message audit
    GatewayIntentBits.MessageContent, // automod rules, edited/deleted message content
    GatewayIntentBits.GuildModeration, // Discord audit log mirror, bans
  ],
  // Leaves of members the bot never cached still reach the audit log
  partials: [Partials.GuildMember],
});
