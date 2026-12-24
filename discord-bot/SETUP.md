# Discord bot: setting it up

What the bot does is in [PLAN.md](PLAN.md). This is how to run it. The replies are tested on every change
(`tests/bot.spec.ts`); **signing in to Discord and running on a Raspberry Pi have not been tried yet.**

## Try it without Discord

From the project's main folder, once:

```
npm ci
npm ci --prefix discord-bot
npm run build --prefix discord-bot
```

Then ask it anything. It prints what it would post:

```
npm run try --prefix discord-bot -- bis fury warrior
npm run try --prefix discord-bot -- whodrops dragonspine
npm run try --prefix discord-bot -- loot prince
npm run try --prefix discord-bot -- farm mining 150
npm run try --prefix discord-bot -- attune karazhan
```

`/import` reads an export from a file here, since a terminal mangles its quotes. This one is a real character:

```
npm run try --prefix discord-bot -- import "@addon/verify/real-export.json"
```

## 1. Create the bot on Discord

1. Open <https://discord.com/developers/applications> and press **New Application**. Its name is the bot's name.
2. On **Bot**, press **Reset Token** and copy the token. Discord shows it once. Anyone who has it can
   act as the bot, so it goes in `.env` and nowhere else. The bot needs none of the "Privileged Gateway Intents".
3. On **General Information**, copy the **Application ID**, put it in this address, and open it to add the bot
   to your server:
   `https://discord.com/oauth2/authorize?client_id=APPLICATION_ID&scope=bot+applications.commands`

## 2. Run it

In `discord-bot/`, copy `.env.example` to `.env` and put the token after `DISCORD_TOKEN=`. `.env` is ignored
by git. Then:

```
npm start --prefix discord-bot
```

It says "is ready" with the number of commands. In Discord, type `/bis`. If the commands do not show, reload
Discord.

## 3. Keep it running on the Raspberry Pi

Needs Node 22 or later (`node -v`) and 64-bit Raspberry Pi OS. These files expect the project in
`~/project-defeat`:

```
git clone https://github.com/josephevenson08/project-defeat.git ~/project-defeat
sh ~/project-defeat/discord-bot/pi/update.sh
cp ~/project-defeat/discord-bot/.env.example ~/project-defeat/discord-bot/.env
nano ~/project-defeat/discord-bot/.env
```

With the token saved, start it now and on every boot, and check GitHub for updates every hour:

```
mkdir -p ~/.config/systemd/user
cp ~/project-defeat/discord-bot/pi/project-defeat-bot* ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now project-defeat-bot.service project-defeat-bot-update.timer
loginctl enable-linger "$USER"
```

- Is it running? `systemctl --user status project-defeat-bot`
- What has it said? `journalctl --user -u project-defeat-bot -n 50`
- Installed Node with nvm? systemd will not find it. Put the full path from `which node` in place of
  `/usr/bin/env node` in the service file, and add its folder to `PATH` for the update service.

Run one copy at a time: two with the same token both try to answer.
