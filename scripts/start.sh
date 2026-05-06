#!/bin/sh
set -eu

cd /app

# 1) Применяем миграции БД (sqlite на volume).
echo "[start] applying prisma migrations..."
cd /app/apps/backend
node ../../node_modules/prisma/build/index.js migrate deploy || {
  echo "[start] prisma migrate deploy failed; trying db push as fallback"
  node ../../node_modules/prisma/build/index.js db push --skip-generate
}
cd /app

# 2) Запускаем бэкенд (HTTP API) и бот (long polling) параллельно.
echo "[start] starting api + bot..."
node apps/backend/dist/server.js &
API_PID=$!

if [ -n "${WEB_APP_URL:-}" ]; then
  node apps/bot/dist/index.js &
  BOT_PID=$!
else
  echo "[start] WEB_APP_URL not set — skipping bot"
  BOT_PID=""
fi

term() {
  echo "[start] received signal, stopping..."
  if [ -n "$API_PID" ]; then kill -TERM "$API_PID" 2>/dev/null || true; fi
  if [ -n "$BOT_PID" ]; then kill -TERM "$BOT_PID" 2>/dev/null || true; fi
}
trap term TERM INT

wait -n "$API_PID" ${BOT_PID:+$BOT_PID}
EXIT_CODE=$?
echo "[start] one of the processes exited with $EXIT_CODE"
term
exit $EXIT_CODE
