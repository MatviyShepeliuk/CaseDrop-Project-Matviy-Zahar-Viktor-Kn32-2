# CS2 CASE DROP — симулятор кейсів Counter-Strike 2

Повноцінний вебсайт на **React + Node.js (Express)**: 62 кейси (42 офіційні CS2 + 20 авторських),
2246 справжніх скінів із картинками Steam, демо-рахунок **10 000 ₴**, рулетка x1–x5, битви кейсів
з ботами, апгрейд, контракти обміну, бонусне колесо, 35 рангів, рейтинг гравців, live-стрічка дропів.

> Навчальний проєкт. Реальні гроші не використовуються, скіни не виводяться.

## Технології

| Частина | Що використано |
|---|---|
| Frontend | React 18, React Router 6, Vite 5, чистий CSS, Web Audio API, Canvas |
| Backend | Node.js 18+, Express 4, REST API, Server-Sent Events (live-стрічка) |
| Дані | Відкритий API [ByMykel/CSGO-API](https://github.com/ByMykel/CSGO-API), картинки зі Steam CDN |
| Безпека | Паролі — `scrypt` + сіль, токени сесій, уся логіка шансів і грошей на сервері |
| Хостинг | Render.com (один Web Service віддає і сайт, і API) |

## Структура

```
cs2-case-drop/
├── package.json          ← команди для всього проєкту (build / start)
├── render.yaml           ← налаштування хостингу Render
├── client/               ← React-сайт (Студенти 1 і 2)
│   ├── index.html
│   ├── public/cases/     ← сюди класти обкладинки авторських кейсів (<id>.png)
│   └── src/
│       ├── main.jsx, App.jsx, store.jsx, utils.js, api.js
│       ├── components/   ← шапка, live-стрічка, картки, модальні вікна
│       ├── pages/        ← сторінки сайту
│       ├── game/         ← рулетка, звуки, ефекти, вікно виграшу
│       └── styles/       ← global.css, game.css
└── server/               ← Node.js API (Студент 3)
    ├── src/index.js      ← запуск Express
    ├── src/auth.js       ← реєстрація, вхід, гості
    ├── src/db.js         ← файлова БД (data/db.json)
    ├── src/economy.js    ← ціни, float, шанси, генератор випадкових чисел
    ├── src/catalog.js    ← завантаження каталогу кейсів
    ├── src/ranks.js      ← 35 рангів
    ├── src/live.js       ← live-стрічка (SSE) + боти
    ├── src/routes/       ← game.js (ігрові дії), public.js (каталог, рейтинг)
    ├── scripts/build-catalog.js ← генерує data/catalog.json
    └── data/catalog.json
```

## Запуск на своєму комп’ютері

Потрібен [Node.js 18+](https://nodejs.org).

```bash
npm run build      # встановлює залежності й збирає React-клієнт
npm start          # запускає сервер → http://localhost:3000
```

Режим розробки (зміни видно одразу):

```bash
npm run dev:server     # термінал 1 — API на порту 3000
npm run dev:client     # термінал 2 — сайт на http://localhost:5173
```

## Публікація в інтернеті (Render.com, безкоштовно)

1. Створіть репозиторій на GitHub і завантажте туди всю папку `cs2-case-drop`
   (через GitHub Desktop або сайт: **Add file → Upload files**).
2. Зареєструйтесь на <https://render.com> через GitHub.
3. **New → Web Service** → оберіть репозиторій.
4. Налаштування:
   - **Runtime:** Node
   - **Build Command:** `npm run build`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
5. **Create Web Service** → через 2–4 хвилини сайт буде доступний за адресою
   `https://<назва>.onrender.com`.

(Або **New → Blueprint** — Render сам прочитає `render.yaml`.)

**Важливо про безкоштовний тариф:** після 15 хв без відвідувачів сервер «засинає», і перше
відкриття сайту триває ~50 секунд. Файлова БД на безкоштовному тарифі очищується при
перезапуску — для навчального проєкту це нормально (гравці просто отримують нові демо-акаунти).
Перед захистом відкрийте сайт за хвилину до показу, щоб він «прокинувся».

## API (коротко)

| Метод | Адреса | Опис |
|---|---|---|
| GET | `/api/catalog` | усі кейси та скіни |
| GET | `/api/config` | ранги, налаштування бонусу й апгрейду |
| POST | `/api/auth/guest` | створити гостя (10 000 ₴) |
| POST | `/api/auth/register` / `login` / `logout` | акаунт |
| GET | `/api/auth/me` | поточний гравець |
| POST | `/api/cases/:id/open` | відкрити 1–5 кейсів |
| POST | `/api/inventory/sell` | продати предмети |
| POST | `/api/upgrade` | апгрейд |
| POST | `/api/contract` | контракт 10 → 1 |
| POST | `/api/battle` | битва кейсів |
| POST | `/api/bonus` / `reset` | бонус / скидання рахунку |
| GET | `/api/leaderboard`, `/api/stats`, `/api/live`, `/api/live/stream` | рейтинг, статистика, live-стрічка |

## Обкладинки авторських кейсів

Покладіть PNG-файли в `client/public/cases/` з назвами з файлу `NANO_BANANA_PROMPTS.md`
(наприклад `dragon-fire.png`) і перезберіть проєкт. Поки картинки немає, сайт автоматично
збирає обкладинку з трьох найдорожчих скінів кейса.

## Оновлення каталогу скінів

```bash
cd server
npm run catalog    # завантажує свіжі дані ByMykel/CSGO-API і перераховує ціни
```

---
Counter-Strike 2 і зображення предметів належать Valve Corporation. Проєкт не пов’язаний із Valve.
