# Keeping the Bot in Voice

The bot sits in `VOICE_CHANNEL_ID` around the clock. Music sessions in other channels of the same guild take priority; when they end, the bot goes back.

## Moving Parts

```
keeper ──REST──▶ Discord      GET /guilds/{guild}/voice-states/@me   (is the bot user in the channel?)
keeper ──HTTP──▶ discord bot  GET/PUT /api/v1/voice/{guild}          (is audio up? rejoin)
bot    ──gateway op 4──▶ Discord ──voice credentials──▶ bot ──▶ Lavalink ──UDP audio──▶ Discord voice
```

- **`apps/keeper`** is a watchdog with no dependencies. It talks to Discord over REST only and never opens a gateway session, so it cannot fight the bot for its voice session even though both use the same token.
- **`apps/discord`** owns the gateway session and the Lavalink player. Only it can join a channel, because the voice credentials Discord hands out reach the session that asked.
- The keeper reaches the bot through its internal API (port `1304`, compose network only, `SERVICE_TOKEN`).

## What "In Voice" Means

Two independent signals have to agree:

1. **Discord** (`GET /guilds/{guild}/voice-states/@me`) lists the bot user in the home channel. This view does not depend on the bot process, so it catches a crashed bot, a restarted bot and stale gateway caches.
2. **Lavalink** (`GET /v4/sessions/{session}/players/{guild}` → `state.connected`) holds a live voice connection. This catches zombies: Discord still lists the bot, but the voice websocket died (close codes 4006/4014/4015, voice server migration, Lavalink restart). The bot asks Lavalink on every keeper check and does not trust its cached player state.

## Three Layers

| Layer           | Where                   | Reacts to                                | Speed                  |
| --------------- | ----------------------- | ---------------------------------------- | ---------------------- |
| Reactive rejoin | bot, `music/events.ts`  | `playerDisconnect` from the home channel | ~2 s                   |
| Watchdog        | `apps/keeper`           | anything the two signals disagree on     | ≤ `KEEPER_INTERVAL_MS` |
| Supervision     | Docker, lavalink-client | dead processes, dropped Lavalink node    | restart + one check    |

1. **Reactive.** When the bot is kicked from its home channel, it rejoins after 1.5 s and resumes the track at the same position. Kicked from any other channel, it drops the player, the same as `/leave`.
2. **Watchdog.** Every 15 s the keeper reads both signals and applies the table below. A rejoin is idempotent: `PUT /voice/{guild}` makes the channel home and joins it. If the bot already counts as being in that channel, it leaves and joins again, because a join to the current channel is not guaranteed to produce fresh voice credentials.
3. **Supervision.** Every service has `restart: unless-stopped`. The bot reconnects to Lavalink indefinitely (every 5 s). The keeper is stateless and resolves the channel's guild again after its own restart.

## Decision Table (`apps/keeper/src/keeper.ts`, covered by `tests/keeper.test.ts`)

| Discord places the bot | Lavalink connected | Music session elsewhere | Verdict               |
| ---------------------- | ------------------ | ----------------------- | --------------------- |
| home                   | yes                | any                     | healthy               |
| home                   | no / no player     | no                      | rejoin (leave + join) |
| another channel        | any                | yes                     | yield                 |
| another channel        | any                | no                      | rejoin (move home)    |
| nowhere                | any                | any                     | rejoin                |
| _bot API unreachable_  |                    |                         | error, back off       |

**Backoff.** Every consecutive check that ends in a rejoin or an error doubles the delay: 15 s, 30 s, 60 s… up to `KEEPER_MAX_BACKOFF_MS` (5 min). A healthy or yielding check resets it. A bot that lacks permissions therefore never floods the gateway with joins.

## Sharing the Bot with Music

The bot is **busy** while it sits outside its home channel with a track loaded or an idle countdown running. While it is busy, the keeper yields and the bot's API refuses rejoins with `409`.

- `/play` and `/join` from another channel move an idle bot there. If it is already playing somewhere, they refuse.
- When the queue ends, everyone leaves, or `/join` never gets a track, the idle countdown (`MUSIC_IDLE_TIMEOUT_MS`, 3 min) starts. When it ends, the bot stops and goes home, unless music is still playing to listeners.
- `/leave` in a guild with a home channel stops the music and sends the bot home instead of disconnecting it.
- The home channel never idles out.

## Failure Scenarios

| Scenario                                    | Detected by                  | Recovery                                              | Time to recover             |
| ------------------------------------------- | ---------------------------- | ----------------------------------------------------- | --------------------------- |
| Kicked or disconnected from home            | bot (`playerDisconnect`)     | rejoin, resume track                                  | ~2 s                        |
| Dragged into another channel while idle     | keeper (Discord ≠ home)      | move home                                             | ≤ 15 s                      |
| Bot crash or redeploy                       | keeper (no player)           | Docker restarts the bot, keeper rejoins               | restart + ≤ 15 s            |
| Lavalink crash or redeploy                  | keeper (`connected: false`)  | node reconnects, keeper rebuilds voice; queue is lost | ≤ 15 s after Lavalink is up |
| Voice server migration, dead voice socket   | keeper (`connected: false`)  | leave + join                                          | ≤ 15 s                      |
| Discord or gateway outage                   | keeper errors                | discord.js reconnects, keeper backs off then rejoins  | outage + backoff            |
| No Connect permission, channel full         | bot API `403`                | back off to 5 min, log; fix permissions               | manual                      |
| Channel deleted, wrong id                   | keeper `404` / resolve error | back off, log; fix `VOICE_CHANNEL_ID`                 | manual                      |
| Keeper down                                 | Docker                       | restart; layer 1 still covers kicks meanwhile         | restart                     |
| Guild moves the idle bot to its AFK channel | keeper (Discord ≠ home)      | move home                                             | ≤ 15 s                      |

## Requirements

- Channel permissions for the bot: View Channel, Connect, Speak. Move Members also lets it join a channel that is full.
- Gateway intents: `Guilds`, `GuildVoiceStates`. Neither is privileged.
- A voice channel. In a stage channel the bot joins as audience (suppressed), and nothing promotes it to speaker.

## Known Gaps

- The home channel is kept in the bot's memory. After a bot restart nothing is pinned until the keeper's first `PUT`, which is harmless: a fresh process has no players.
- Queues do not survive bot or Lavalink restarts, because Lavalink session resuming is not wired.
- One home channel, in one guild. Several would need `VOICE_CHANNEL_ID` to become a list and one keeper loop per entry.

## Configuration

| Variable                | Default               | Used by |
| ----------------------- | --------------------- | ------- |
| `VOICE_CHANNEL_ID`      | (empty: keeper idles) | keeper  |
| `KEEPER_INTERVAL_MS`    | `15000`               | keeper  |
| `KEEPER_MAX_BACKOFF_MS` | `300000`              | keeper  |
| `MUSIC_IDLE_TIMEOUT_MS` | `180000`              | bot     |
| `BOT_API_PORT`          | `1304`                | bot     |
