# ProjectContex.md — Loyiha konteksti

> **Agent uchun:** Ishni boshlashdan oldin 3 ta faylni ham to'liq o'qi: `ProjectContex.md` (shu fayl), `DizaynContext.md`, `V1plan.md`. Foydalanuvchi bilan **o'zbek tilida** (lotin) gaplash. **Kod, o'zgaruvchi nomlari, class nomlari va kod izohlarini inglizcha** yoz.

---

## 1. Loyiha nima?

Erkaklar **klassik kiyimi** (kostyum, ko'ylak, trikotaj, ustki kiyim, aksessuar) sotadigan **premium va minimalist onlayn do'kon sayti**.

Sayt ikki qismdan iborat:
- **User (mijoz) tomoni:** mahsulotlarni ko'rish, tanlash, savat, buyurtma berish, shaxsiy hisob.
- **Admin paneli:** do'kon egasi mahsulotlar, kategoriyalar, buyurtmalar va mijozlarni boshqaradi.

**Brend nomi:** hali tanlanmagan. Hamma joyda `{{BRAND}}` o'zgaruvchisi ishlatiladi (`js/config.js` va `data-brand` atributlari). Referensdagi "VELMONT" nomini **ishlatma**.

---

## 2. Foydalanuvchi (loyiha egasi) haqida

- Ismi: **Bekzod**. O'zbekistonda, o'zbek tilida ishlaydi.
- **Saytlarni endigina o'rganayapti** (frontend yo'nalishida). Shuning uchun:
  - Har bosqichni **sodda tilda tushuntir**: nima qildik, nega shunday.
  - Murakkab texnologiyani sababsiz qo'shma.
  - Kodni tushunarli, izohli va tartibli yoz.
  - Bir vaqtda ko'p narsa qilma: **bosqichma-bosqich** ishla.
