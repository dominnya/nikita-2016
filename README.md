# Никита 2016

![Preview banner](public/preview-banner.png)

## О боте

Никита 2016 - прообраз малолетнего школьника в виде бота с музыкой, часами в войсе, казиком, автомодерацией и журналом аудита для дискорд-сервера "говорим 2".

Монорепа на Bun + Turborepo:

- `apps/backend` - REST API и Postgres (Fastify, storona, arktype). Документация API на `/docs`.
- `apps/discord` - сам бот (discord.js, lavalink-client).
- `apps/keeper` - держит бота в `VOICE_CHANNEL_ID`, подробности в [docs/voice-keeper.md](docs/voice-keeper.md).
- `lavalink/` - Lavalink 4 с плагинами YouTube, LavaSrc и LavaLyrics.

## Команды

Ответ на команду видит только тот, кто ее вызвал.

### Музыка

`/play`, `/pause`, `/resume`, `/stop`, `/skip`, `/previous`, `/replay`, `/seek`, `/volume`, `/queue`, `/nowplaying`, `/shuffle`, `/remove`, `/move`, `/clear`, `/loop`, `/autoplay`, `/filter`, `/lyrics`, `/join`, `/leave`

Работают, только если ты в одном канале с ботом.

### Часы в войсе

`/profile` - сколько часов ты провел в войсе и место в топе сервера.

### Казино

`/slots`, `/coinflip`, `/wheel`, `/crash`, `/balance`

Деньги ненастоящие: 10 000 на старте и 10 за каждую минуту в войсе, купить или вывести их нельзя. Отдача у игр 98-99%, исход решает backend. Если задан `CASINO_CATEGORY_ID`, игры идут в личной комнате игрока, которая удаляется после 30 минут тишины.

## Автомодерация

- флуд (больше 6 сообщений за 5 секунд) или 5+ упоминаний в одном сообщении: сообщение удаляется, автору тайм-аут на 10 минут;
- инвайты на другие сервера удаляются;
- 10 заходов за минуту - предупреждение о рейде в журнал;
- аккаунты младше 7 дней помечаются в журнале.

Ботов и всех, у кого есть право Manage Messages, автомод не трогает.

## Журнал аудита

Если указать `AUDIT_LOG_CHANNEL_ID`, бот пишет туда действия автомода, копию журнала аудита Discord, заходы и выходы, правки и удаления сообщений, войс и все использованные команды. Никого не пингует.

## Настройка в Discord

В Developer Portal включи интенты Server Members и Message Content, иначе бот не залогинится. Права: View Audit Log, Moderate Members, Manage Messages, Manage Channels, Send Messages, Embed Links (или просто Administrator). Роль бота должна стоять выше ролей тех, кому он выдает тайм-аут.

## Запуск

```bash
bun install
cp .env.example .env   # BOT_TOKEN и VOICE_CHANNEL_ID
docker compose up -d postgres lavalink
bun run dev
```

Перед коммитом: `bun run fmt`, `bun run lint`, `bun run types`, `bun run test`. Миграции применяются при старте backend.

## Деплой

Пуш в `master` запускает CI: проверки, сборка двух образов в DockerHub (`<user>/nikita-2016:latest` и `:lavalink-latest`), деплой по SSH через `docker compose up -d`.

Секреты GitHub: `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`, `SSH_HOST`, `SSH_PORT` (по умолчанию 22), `SSH_USER`, `SSH_PRIVATE_KEY_B64` (`base64 -w0 deploy_key`), `SSH_KNOWN_HOSTS` (`ssh-keyscan -p <port> <host>`), `DEPLOY_PATH` (папка с `.env` на сервере).

На сервере нужен Docker с compose и `.env` в `DEPLOY_PATH` по образцу `.env.example`. Чтобы запускать compose руками, добавь туда `IMAGE_LATEST` и `LAVALINK_IMAGE_LATEST`. Lavalink ест около 1 ГБ памяти. С серверных IP YouTube отвечает "This video requires login", поэтому там нужен вход: поставь `YOUTUBE_OAUTH_ENABLED=true`, подтверди код из логов Lavalink на google.com/device (лучше с запасного Google-аккаунта) и сохрани выданный refresh token в `YOUTUBE_REFRESH_TOKEN`.

---

Иконки Valorant взяты с [valorant-api.com](https://valorant-api.com), шрифт Russo One (OFL).

> Nikita 2016 was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.
