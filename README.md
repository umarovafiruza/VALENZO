# VALENZO — Erkaklar klassik kiyimlari onlayn do'koni

Erkaklar klassik kiyimi (kostyum, ko'ylak, trikotaj, ustki kiyim, aksessuar) sotadigan premium va minimalist onlayn do'kon sayti.

## Loyiha tuzilmasi
- `client/` — Foydalanuvchi interfeysi (HTML5, CSS3, Vanilla JavaScript ES modules)
- `server/` — Backend server (Node.js, Express, SQLite `better-sqlite3`, Zod, Helmet)
- `references/` — Dizayn referenslari
- `ProjectContex.md` — Loyiha konteksti va ma'lumotlar modeli
- `DizaynContext.md` — Dizayn tizimi va UI/UX qoidalari
- `V1plan.md` — Bosqichma-bosqich reja

## Ishga tushirish (Backend + Frontend)

1. `server` papkasiga o'tib, paketlarni o'rnating:
   ```bash
   cd server
   npm install
   ```
2. `.env.example` dan `.env` fayl yarating va kerakli qiymatlarni kiriting.
3. Ma'lumotlar bazasini to'ldiring (seed):
   ```bash
   npm run seed
   ```
4. Serverni ishga tushiring:
   ```bash
   npm start
   ```
5. Brauzerda **http://localhost:3000/** manzilini oching.
