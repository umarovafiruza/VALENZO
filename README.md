# VALENZO — Erkaklar klassik kiyimlari onlayn doʻkoni

Erkaklar klassik kiyimi (kostyum, koʻylak, trikotaj, ustki kiyim, aksessuar) sotadigan premium va minimalist onlayn doʻkon sayti.

## Loyiha tuzilmasi
- `client/` — Foydalanuvchi va admin interfeysi (HTML5, CSS3, Vanilla JavaScript ES modules)
- `server/` — Backend server (Node.js, Express, SQLite `better-sqlite3`, Zod, Helmet, Bcrypt, Multer, Sharp)
- `references/` — Dizayn referenslari
- `ProjectContex.md` — Loyiha konteksti va maʼlumotlar modeli
- `DizaynContext.md` — Dizayn tizimi va UI/UX qoidalari
- `V1plan.md` — Bosqichma-bosqich reja

## Mahalliy ishga tushirish (Localhost)

1. `server` papkasiga oʻtib, paketlarni oʻrnating:
   ```bash
   cd server
   npm install
   ```
2. `.env.example` dan `.env` fayl yarating va qiymatlarni kiriting.
3. Maʼlumotlar bazasini toʻldiring (seed):
   ```bash
   npm run seed
   ```
4. Serverni ishga tushiring:
   ```bash
   npm start
   ```
5. Brauzerda oching:
   - Doʻkon: **http://localhost:3000/**
   - Admin panel: **http://localhost:3000/admin/login**

## Zaxira nusxa (Backup)
SQLite bazasidan xavfsiz nusxa olish uchun (`server/backups/` papkasiga saqlanadi):
```bash
cd server
npm run backup
```

## Production (Internetga chiqarish) roʻyxati
- `.env` da `NODE_ENV=production` oʻrnating (`secure` cookie va `trust proxy` faollashadi).
- `SESSION_SECRET` ga kamida 32 belgili tasodifiy matn yozing.
- `ADMIN_PASSWORD` ni kuchli parolga almashtiring.
- `CLIENT_ORIGIN` ga faqat oʻz domeningizni yozing (masalan, `https://valenzo.uz`).
- Hosting: VPS (Ubuntu + PM2 + Nginx + Certbot HTTPS) yoki Render/Railway (doimiy disk bilan `server/data` va `server/uploads` uchun).
- Tekshiruv: favicon (`/assets/images/favicon.svg`), `sitemap.xml`, `robots.txt`, `404.html`, aloqa va maxfiylik sahifalari mavjud.
