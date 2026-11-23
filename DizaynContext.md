# DizaynContext.md — Dizayn tizimi va UI/UX qoidalari

> **Agent uchun:** Bu fayl loyihaning yagona dizayn manbasi. Har bir sahifa, komponent va animatsiya shu qoidalarga bo'ysunishi shart. Qoida va foydalanuvchi so'rovi to'qnashsa, avval foydalanuvchidan so'ra. Foydalanuvchi bilan **o'zbek tilida** (lotin) gaplash, **kod, class nomlari va kod izohlarini inglizcha** yoz.
> Boshqa fayllar: `ProjectContex.md` (loyiha konteksti), `V1plan.md` (bosqichlar).

---

## 1. Dizayn konsepsiyasi

**Bir jumlada:** sokin, qimmat va ishonchli. Erkaklar klassik kiyimi uchun editorial (jurnal) uslubidagi premium do'kon. Minimal, lekin esda qoladigan.

**"Minimal, lekin dahshat" qanday erishiladi:**
1. Kam element, katta nafas (bo'sh joy). Har bir ekranda bitta asosiy fikr.
2. Tipografiya kontrasti: yirik elegant serif sarlavha + juda mayda, kengaytirilgan harf oralig'idagi sans-serif yorliqlar.
3. Cheklangan palitra: zaytun, iliq bej, deyarli qora.
4. Katta, kinematografik fotosuratlar (iliq, to'q, desaturatsiya qilingan ton).
5. Nozik, sekin harakatlar: ko'zga tashlanmaydi, lekin sifatni his qildiradi.
6. Mukammal tekislash, bir xil oraliqlar va qat'iy setka.

**Kayfiyat kalit so'zlari:** quiet luxury, editorial, tailored, calm, timeless, considered.
**Teskarisi (hech qachon):** shovqinli, chegirma-banner uslubi, generic SaaS, "yosh va kulgili".

**Referens:** foydalanuvchi bergan VELMONT uslubidagi bosh sahifa (`/references/home-reference.png` ga saqlanadi). Referens **uslub va tuzilma uchun** namuna. Brend nomi, matn va rasmlarni nusxalama.

---

## 2. Foydalanuvchining shaxsiy didi (majburiy)

Foydalanuvchi dizaynga juda nozik qaraydi. Quyidagilar uning avvalgi loyihalaridan ma'lum umumiy didi:

**Yoqmaydi (QILMA):**
- Stikerlar, emoji, dekorativ status ikonkalari
- Gradientlar (faqat rasm ustidagi matn o'qilishi uchun juda yengil qorong'ilashtirish ruxsat, ko'rinadigan gradient emas)
- Soyalar (box-shadow), yumaloq burchaklar (border-radius = 0)
- Qutiga solingan "kartochka" ko'rinishi (ramka + fon + soya)
- Generic SaaS ko'rinishi
- Scroll vaqtida sakrash, qotish (jank), bo'limlar orasida loyqa kulrang o'tishlar
- Oddiy, ijodsiz tugma matnlari ("Boshlash", "Submit")
- Ovoz tugmalari va ovoz effektlari

**Yoqadi:**
- Tipografiyaga asoslangan dizayn
- Toza, qat'iy setka
- Mobil-birinchi, mobilda matn markazlashtirilgan (hero va bo'lim sarlavhalarida)
- Ijodiy, matnli tugmalar
- Matnlar o'zbek lotin alifbosida, to'g'ri `ʻ` belgisi bilan (`oʻ`, `gʻ`, so'm)

> **Eslatma (referens bilan moslashuv):** referensda to'rtburchak tugmalar va rasmli setkalar bor. Biz buni quyidagicha hal qilamiz: mahsulot va kategoriya bloklari **ramkasiz, soyasiz rasm plitkalari** (kartochka emas); tugmalar o'tkir burchakli, ichi tekis rangli yoki shunchaki matn + strelka. Header'da ikonka o'rniga **matn yorliqlari** ishlatiladi.

---

## 3. Dizayn tokenlari

Hammasi `css/tokens.css` ichida CSS o'zgaruvchisi sifatida e'lon qilinadi. Boshqa joyda hex-kod yozish **taqiqlanadi**.

### 3.1 Ranglar

| Token | Qiymat | Qo'llanishi |
|---|---|---|
| `--color-bg` | `#F4F2ED` | Asosiy fon (iliq och bej) |
| `--color-surface` | `#E9E6DF` | Mahsulot rasmi foni, ikkinchi darajali yuza |
| `--color-ink` | `#15130F` | Asosiy matn, qora bloklar |
| `--color-ink-soft` | `#5E5A51` | Ikkinchi darajali matn |
| `--color-line` | `#D9D5CA` | Ingichka chiziqlar (1px) |
| `--color-olive` | `#434730` | Newsletter/footer, urg'u bloklari |
| `--color-olive-deep` | `#2B2E1E` | Olive ustidagi qorong'i qatlam |
| `--color-on-dark` | `#F4F2ED` | Qorong'i fon ustidagi matn |
| `--color-on-dark-soft` | `rgba(244,242,237,0.72)` | Qorong'i fon ustidagi ikkinchi matn |
| `--color-error` | `#8A3B2E` | Faqat forma xatolari |
| `--color-success` | `#4A5A3A` | Faqat muvaffaqiyat xabari |

Qoidalar:
- Bir ekranda 3 tadan ko'p rang ishlatilmaydi.
- Urg'u rangi yo'q. Urg'u kontrast va o'lcham bilan beriladi.
- Matn va fon kontrasti WCAG AA (4.5:1) dan past bo'lmasin.

### 3.2 Shriftlar (faqat 2 ta)

| Rol | Shrift | Og'irlik |
|---|---|---|
| Sarlavhalar, narxlar, mahsulot nomlari | **Cormorant Garamond** (serif) | 400, 500 |
| Matn, yorliq, tugma, forma | **Inter** (sans) | 400, 500 |

- Google Fonts orqali, `display=swap`, faqat kerakli og'irliklar.
- **MUHIM:** `ʻ` (U+02BB) va `oʻ`, `gʻ` harflari ikkala shriftda to'g'ri ko'rinishini **tekshir**. Ko'rinmasa fallback sifatida `Georgia` / `system-ui` ishlat va foydalanuvchiga xabar ber.
- Fallback: `'Cormorant Garamond', Georgia, 'Times New Roman', serif` va `'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif`.

### 3.3 Tipografik shkala

| Stil | Shrift | O'lcham | Line-height | Letter-spacing | Izoh |
|---|---|---|---|---|---|
| Display (hero H1) | serif | `clamp(2.75rem, 6.5vw, 5.75rem)` | 1.04 | -0.01em | Qisqa, 3-4 qator |
| H2 (bo'lim) | serif | `clamp(2rem, 3.6vw, 3.25rem)` | 1.1 | -0.005em | |
| H3 (mahsulot/kategoriya) | serif | `1.25rem` – `1.5rem` | 1.25 | 0 | |
| Body | sans | `0.9375rem` – `1rem` | 1.7 | 0 | `--color-ink-soft` |
| Eyebrow / yorliq | sans | `0.6875rem` (11px) | 1.4 | `0.22em` | UPPERCASE, 500 |
| Tugma matni | sans | `0.6875rem` – `0.75rem` | 1 | `0.18em` | UPPERCASE, 500 |
| Narx | serif yoki sans (tabular) | `0.9375rem` | 1.2 | 0 | `font-variant-numeric: tabular-nums` |

Qoidalar: sarlavha qatori uzunligi 18-24 belgi; paragraf `max-width: 46ch`; sarlavhada `text-wrap: balance`.

### 3.4 Oraliqlar va setka

- Asosiy birlik: **8px**. Shkala: 4, 8, 16, 24, 32, 48, 64, 96, 128.
- Konteyner: `max-width: 1320px`, yon padding `clamp(20px, 5vw, 72px)`.
- Bo'lim vertikal padding: `clamp(4rem, 9vw, 9rem)`.
- Desktop 12 ustunli setka, gap `24px`. Mobil 4 ustun, gap `16px`.
- Kategoriya plitkalari: desktop 3 ustun, mobil 1 ustun.
- Mahsulot plitkalari: desktop 4 ustun, planshet 3, mobil 2.
- Breakpointlar (mobil-birinchi, `min-width`): `640px`, `960px`, `1280px`.

### 3.5 Boshqa tokenlar

- `border-radius: 0` hamma joyda.
- Chiziq: `1px solid var(--color-line)`.
- Soya: **yo'q**.
- Rasm nisbatlari: hero to'liq kenglik; kategoriya `3 / 2`; mahsulot `4 / 5`; journal plitkalari `4 / 5`.
- Easing: `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`; davomiylik: `--dur-fast: 240ms`, `--dur-base: 480ms`, `--dur-slow: 900ms`.

---

## 4. Komponentlar

### 4.1 Header
- Chap: logotip (serif, harf oralig'i keng, UPPERCASE, matn shaklida, rasm emas).
- O'rta (desktop): Yangi, Kostyumlar, Ko'ylaklar, Trikotaj, Ustki kiyim, Aksessuarlar, Jurnal (sans, mayda, tracking).
- O'ng: **Qidiruv · Hisob · Savat (0)**. Ikonka yo'q, faqat matn.
- Hero ustida shaffof (matn och), pastga scroll qilinganda `--color-bg` fon + 1px pastki chiziq. O'tish 240ms.
- Mobil: chapda "Menyu", o'rtada logotip, o'ngda "Savat (0)". Menyu to'liq ekranli panel, katta serif havolalar, markazlashgan.
- Header balandligi: desktop 72px, mobil 60px. Sticky.

### 4.2 Tugmalar
1. **Asosiy (qutili):** tekis fon (`--color-bg` qorong'i ustida yoki `--color-ink` och ustida), 0 radius, padding `18px 28px`, matn + `→` (tipografik strelka). Hover: ranglar o'rin almashadi (240ms), strelka `translateX(4px)`.
2. **Matnli havola (standart):** UPPERCASE yorliq + `→`, ostida 1px chiziq, hover'da chiziq chapdan o'ngga to'ladi.
3. Bir ko'rinishda **bitta** asosiy tugma. Qolganlari matnli havola.
4. Tugma matnlari ijodiy va aniq: "Kolleksiyani ko'rish", "Savatga solish", "Buyurtmani tasdiqlash". "OK/Submit/Boshlash" yozma.
5. Disabled holat: 40% shaffoflik, kursor `not-allowed`.
6. Focus: `outline: 1px solid currentColor; outline-offset: 4px` (hech qachon o'chirma).

### 4.3 Mahsulot plitkasi (kartochka emas)
- Rasm (`--color-surface` fon, `4/5`) + ostida: nom (serif), narx, rang nuqtalari (12px aylana, ichi rang, 1px chiziq).
- Ramka, soya, fon bloki yo'q.
- Yorliq ("Bestseller", "Yangi"): rasm pastki-o'ng burchagida, mayda UPPERCASE, `--color-bg` fon, o'tkir burchak.
- Hover (faqat sichqoncha qurilmalarida): ikkinchi rasm sekin almashadi yoki rasm `scale(1.03)` 900ms. Mobilda hover yo'q.
- Tugagan mahsulot: rasm 60% shaffof, "Tugagan" yorlig'i.

### 4.4 Formalar
- Faqat pastki chiziqli maydonlar (`border-bottom: 1px solid`) yoki 1px to'liq ramka, 0 radius. Bittasini tanla va butun saytda saqla (**tavsiya: pastki chiziq**).
- Yorliq maydon ustida, kichik UPPERCASE.
- Xato: maydon ostida bir qator matn `--color-error` (ikonka yo'q).
- Placeholder juda och, lekin yorliq o'rnini bosmaydi.

### 4.5 Savat paneli (drawer)
- O'ngdan chiqadi, kengligi desktop `440px`, mobil 100%. Fon `--color-bg`, orqa fon `rgba(21,19,15,0.5)`.
- Mahsulot qatori: kichik rasm, nom, o'lcham/rang, miqdor (− 1 +), narx, "Olib tashlash" matnli havola.
- Pastda jami + asosiy tugma "Rasmiylashtirish".

### 4.6 Footer
- Newsletter bloki (`--color-olive`): markazda serif sarlavha, bitta maydon + "→" tugma.
- Pastki qator: chapda logotip, o'ngda havolalar (Biz haqimizda, Barqarorlik, Doʻkonlar, Aloqa), ijtimoiy tarmoqlar matn bilan (Instagram, Telegram).

---

## 5. Bosh sahifa tuzilmasi (referens asosida)

1. **Hero** (to'liq kenglik, `min-height: 88vh`): chapda eyebrow, 3-4 qatorli serif H1, 2 qatorli paragraf, bitta asosiy tugma. O'ngda erkak portreti, chap tomondan qorong'ilashtirish (matn o'qilishi uchun). O'ng chetda kichik vertikal 4 so'zli shior (UPPERCASE, mayda). Mobilda: rasm tepada, matn markazlashgan pastda.
2. **Kategoriyalar** (3 plitka): Kostyumlar, Ko'ylaklar, Trikotaj. Har birida rasm, serif nom, 2 qator tavsif, "Ko'rish →".
3. **Bestseller** (4 plitka): sarlavha chapda, "Hammasi →" o'ngda.
4. **Hunarmandchilik banneri** (to'liq kenglik, qorong'i): usta qo'llari mato kesayotgan rasm, chapda matn va "Bizning yondashuv →".
5. **Journal triptixi** (3 ta to'liq balandlikdagi rasm, 4px oraliq): rasm ustida eyebrow, matn, "Oʻqish →".
6. **Newsletter** (`--color-olive`): markazlashgan.
7. **Footer.**

**Taxminiy o'zbekcha matn (qoralama, foydalanuvchi tasdiqlaydi):**
- Eyebrow: "Puxta tanlangan garderob"
- H1: "Sokin dunyo uchun zamonaviy klassika"
- Paragraf: "Zamonaviy erkaklar uchun oddiy, sifatli kiyimlar. Vaqtdan oʻtmaydigan dizayn, tanlangan matolar va oʻylangan yondashuv."
- Tugma: "Kolleksiyani koʻrish →"
- Banner: "Yuqoriroq mezon" / "Eng yaxshi matolar va yillar sinovidan oʻtgan usullar. Har bir buyum maqsad bilan tikiladi."
- Newsletter: "Vaqtdan oʻtmaydigan uslub. Birinchi boʻlib bilib oling."

Brend nomi hozircha `{{BRAND}}` o'zgaruvchisi (bitta joyda, `js/config.js` va HTML'da data-atribut orqali). Referensdagi nomni ishlatma.

---

## 6. Rasm yo'riqnomasi

- Ton: iliq, to'q, biroz desaturatsiya; zaytun, jigarrang, qora, bej.
- Portret: erkak 3/4 burchakda, tabiiy yorug'lik, fonda xira interyer.
- Mahsulot: tekis iliq kulrang fonda (`#E9E6DF` ga yaqin), bir xil burchak va masofa, kostyum/ko'ylak "flat lay" yoki ko'rinmas manekenda.
- Detal: mato teksturasi, tugma, tikuv (makro).
- Format: **WebP** (zaxira JPG), `loading="lazy"` (hero bundan mustasno), `width/height` majburiy (layout shift bo'lmasligi uchun), `srcset` bilan 2-3 o'lcham.
- Hozircha haqiqiy rasm yo'q bo'lsa: `--color-surface` rangli plaseholder blok + kerakli o'lcham yozuvi. **Stok rasmlarni internetdan hotlink qilma.** Foydalanuvchi rasm beradi.
- `alt` matni har doim mazmunli o'zbekcha tavsif.

---

## 7. Harakat (animatsiya) qoidalari

Maqsad: "qimmat his" berish, hech qachon e'tiborni o'g'irlamaslik.

- **Kutubxona:** boshlanishida faqat CSS + `IntersectionObserver`. 7-bosqichda xohlansa GSAP (`ScrollTrigger`), silliq scroll uchun Lenis qo'shiladi. Ikkalasi ham ixtiyoriy.
- **Faqat `transform` va `opacity`** animatsiya qilinadi (`width/height/top/left` emas).
- **Kirish:** bo'lim elementlari `translateY(24px) → 0` + `opacity 0 → 1`, 900ms, `--ease-out`, ketma-ket 80ms kechikish bilan (stagger).
- **Hero sarlavha:** qatorma-qator ochilish (har qator mask ichidan pastdan chiqadi).
- **Rasmlar:** sekin ochilish (`clip-path` yoki `scale(1.06 → 1)` + opacity), 1200ms.
- **Hero parallax:** rasm scroll'ga 10-15% sekinroq siljiydi (faqat desktop).
- **Hover:** plitka rasmi `scale(1.03)`, havolada chiziq to'lishi, strelka siljishi.
- **Sahifa o'tishi:** oddiy, 240ms fade, og'ir effekt yo'q.
- `prefers-reduced-motion: reduce` bo'lsa, barcha animatsiya o'chadi (kontent darhol ko'rinadi).
- Scroll jank, sakrash, qotish **bo'lmasligi shart.** Sekin qurilmada ham 60fps maqsad.
- Har bir animatsiya JS yuklanmasa ham kontent ko'rinishini buzmasin (progressive enhancement).

---

## 8. Mobil-birinchi qoidalar

- Dizayn 360px dan boshlanadi, keyin kengayadi.
- Tegish maydoni kamida 44×44px.
- Mobilda hero va bo'lim sarlavhalari markazlashtirilgan; mahsulot ma'lumotlari chapga tekislangan (o'qish qulayligi).
- Gorizontal scroll sahifada **bo'lmasligi** kerak.
- Mobilda mahsulot sahifasida "Savatga solish" tugmasi pastda yopishib turadi (sticky bar).
- Tez yuklanish: sahifa og'irligi (birinchi yuklanish) ~1.5 MB dan oshmasin.

---

## 9. UX qoidalari (do'kon uchun)

- Mahsulotga **3 bosishdan** kam yetish: bosh sahifa → kategoriya → mahsulot.
- Narx har doim ko'rinadi; yashirin to'lov yo'q.
- O'lcham tanlanmaguncha "Savatga solish" faol emas, sababi aniq yoziladi: "Oʻlchamni tanlang".
- Bo'sh holatlar (bo'sh savat, topilmadi) chiroyli, qisqa matn va keyingi qadam havolasi bilan.
- Yuklanish holati: skelet (`--color-surface` blok), spinner emas.
- Xatolar insoniy tilda, nima qilish kerakligi bilan.
- Klassik kiyim uchun o'lchamlar jadvali (kostyum 46-58, ko'ylak yoqa 37-46 yoki S-XXL) mahsulot sahifasidan bir bosishda ochiladi.
- Admin paneli ham shu tokenlardan foydalanadi, lekin zichroq: jadval, forma, 1px chiziqlar, emoji/ikonka yo'q.

---

## 10. Admin paneli dizayni

- Chap tomonda ingichka navigatsiya (matn), o'ngda kontent.
- Fon `--color-bg`, jadvallar 1px chiziqli, qatorlar orasida `--color-line`.
- Holat belgilari (Yangi, Jarayonda, Yuborilgan, Yetkazilgan, Bekor) rangli nuqta emas, **matn yorlig'i**: mayda UPPERCASE; faqat "Bekor" `--color-error`, "Yetkazilgan" `--color-success`.
- Formalar mijoz tomonidagi bilan bir xil uslubda.
- Mobilda admin ishlashi kerak, lekin asosiy maqsad desktop.

---

## 11. Negative prompt (qat'iy taqiqlar)

Hech qachon qo'shma: emoji, stiker, ikonkalar kutubxonasi (FontAwesome va boshqalar), gradient fon, box-shadow, border-radius, karusel avtomatik aylanishi, pop-up reklama, chegirma bannerlari, "Hot!" / "Sale!!!" yorliqlari, animatsiyalangan fon zarralari, yorqin rang, uchinchi shrift, ko'p qatlamli glassmorphism, neumorphism, qora/oq o'rniga toza `#000`/`#FFF` (faqat `--color-ink`/`--color-bg`), stok rasmni hotlink, lorem ipsum (haqiqiy yoki qoralama matn ishlat), `!important` (zarurat bo'lmasa), inline stil.

---

## 12. Kod sifati (dizaynga tegishli)

- Semantik HTML (`header, nav, main, section, article, footer`), bitta `h1` har sahifada.
- CSS: mobil-birinchi, `min-width` media query, BEM nomlash (`.product-tile__price`), tokenlardan foydalanish.
- Fayl tuzilmasi: `css/tokens.css`, `css/base.css`, `css/layout.css`, `css/components/*.css`, `css/pages/*.css`.
- Mavjudlik (a11y): `alt`, `aria-label`, klaviatura navigatsiyasi, ko'rinadigan focus, `lang="uz"`.
- Lighthouse maqsadi: Performance ≥ 90, Accessibility ≥ 95, SEO ≥ 95.

---

## 13. Qabul mezoni ("dizayn tayyor" qachon?)

- [ ] Hamma rang/shrift/oraliq tokenlardan olingan.
- [ ] Soya, radius, gradient, emoji yo'q.
- [ ] 360px, 768px, 1280px, 1920px'da buzilmaydi.
- [ ] `ʻ` belgisi to'g'ri ko'rinadi.
- [ ] Animatsiyalar silliq, `prefers-reduced-motion` ishlaydi.
- [ ] Referens bilan yonma-yon qo'yilganda sifat darajasi bir xil (nusxa emas, ammo shu daraja).
- [ ] Foydalanuvchi ekranni ko'rib "ha, bu men xohlagan" deb tasdiqlagan.
