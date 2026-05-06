# 🐹 Hamster Criminal

Telegram Mini App в духе Hamster Kombat: тапаешь хомяка-преступника, копишь монеты, нанимаешь команду, получаешь пассивный доход.

## Что внутри

- `apps/frontend` — Telegram Mini App: React + TypeScript + Vite + Zustand
- `apps/backend` — Fastify + Prisma (SQLite) + zod, валидирует Telegram `initData` через HMAC по `BOT_TOKEN`
- `apps/bot` — Telegram-бот на [grammy](https://grammy.dev/), ставит кнопку меню = Mini App
- `packages/shared` — общие типы и игровая экономика (каталог апгрейдов, формулы)

## Игровые механики (MVP)

- Тап-кликер с энергией (1 ед/сек регена), оптимистичный UI, флаш батчей на сервер
- Каталог апгрейдов («Дела», «Инструменты», «Команда», «Активы») — каждый апгрейд качается бесконечно, цена и прирост дохода в час растут геометрически
- Пассивный доход (`profitPerHour`) копится на сервере; при возвращении начисляется накопленное за оффлайн (cap 3 часа)
- Ежедневный бонус со streak-ом (множитель ×1.25 за день, cap 10)
- Авторизация через Telegram WebApp `initData` (HMAC-SHA256), серверная валидация тапов и баланса энергии

## Как запустить локально

```bash
pnpm install
pnpm --filter @hamster/shared run build
pnpm --filter @hamster/backend exec prisma migrate dev --name init

# в одном терминале — бэкенд
cd apps/backend
cp .env.example .env  # выставь TELEGRAM_BOT_TOKEN и при необходимости ALLOW_UNSAFE_INIT_DATA=true
pnpm dev

# в другом — фронт
cd apps/frontend
cp .env.example .env  # VITE_API_BASE=http://localhost:8080/api
pnpm dev
```

Открой `http://localhost:5173/?dev_user=42&dev_name=Test` — это локальный режим без Telegram, бэкенд должен быть запущен с `ALLOW_UNSAFE_INIT_DATA=true`.

## Деплой

- **Бэкенд**: `Dockerfile` + `fly.toml` в корне — `fly launch` на Fly.io. Использует SQLite на персистентном volume.
- **Фронт**: статическая сборка `apps/frontend/dist` — раскатывается на любой статический хостинг (devinapps, Netlify, Cloudflare Pages, GitHub Pages).
- **Бот**: запускается в той же Fly-машине, что и API (отдельный процесс из `[processes]` секции).

После деплоя:

1. Получи публичный HTTPS URL фронта (например, `https://hamster-criminal.devinapps.com`)
2. Установи переменные на бэкенде: `TELEGRAM_BOT_TOKEN`, `WEB_APP_URL=<URL фронта>`
3. Бот при старте сам пропишет Mini App в menu_button и команды

## Команды monorepo

```bash
pnpm -r run typecheck   # tsc по всем пакетам
pnpm -r run build       # собрать всё в правильном топологическом порядке
pnpm -r run lint        # = typecheck (для MVP)
```

## Лицензия

MIT — см. [LICENSE](./LICENSE).
