# V1plan.md — Bosqichma-bosqich reja (V1)

> **Agent uchun:** Avval `ProjectContex.md` va `DizaynContext.md` ni o'qi. Bu reja bo'yicha **bitta bosqich = bitta ish sessiyasi**. Har bosqich oxirida to'xta, o'zbekcha qisqa hisobot ber va foydalanuvchi tasdig'ini kut. Tasdiqsiz keyingi bosqichga o'tma.
> Foydalanuvchi o'rganuvchi: yangi tushunchalarni 2-3 jumlada tushuntir.

**Bosqichlar xaritasi**

| # | Bosqich | Natija |
|---|---|---|
| 0 | Tayyorgarlik | Papkalar, Git, qarorlar |
| 1 | Dizayn tizimi | Tokenlar, asos CSS, umumiy komponentlar, style guide |
| 2 | Bosh sahifa | To'liq, responsiv, statik |
| 3 | Katalog va mahsulot | JSON ma'lumot bilan ishlaydigan ro'yxat va mahsulot sahifasi |
| 4 | Savat | `localStorage` savat + yon panel |
| 5 | Buyurtma | Checkout va buyurtma qabul qilindi sahifasi |
| 6 | Qo'shimcha sahifalar | About, Contact, Shipping, Size guide, Journal, 404 |
| 7 | Animatsiya va sayqal | Harakat, tezlik, a11y, SEO |
| 8 | Backend asosi | Server, baza, API, `api.js` ni ulash |
| 9 | Autentifikatsiya va hisob | Ro'yxatdan o'tish, kirish, profil |
| 10 | Haqiqiy buyurtmalar | Server tomonidagi buyurtma, tarix |
| 11 | Admin paneli | Dashboard, mahsulotlar, kategoriyalar, buyurtmalar |
| 12 | Sinov va ishga tushirish | QA, xavfsizlik, deploy |

**Chegara:** 1-7 bosqichlar = ishlaydigan frontend (backendsiz). 8-12 = haqiqiy do'kon.

---

## 0-bosqich. Tayyorgarlik

**Maqsad:** poydevor va qarorlar.