- **Dizaynga juda nozik didli.** Dizayn bir tomondan minimal, ikkinchi tomondan "dahshat" (esda qoladigan, qimmat ko'rinadigan) bo'lishi kerak. Batafsil: `DizaynContext.md`.
- Suhbat uslubi: **kam so'z, aniq gap.** Uzun nutq yozma. Savol bo'lsa, bittadan so'ra.

---

## 3. Maqsad va muvaffaqiyat mezoni

**Maqsad:** haqiqiy mijozlarga sotish mumkin bo'lgan, ishonchli va chiroyli do'kon.

**V1 muvaffaqiyati:**
1. Mijoz saytga kiradi, mahsulotni topadi, o'lcham/rang tanlaydi, savatga soladi va buyurtma beradi.
2. Admin tizimga kirib mahsulot qo'shadi/tahrirlaydi va kelgan buyurtmani ko'rib, holatini o'zgartiradi.
3. Sayt mobilda ham, kompyuterda ham kamchiliksiz va tez ishlaydi.
4. Dizayn `DizaynContext.md` dagi barcha qoidalarga mos.

---

## 4. Ochiq qarorlar (hali javob yo'q)

Foydalanuvchidan so'ralgan, lekin javob olinmagan masalalar. Javob kelguncha **standart taxmin** qo'llanadi, javob kelgach yangilanadi.

| # | Savol | Hozirgi standart taxmin |
|---|---|---|
| 1 | Do'kon haqiqiy mijozlarga sotadimi yoki o'quv loyihasimi? | Haqiqiy sotuvga mo'ljal bilan quriladi |
| 2 | Onlayn to'lov kerakmi? | **V1'da yo'q.** To'lov: yetkazib berilganda naqd yoki karta. Payme/Click/Uzum V2'da |
| 3 | Valyuta | O'zbek so'mi (UZS), format: `1 290 000 soʻm`. Config'da o'zgartiriladi |
| 4 | Brend nomi va logotip | **VALENZO** (tasdiqlandi) |
| 5 | Sayt tillari | V1: faqat o'zbek (lotin). Keyin ruscha/inglizcha qo'shish mumkin |
| 6 | Yetkazib berish | Dastlab bitta oddiy qoida (shahar bo'yicha narx), admin sozlamasida |
| 7 | Mahsulot rasmlari | Foydalanuvchi beradi; hozircha plaseholder |
| 8 | Domen va hosting | Keyinroq (12-bosqich) |
| 9 | Aloqa va ijtimoiy tarmoqlar | Telefon: `+998 90 331 02 39`, Telegram: `@ergashaliyev24`, Instagram: `@wesdnx` (Facebook yo'q) |

> Agent: bu jadvaldagi qarorlarni o'zing "hal qilib yuborma". Kerak bo'lganda foydalanuvchidan so'ra.

---

## 5. Foydalanuvchi sahifalari (User tomoni)

| Sahifa | Yo'l | Mazmuni |
|---|---|---|
| Bosh sahifa | `/` | Hero, kategoriyalar, bestseller, hunarmandchilik, journal, newsletter |
| Katalog | `/shop` | Barcha mahsulotlar, filtr (kategoriya, o'lcham, rang, narx), saralash |
| Kategoriya | `/shop/:category` | Kategoriya bo'yicha ro'yxat |
| Mahsulot | `/product/:slug` | Galereya, nom, narx, rang, o'lcham, tavsif, o'lchamlar jadvali, "Savatga solish", o'xshash mahsulotlar |
| Qidiruv | `/search` | Nom bo'yicha qidiruv natijalari |
| Savat | `/cart` | Mahsulotlar, miqdor, jami (shuningdek yon panel/drawer) |
| Rasmiylashtirish | `/checkout` | Ism, telefon, manzil, izoh, to'lov usuli, buyurtma xulosasi |
| Buyurtma qabul qilindi | `/order/success` | Buyurtma raqami va keyingi qadamlar |
| Kirish / Ro'yxatdan o'tish | `/login`, `/register` | Email yoki telefon + parol |
| Hisob | `/account` | Profil, manzillar, parolni o'zgartirish |
| Buyurtmalarim | `/account/orders`, `/account/orders/:id` | Tarix va holat |
| Biz haqimizda | `/about` | Hikoya, yondashuv |
| Aloqa | `/contact` | Telefon, manzil, ijtimoiy tarmoqlar, xabar formasi |
| Yetkazib berish va qaytarish | `/shipping` | Qoidalar |
| O'lchamlar jadvali | `/size-guide` | Kostyum, ko'ylak, trikotaj o'lchamlari |
| Jurnal | `/journal` | Maqolalar ro'yxati (V1'da statik, 3-5 maqola) |
| Maxfiylik, Shartlar | `/privacy`, `/terms` | Huquqiy matnlar |
| 404 | `*` | Dizaynga mos xato sahifasi |

**Mijoz buyurtmani ro'yxatdan o'tmasdan ham berishi mumkin (guest checkout).** Ro'yxatdan o'tish ixtiyoriy.

---

## 6. Admin paneli

Yo'l: `/admin`. Faqat `role = admin` foydalanuvchi kiradi. **Tekshiruv serverda bo'ladi** (frontendda yashirish yetarli emas).

| Bo'lim | Yo'l | Imkoniyatlar |
|---|---|---|
| Kirish | `/admin/login` | Email + parol |
| Dashboard | `/admin` | Bugungi/haftalik buyurtmalar soni, tushum, yangi buyurtmalar, kam qolgan mahsulotlar |
| Mahsulotlar | `/admin/products` | Ro'yxat, qidiruv, faol/nofaol, qo'shish, tahrirlash, o'chirish |
| Mahsulot formasi | `/admin/products/new`, `/:id/edit` | Nom, slug, tavsif, kategoriya, narx, rasmlar (yuklash), variantlar (o'lcham × rang × zaxira), yorliq (Yangi/Bestseller), faol/nofaol |
| Kategoriyalar | `/admin/categories` | CRUD, tartib |
| Buyurtmalar | `/admin/orders`, `/admin/orders/:id` | Ro'yxat, filtr (holat/sana), tafsilot, holatni o'zgartirish, ichki izoh |
| Mijozlar | `/admin/customers` | Ro'yxat va buyurtmalar tarixi (faqat ko'rish) |
| Sozlamalar | `/admin/settings` | Do'kon nomi, aloqa, yetkazib berish narxi, valyuta |

**V1'da yo'q (V2 ro'yxatida):** bosh sahifa kontentini admindan boshqarish, promokodlar, sharhlar, ko'p adminli rollar, hisobotlar eksporti.

---

## 7. Ma'lumotlar modeli (rejalashtirilgan)

```
User        id, name, email, phone, password_hash, role (customer|admin), created_at
Address     id, user_id, label, city, street, details, phone
Category    id, slug, name, description, image, sort_order
Product     id, slug, name, description, category_id, price, compare_price?, badge?,
            is_active, created_at
ProductImage id, product_id, url, alt, sort_order
Variant     id, product_id, size, color_name, color_hex, sku, stock
Order       id, number, user_id?, customer_name, phone, email?, address, note,
            status (new|processing|shipped|delivered|cancelled),
            payment_method (cod|card_on_delivery), subtotal, shipping, total,
            created_at
OrderItem   id, order_id, product_id, variant_id, name_snapshot, size, color,
            unit_price, qty
Setting     key, value
```

Muhim: buyurtma qilingan paytdagi nom va narx `OrderItem` ichida **nusxalanadi** (keyin mahsulot narxi o'zgarsa ham eski buyurtma buzilmasligi uchun).

---

## 8. Texnologiyalar (qaror)

Foydalanuvchi o'rganayotgani uchun **oddiy va tushunarli** stek tanlangan:

**Frontend (1-7 bosqichlar):**
- HTML5, CSS3 (CSS variables), **vanilla JavaScript (ES modules)**. Framework yo'q.
- Ko'p sahifali sayt (MPA). Sahifalar alohida `.html` fayl.
- Ma'lumot dastlab `data/products.json` dan olinadi; savat va buyurtma `localStorage` da.
- **Muhim arxitektura qoidasi:** barcha ma'lumot so'rovlari bitta `js/api.js` moduli orqali o'tadi. Keyin backend ulanganda faqat shu fayl o'zgaradi, sahifalar emas.

**Backend (8-bosqichdan):**
- **Node.js + Express**
- **SQLite** (`better-sqlite3`), keyin kerak bo'lsa PostgreSQL ga o'tish mumkin
- Autentifikatsiya: `bcrypt` (parol hash) + **httpOnly cookie** bilan sessiya yoki JWT
- Rasm yuklash: `multer` (hajm va turini cheklash), keyin WebP ga o'tkazish (`sharp`)
- Validatsiya: `zod` yoki shunga o'xshash

**Asboblar:** Git (har bosqich oxirida commit), Antigravity (asosiy ish muhiti).

> Agent: stekni foydalanuvchi so'ramasdan o'zgartirma. Boshqa variant taklif qilsang, sababini bir-ikki jumlada tushuntir va tasdiq kut.

---

## 9. Papka tuzilmasi

```
/project-root
├── ProjectContex.md
├── DizaynContext.md
├── V1plan.md
├── references/              # dizayn referenslari (home-reference.png)
├── client/
│   ├── index.html
│   ├── shop.html
│   ├── product.html
│   ├── cart.html
│   ├── checkout.html
│   ├── account/
│   ├── pages/               # about, contact, shipping, size-guide, 404, journal
│   ├── admin/               # admin sahifalari (8-11 bosqichlar)
│   ├── css/
│   │   ├── tokens.css
│   │   ├── base.css
│   │   ├── layout.css
│   │   ├── components/
│   │   └── pages/
│   ├── js/
│   │   ├── config.js        # BRAND, valyuta, yo'llar
│   │   ├── api.js           # barcha ma'lumot so'rovlari shu yerda
│   │   ├── cart.js
│   │   ├── ui/              # header, drawer, animatsiyalar
│   │   └── pages/
│   ├── data/products.json
│   └── assets/{images,fonts}
└── server/                  # 8-bosqichdan
    ├── src/{routes,controllers,middleware,db,utils}
    ├── uploads/
    └── .env.example
```

---

## 10. Xavfsizlik talablari (backend bosqichida majburiy)

- Parollar faqat `bcrypt` bilan hash qilinadi, hech qachon ochiq saqlanmaydi.
- Admin marshrutlari server tomonida `role` tekshiruvi bilan himoyalanadi.
- **Narx va jami summa faqat serverda hisoblanadi.** Mijozdan kelgan narxga ishonma.
- Barcha kirish ma'lumotlari validatsiya qilinadi; SQL so'rovlar parametrlashtirilgan (SQL injection yo'q).
- Kirish urinishlariga cheklov (rate limit).
- Cookie: `httpOnly`, `secure` (productionda), `sameSite`.
- Fayl yuklash: faqat rasm turlari, hajm limiti, tasodifiy fayl nomi.
- Sirlar (`.env`) Git'ga **kiritilmaydi**. `.env.example` bo'ladi.
- Xato xabarlarida ichki ma'lumot (stack trace) mijozga ko'rsatilmaydi.
- Shaxsiy ma'lumot (telefon, manzil) minimal saqlanadi.

---

## 11. Ishlash qoidalari (agent uchun)

1. **Bosqichma-bosqich.** `V1plan.md` tartibiga rioya qil. Keyingi bosqichga **foydalanuvchi tasdig'idan keyin** o't.
2. Har bosqich oxirida qisqa o'zbekcha hisobot: nima qilindi, qanday tekshirish, nima qoldi.
3. Foydalanuvchi so'ramagan funksiya qo'shma. Ortiqcha murakkablik yo'q.
4. Dizayn qarorlari faqat `DizaynContext.md` ga tayanadi.
5. Kod toza, izohli (inglizcha), nomlari aniq, takrorlanmaydi (DRY).
6. Har bosqichdan keyin sayt **ishlaydigan holatda** bo'lsin. Yarim buzilgan holatda qoldirma.
7. Matnlar o'zbek lotin alifbosida, to'g'ri `ʻ` bilan; haqiqiy, mazmunli matn yoz (lorem ipsum yo'q).
8. Noaniqlik bo'lsa, taxmin qilib ketma, bitta aniq savol ber.
9. Foydalanuvchi kod yozishni o'rganayotgani uchun: yangi tushuncha chiqsa (masalan, `localStorage`, `fetch`, `middleware`), 2-3 jumlada tushuntir.
10. Har muhim bosqich tugagach Git commit tavsiya qil.

---

## 12. Keyinga qoldirilgan g'oyalar (V2)

- Onlayn to'lov: Payme, Click, Uzum
- Telegram bot orqali yangi buyurtma xabari (adminga)
- Ruscha va inglizcha til
- Sevimlilar (wishlist), sharhlar, promokodlar
- Journalni admindan boshqarish
- Email/SMS bildirishnomalar
- Analitika, hisobotlar
- Bosh sahifa bannerlarini admindan boshqarish
