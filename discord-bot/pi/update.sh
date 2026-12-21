#!/bin/sh
# Pulls the latest Project Defeat, rebuilds the bot and restarts it, only when something changed.
# Run by project-defeat-bot-update.timer every hour, and by hand for the first build.
set -eu
cd "$(dirname "$0")/../.."
git pull --ff-only --quiet
commit=$(git rev-parse HEAD)
built=discord-bot/dist/commit
# Written last, so a build that failed is tried again next time.
if [ -f "$built" ] && [ "$(cat "$built")" = "$commit" ]; then exit 0; fi

npm ci --no-audit --no-fund
npm ci --no-audit --no-fund --prefix discord-bot
npm run build --prefix discord-bot
echo "$commit" > "$built"
# Not installed yet on the very first run.
if systemctl --user cat project-defeat-bot.service >/dev/null 2>&1; then
  systemctl --user restart project-defeat-bot.service
fi