**Vazifalar**
1. `ProjectContex.md` 4-bo'limdagi ochiq qarorlarni foydalanuvchi bilan ko'rib chiq (brend nomi, valyuta, to'lov, rasmlar). Javob bo'lmasa, standart taxminni yoz.
2. `ProjectContex.md` 9-bo'limdagi papka tuzilmasini yarat (bo'sh papkalar, `.gitkeep`).
3. Referens rasmini `references/home-reference.png` ga joylashtirishni foydalanuvchiga eslat.
4. `git init`, `.gitignore` (`node_modules`, `.env`, `uploads`, `.DS_Store`), birinchi commit.
5. `js/config.js`: `BRAND`, `CURRENCY`, `LOCALE`, `SHIPPING_FLAT` (vaqtincha).
6. `README.md`: loyiha nima, qanday ochish (oddiy `Live Server` yoki `npx serve client`).
7. Plaseholder rasmlar strategiyasini belgila (`DizaynContext.md` 6-bo'lim).

**Tayyor bo'lish mezoni**
- [ ] Papkalar va Git tayyor.
- [ ] `config.js` bor, brend nomi bitta joydan o'zgaradi.
- [ ] Foydalanuvchi ochiq qarorlarni ko'rib chiqdi.

---

## 1-bosqich. Dizayn tizimi

**Maqsad:** keyingi hamma sahifa tayanadigan dizayn poydevori.

**Vazifalar**
1. `css/tokens.css`: `DizaynContext.md` 3-bo'limdagi barcha tokenlar (ranglar, shriftlar, shkala, oraliqlar, easing).
2. `css/base.css`: reset, `body` uslubi, tipografik shkala (Display, H2, H3, Body, Eyebrow), havola va focus uslublari, `prefers-reduced-motion`.
3. `css/layout.css`: konteyner, 12 ustunli setka yordamchilari, bo'lim oraliqlari.
4. Shriftlarni ulash (Cormorant Garamond, Inter), `ʻ` belgisi testi.
5. Komponentlar (alohida `css/components/*.css`): header (desktop + mobil menyu), footer, tugmalar (3 tur), matnli havola, forma maydonlari, mahsulot plitkasi, yorliq (badge), rang nuqtalari.
6. Header/footer'ni qayta ishlatish usuli: oddiy `js/ui/layout.js` (HTML qismlarini sahifalarga joylashtiradi) yoki har sahifada takror. Soddasini tanla va foydalanuvchiga tushuntir.
7. `styleguide.html`: barcha komponentlar va tipografiya bitta sahifada (ichki ishlatish uchun).

**Tayyor bo'lish mezoni**
- [ ] Style guide sahifasi `DizaynContext.md` ga to'liq mos.
- [ ] Hech qayerda hex-kod to'g'ridan-to'g'ri yozilmagan (hammasi tokenlardan).
- [ ] Soya, radius, gradient, emoji yo'q.
- [ ] Mobil menyu ishlaydi, klaviatura bilan boshqariladi.
- [ ] Foydalanuvchi style guide'ni tasdiqladi.

---

## 2-bosqich. Bosh sahifa

**Maqsad:** referens darajasidagi bosh sahifa (statik, responsiv).

**Vazifalar** (tuzilma: `DizaynContext.md` 5-bo'lim)
1. Hero (eyebrow, H1, paragraf, tugma, vertikal shior). Mobil variantda markazlashgan.
2. Kategoriyalar (3 plitka).
3. Bestseller (4 plitka, yorliq, rang nuqtalari). Hozircha qo'lda yozilgan HTML.
4. Hunarmandchilik banneri.
5. Journal triptixi (4px oraliq).
6. Newsletter (zaytun fon). Forma hozircha faqat tekshiruv + "Rahmat" holati, saqlash yo'q.
7. Footer.
8. Rasm plaseholderlari yoki foydalanuvchi bergan rasmlar; `width/height`, `loading`, `alt`.
9. Responsivlik: 360 / 768 / 1280 / 1920.

**Tayyor bo'lish mezoni**
- [ ] Barcha 7 bo'lim bor, referens tuzilmasiga mos, lekin nusxa emas.
- [ ] Gorizontal scroll yo'q, layout shift yo'q.
- [ ] Lighthouse: Performance ≥ 85, Accessibility ≥ 95 (animatsiyadan oldin).
- [ ] Foydalanuvchi vizual tasdiqladi.

---

## 3-bosqich. Katalog va mahsulot sahifasi

**Maqsad:** ma'lumotga asoslangan do'kon ko'rinishi.

**Vazifalar**
1. `data/products.json`: kamida 16-20 mahsulot (kostyum, ko'ylak, trikotaj, ustki kiyim, aksessuar), har birida `id, slug, name, description, category, price, badge, images[], variants[{size,color_name,color_hex,stock}]`. Haqiqiy, mazmunli o'zbekcha tavsiflar.
2. `js/api.js`: `getProducts(params)`, `getProductBySlug(slug)`, `getCategories()`. Hozircha JSON'dan o'qiydi, imzosi keyin serverga mos.
3. **Katalog** (`shop.html`): setka, kategoriya filtri, o'lcham/rang/narx filtri, saralash (yangi, narx ↑↓), natijalar soni, bo'sh holat, skelet yuklanish holati. Filtrlar URL parametrlarida (`?category=suits&sort=price-asc`).
4. **Mahsulot sahifasi** (`product.html?slug=...`): galereya (kichik rasmlar + katta), nom, narx, rang tanlash, o'lcham tanlash (tugagan o'lchamlar o'chiq), tavsif, "Material va parvarish", o'lchamlar jadvali havolasi, "Savatga solish" (hozircha tanlovni tekshiradi), o'xshash mahsulotlar.
5. Mobilda sticky "Savatga solish" paneli.
6. Qidiruv (nom bo'yicha), `search.html` yoki header ichida.
7. SEO: har sahifaga `title`, `meta description`.

**Tayyor bo'lish mezoni**
- [ ] Filtr va saralash xatosiz ishlaydi, URL orqali ulashish mumkin.
- [ ] O'lcham tanlanmasa tugma faol emas va sababi aytiladi.
- [ ] Bosh sahifadagi bestseller endi JSON'dan chiziladi.
- [ ] Barcha ma'lumot `api.js` orqali olinadi (sahifalar JSON'ni to'g'ridan-to'g'ri o'qimaydi).

---

## 4-bosqich. Savat

**Maqsad:** ishlaydigan savat.

**Vazifalar**
1. `js/cart.js`: `addItem`, `removeItem`, `updateQty`, `clear`, `getTotals`, `localStorage` bilan saqlash, o'zgarish hodisasi (`cart:changed`).
2. Savat qatori kaliti: `productId + size + color`. Bir xil variant qo'shilsa, miqdor oshadi.
3. Zaxiradan ortiq miqdorga yo'l qo'yma.
4. Header'dagi "Savat (n)" hisoblagichi har sahifada yangilanadi.
5. Savat paneli (drawer): `DizaynContext.md` 4.5. Savatga solinganda ochiladi.
6. `cart.html`: to'liq savat sahifasi.
7. Bo'sh savat holati.
8. Narx formati yordamchisi (`formatPrice`), `Intl.NumberFormat` bilan.

**Tayyor bo'lish mezoni**
- [ ] Sahifa yangilansa ham savat saqlanadi.
- [ ] Miqdor, jami, olib tashlash to'g'ri ishlaydi.
- [ ] Drawer klaviatura bilan boshqariladi (Esc yopadi, focus ichida qoladi).

---

## 5-bosqich. Buyurtma (checkout)

**Maqsad:** buyurtma berish oqimi (hozircha lokal).

**Vazifalar**
1. `checkout.html`: ism, telefon (`+998` formati), shahar, manzil, izoh, to'lov usuli (yetkazilganda naqd / karta), buyurtma xulosasi (o'ng tomonda).
2. Validatsiya: real vaqtda, insoniy xato matnlari, telefon maskasi.
3. Yetkazib berish narxi `config.js` dan.
4. "Buyurtmani tasdiqlash" → buyurtma obyektini yaratadi, raqam beradi (`ORD-YYYYMMDD-XXXX`), `localStorage` ga yozadi, savatni tozalaydi.
5. `order-success.html`: buyurtma raqami, xulosa, "Xarid davom ettirish" havolasi.
6. Bo'sh savat bilan checkout'ga kirsa, savatga qaytaradi.
7. Ikki marta bosishdan himoya (tugma bloklanadi).

**Tayyor bo'lish mezoni**
- [ ] Butun oqim: mahsulot → savat → checkout → muvaffaqiyat, xatosiz.
- [ ] Noto'g'ri ma'lumotda buyurtma yuborilmaydi.
- [ ] Buyurtma obyekti `ProjectContex.md` 7-bo'lim modeliga mos tuzilgan (keyin serverga ko'chirish oson bo'lishi uchun).

---

## 6-bosqich. Qo'shimcha sahifalar

**Vazifalar**
1. Biz haqimizda, Aloqa (forma tekshiruvi bilan), Yetkazib berish va qaytarish, O'lchamlar jadvali, Maxfiylik, Shartlar.
2. Journal: ro'yxat sahifasi + 3-5 statik maqola (haqiqiy o'zbekcha matn).
3. 404 sahifasi (dizaynga mos, serif sarlavha, bosh sahifaga havola).
4. Footer va header havolalari hamma sahifada to'g'ri ishlaydi (ichki havolalar tekshiruvi).

**Tayyor bo'lish mezoni**
- [ ] Hech bir havola "o'lik" emas.
- [ ] Barcha sahifa dizayn tizimiga mos.

---

## 7-bosqich. Animatsiya va sayqal

**Maqsad:** "dahshat" darajasi: nozik, silliq, tez.

**Vazifalar**
1. `DizaynContext.md` 7-bo'lim: kirish animatsiyalari, hero qatorma-qator ochilish, rasm ochilishi, parallax, hover.
2. Boshlash uchun `IntersectionObserver` + CSS. Foydalanuvchi xohlasa GSAP/Lenis (tushuntirib, tasdiq bilan).
3. `prefers-reduced-motion` va JS o'chiq holati tekshiruvi.
4. Performance: rasm optimizatsiyasi (WebP, `srcset`), shrift yuklash, CSS/JS minimal, `preload` hero rasm.
5. Accessibility: klaviatura yo'li, focus, `aria-*`, kontrast, `alt`.
6. SEO: `meta`, Open Graph, `sitemap.xml`, `robots.txt`, semantik sarlavhalar.
7. Brauzer testi: Chrome, Safari (iOS), Firefox; haqiqiy telefon.

**Tayyor bo'lish mezoni**
- [ ] 60fps, jank yo'q.
- [ ] Lighthouse: Performance ≥ 90, Accessibility ≥ 95, SEO ≥ 95.
- [ ] `DizaynContext.md` 13-bo'limdagi barcha qabul mezonlari bajarilgan.
- [ ] **Frontend (V1 birinchi yarmi) tayyor. Git tag: `v0.7-frontend`.**

---

## 8-bosqich. Backend asosi

**Maqsad:** haqiqiy server va baza.

**Vazifalar**
1. `server/` ni sozlash: Node.js, Express, `better-sqlite3`, `dotenv`, `cors`, `helmet`, `zod`, `morgan`.
2. Baza sxemasi va migratsiya (`ProjectContex.md` 7-bo'lim): `users, addresses, categories, products, product_images, variants, orders, order_items, settings`.
3. Seed skripti: `products.json` dagi ma'lumotni bazaga ko'chiradi, birinchi admin yaratadi (parol `.env` dan).
4. Ochiq API: `GET /api/categories`, `GET /api/products` (filtr, saralash, sahifalash), `GET /api/products/:slug`.
5. Server statik fayllarni ham beradi yoki frontend alohida ishga tushadi (soddasini tanla, tushuntir).
6. `js/api.js` ni haqiqiy API ga ulash. Sahifalar o'zgarmasligi kerak.
7. Xatolarni boshqarish (markaziy middleware), bir xil javob formati.
8. `.env.example`, `README` ga ishga tushirish yo'riqnomasi.

**Tayyor bo'lish mezoni**
- [ ] Katalog va mahsulot sahifalari endi bazadan ishlaydi, ko'rinish o'zgarmagan.
- [ ] `.env` Git'da yo'q.
- [ ] API xatosida sahifa chiroyli xato holatini ko'rsatadi.

---

## 9-bosqich. Autentifikatsiya va hisob

**Vazifalar**
1. `POST /api/auth/register`, `/login`, `/logout`, `GET /api/auth/me`.
2. Parol `bcrypt`; sessiya: httpOnly cookie. Rate limit login'ga.
3. Frontend: `login.html`, `register.html` (xato holatlari bilan), header'da "Hisob" ↔ "Kirish" holati.
4. `account/` : profil tahriri, parol o'zgartirish, manzillar (qo'shish/o'chirish).
5. Middleware: `requireAuth`, `requireAdmin`.
6. Parolni tiklash: V2 ga qoldirilishi mumkin (foydalanuvchi bilan kelish).

**Tayyor bo'lish mezoni**
- [ ] Ro'yxatdan o'tish, kirish, chiqish ishlaydi.
- [ ] Himoyalangan sahifaga kirishsiz kirib bo'lmaydi (server tekshiradi).
- [ ] Parol hech qayerda ochiq saqlanmaydi va log'ga yozilmaydi.

---

## 10-bosqich. Haqiqiy buyurtmalar

**Vazifalar**
1. `POST /api/orders`: server **narxni bazadan qayta hisoblaydi**, zaxirani tekshiradi, tranzaksiyada buyurtma + qatorlar yozadi va zaxirani kamaytiradi.
2. Guest va ro'yxatdan o'tgan foydalanuvchi buyurtmasi.
3. `GET /api/orders/mine`, `GET /api/orders/:id` (faqat egasi).
4. Frontend: `checkout` endi API'ga yuboradi; `account/orders` sahifalari.
5. Buyurtma holatlari: `new → processing → shipped → delivered`, `cancelled`.
6. Bekor qilinganda zaxira qaytariladi (admin tomonidan).

**Tayyor bo'lish mezoni**
- [ ] Klient yuborgan narx e'tiborsiz qoldiriladi (test: narxni o'zgartirib yuborib ko'r).
- [ ] Zaxiradan ortiq buyurtma rad etiladi.
- [ ] Mijoz faqat o'z buyurtmalarini ko'radi.

---

## 11-bosqich. Admin paneli

**Vazifalar**
1. `admin/` layout: chap navigatsiya, kontent (`DizaynContext.md` 10-bo'lim). Hamma admin API `requireAdmin` ostida.
2. Admin kirish sahifasi.
3. **Dashboard:** bugungi/haftalik buyurtmalar soni va tushum, yangi buyurtmalar ro'yxati, kam qolgan mahsulotlar.
4. **Mahsulotlar:** jadval (qidiruv, filtr, faol/nofaol almashtirgich), yaratish/tahrirlash formasi (rasm yuklash, tartibini o'zgartirish, variantlar jadvali: o'lcham × rang × zaxira), o'chirish (tasdiq bilan; buyurtmasi bor mahsulot o'chirilmaydi, nofaol qilinadi).
5. **Kategoriyalar:** CRUD va tartib.
6. **Buyurtmalar:** ro'yxat (holat/sana filtri), tafsilot, holat o'zgartirish, ichki izoh.
7. **Mijozlar:** ro'yxat va buyurtmalar tarixi (faqat ko'rish).
8. **Sozlamalar:** do'kon nomi, aloqa, yetkazib berish narxi.
9. Rasm yuklash xavfsizligi: tur/hajm cheklovi, `sharp` bilan WebP ga o'tkazish.

**Tayyor bo'lish mezoni**
- [ ] Admin mahsulot qo'shadi, saytda darhol ko'rinadi.
- [ ] Admin buyurtma holatini o'zgartiradi, mijoz o'z hisobida ko'radi.
- [ ] Oddiy foydalanuvchi `/admin` va admin API'ga kira olmaydi (qo'lda urinib tekshirilgan).

---

## 12-bosqich. Sinov va ishga tushirish

**Vazifalar**
1. **To'liq qo'lda sinov ssenariylari:** mehmon xaridi; ro'yxatdan o'tib xarid; tugagan mahsulot; noto'g'ri forma; admin oqimi; mobil qurilmada hammasi.
2. Xavfsizlik tekshiruvi (`ProjectContex.md` 10-bo'lim ro'yxati bo'yicha).
3. Performance va a11y qayta tekshiruvi.
4. Production sozlamalari: `NODE_ENV=production`, `secure` cookie, CORS cheklovi, loglar.
5. Baza zaxira nusxasi (backup) rejasi.
6. Hosting tanlash (foydalanuvchi bilan: VPS yoki PaaS), domen, HTTPS.
7. Boshlang'ich kontent: haqiqiy mahsulotlar, rasmlar, matnlar.
8. Ishga tushirish ro'yxati: favicon, `meta`, `sitemap`, 404, aloqa ma'lumotlari, maxfiylik matni.

**Tayyor bo'lish mezoni**
- [ ] Sayt internetda ishlaydi, HTTPS bilan.
- [ ] Foydalanuvchi haqiqiy test buyurtma beradi va admin panelda ko'radi.
- [ ] **V1 tayyor. Git tag: `v1.0`.**

---

## Bosqichlar orasidagi umumiy qoidalar

- Har bosqich oxirida: **ishlaydigan holat + Git commit + qisqa hisobot.**
- Hisobot shakli: *Nima qilindi / Qanday tekshirish / Nima qoldi / Savol (agar bor).*
- Muammo chiqsa: yashirma, aniq ayt va yechim taklif qil.
- Rejadan chetga chiqish kerak bo'lsa (yangi funksiya, texnologiya), avval so'ra.

---

## Antigravity'da boshlash uchun tayyor prompt

Quyidagini nusxalab, Antigravity'ga birinchi xabar sifatida yuboring (uchala `.md` fayl loyiha ildizida bo'lsin):

```
Sen tajribali frontend dasturchi va UI/UX dizaynersan.
Loyiha ildizidagi ProjectContex.md, DizaynContext.md va V1plan.md fayllarini to'liq o'qib chiq.
Men o'rganuvchiman, shuning uchun menga o'zbek tilida (lotin) sodda tushuntir, kod va izohlarni inglizcha yoz.
V1plan.md dagi 0-bosqichdan boshla. Bitta bosqichni tugatgach to'xta, qisqa hisobot ber va mening tasdig'imni kut.
Dizayn qoidalarini (soya, radius, gradient, emoji, ikonka yo'q; faqat tokenlardan foydalanish) qat'iy saqla.
Avval o'qiganingni 5-6 qatorda o'z so'zing bilan qisqacha ayt, keyin 0-bosqichni boshla.
```

**Kelajak bosqichlar uchun** (har yangi sessiyada): *"Uchala .md faylni qayta o'qi. Hozirgi holat: N-bosqich tugagan. (N+1)-bosqichni boshla."*
