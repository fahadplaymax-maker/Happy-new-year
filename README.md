# Naya Saal, Nayi Kahani — tumhare liye

Ek romantic New Year wish — **chhe alag alag panno** (chapters) ka modern static website. Poora text **Roman Urdu** mein hai, koi framework ya build step nahi, koi tracking nahi, aur koi external request nahi. Fonts, sound, sab kuch isi folder ke andar hai.

Design ka naam **"Jashn-e-Naya Saal"** hai: gehra royal-indigo raat ka aasman, us par marigold, gulabi, coral aur teal ke jashn ke rang; kaagaz jaise **cream cards** jin par gehra plum ink likha hai (parhne mein bilkul aasan); bade Bricolage Grotesque headlines jin ke har harf par ek chhoti si **"live" pop / wiggle** animation chalti hai; Instrument Serif italic accents jin par gradient shimmer hota hai; aur raat ke aasman mein **timtimati hui chhoti battiyan**. Har pann apna alag rang-mood le kar aata hai, aur panno ke darmiyan ek **curtain transition** chalti hai.

Dil ke sab se qareeb wala pann **03 · Ek Sachi Baat** hai: is par sirf ek hi **Special Sorry section** hai — *"Suno Meri Jaan..."* — jo dil se likha gaya hai aur itne pyar se animate hota hai ke padhte padhte saari narazgi khul jati hai. Pann thandi neeli raat se shuru hota hai aur padhte padhte **subah ki roshni mein badal jata hai**. Us ke baad **04 · Maafi** ka pann dhoop wali subah jaisa halka cream hai.

---

## Safar (6 pann)

| # | File | Pann | Kya hota hai |
|---|------|------|--------------|
| 01 | `index.html` | **Shuruaat** | *"Tumhare liye, naya saal."* — hero title, ticker aur **Chalo, shuru karein** button. Button dabate hi confetti phootta hai aur curtain ke saath page 02 khul jata hai. |
| 02 | `naya-saal.html` | **Naya Saal** | Full-screen celebration: **Naya Saal Mubarak** (live pop-in letters), teen fireworks (gold, rose, aurora), neeche se uthti gold dust, aur screen par kahin bhi tap/click karne par ek extra firework. |
| 03 | `shak.html` | **Ek Sachi Baat** | Ek hi **Special Sorry section** — *"Suno Meri Jaan..."* se shuru ho kar *"Maan Jao Na Meri Jaan..."*, *"Ek Baat Kahoon?"*, *"Please Meri Jaan..."*, chhe pyari *"A Little Cute Sorry"* notes (har note tap karne par jelly-pop, dil ka jhund aur naram pop ki awaaz), *"My Final Request..."*, aur aakhir mein bara **I'M REALLY SORRY, MERI JAAN!** jahan dil udne lagte hain. Scroll ke saath background thanda neela raat se garam subah mein badalta hai, soneri reading-thread bharti hai, aur upar patli **reading-progress line** chalti hai. |
| 04 | `maafi.html` | **Maafi** | Dhoop wali subah jaisa halka cream pann aur sukoon-bhara ivory khat jo pichhle pann ke shak ke har zakhm ki maafi maangta hai — aakhir mein **Fahad** ka signature. |
| 05 | `qadr.html` | **Tumhari Qadr** | Gradient qmarquee + 5-card bento grid: tumhara chehra, chupke se baat karna, saari raat baatein karna, har baat maan lena, chori chori milna. |
| 06 | `dua.html` | **Dua** | Aakhri dua: **"Naya saal mubarak ho, meri jaan"**, Fahad ka sign-off, udte hue floating hearts, **Ek chhota sa dil bhejo** button (dil ka toofan + pyari line), aur **Phir se, shuru se** replay jo wapas page 01 par le jata hai. |

Har pann ke oopar ek slim **topbar** hai: brand (wapas home), **6 dots** (kisi bhi pann par jump karein, current dot highlighted), aur **Awaaz band / Awaaz chaloo** toggle. Har pann ke neeche **Pichhla pann / Agla pann** navigation hai, aur us se pehle ek chhoti si **handwritten line** (`tease`) agli kahani ki taraf kheenchti hai — jaise *"Agle pann par ek baat hai… jo maine aaj tak kisi ko nahi batayi."*

**Year automatic hai:** `[data-year]` wale sab jagah (aur `<title>` mein bhi) JavaScript khud saal lagata hai — December mein next year (December 2026 → 2027), warna current year.

---

## Chalane ka tareeqa

Fonts aur audio ke liye ek chhote local server se kholna behtar hai:

```bash
# Python 3
python -m http.server 8080

# ya Node
npx serve .
```

Phir browser mein <http://localhost:8080> kholen. **Local server ya kisi bhi web host (http/https) se kholne par pann "soft shift" hote hain** — page wahi rehta hai, sirf andar ka content badalta hai, is liye background song agle pann par bhi bilkul nahi rukti (mobile browsers par bhi nahi). `index.html` ko double-click (`file://`) karke bhi khol sakte hain; wahan browser security ki wajah se har pann alag page load hota hai, magar song phir bhi apni jagah se aage chalti rehti hai (desktop par foran, mobile par pehle tap/key par).

---

## Apna banayein (personalize)

Poora text seedha HTML files mein hai — koi content file ya build step nahi. Sirf relevant file kholen aur lafz badal den:

| Kya badalna hai | Kahan |
|---|---|
| **Naam / sign-off** | `maafi.html` mein `letter__sign-name` aur `dua.html` mein `dua__signoff` — dono mein **Fahad** likha hai. |
| **Jise wish karni hai** | `dua.html` mein `<em class="dua__name">meri jaan</em>` (`shak.html` ka Special Sorry khud *"Meri Jaan"* se mukhatib hai). |
| **Hero copy (01)** | `index.html` → `.hero__title`, `.hero__sub`, `.hero__hint`, ticker ke words. |
| **Reveal copy (02)** | `naya-saal.html` → `.reveal__title`, `.reveal__copy`, `.chip`. |
| **Special Sorry section (03)** | `shak.html` → `.sps__in` ke andar poora khat: `.sps__title`, `.sps__verse` lines, `.sps__promise`, `.sps__ladder`, `.sps__na`, chhe `.sps-note` buttons, `.sps__plea` aur `.sps__finale`. Sirf inhi lines ka lafz badlein. |
| **Maafi ka khat (04)** | `maafi.html` → `.letter__title`, `.letter__lead`, `.letter__body` ke paragraphs, `.letter__sign`. |
| **Qadr (05)** | `qadr.html` → `.qmarquee` ke words aur paanch `.bento` cards (`.bento__title` + `.bento__text`). |
| **Dua & dil ki lines (06)** | `dua.html` → `.dua__wish`, `.dua__closing`, `.dua__signline`. Heart button ki rotating lines `assets/js/app.js` → `initDua()` ke `notes` array mein hain. |
| **Agli kahani ki jhalki (`tease`)** | Har chapter ke pagenav se just pehle `<p class="tease">…</p>`. |
| **Background song** | `assets/audio/best-of-arijit-singh-mashup-2024.mp3` — *"Best of Arijit Singh Mashup 2024"* (AMEET Mashup). Naya MP3 isi naam se replace karein, ya `assets/js/audio.js` mein `SONG_SRC` badlein. Volume ke liye `SONG_VOL` (default 0.5). |
| **Curtain ke notes** | Har HTML ke `.curtain__note` mein. |
| **Page titles / meta description** | Har HTML ke `<head>` mein (titles ke saal khud update ho jate hain). |

**Zaroori:** Har HTML ke oopar `<html lang="ur-Latn" dir="ltr" class="no-js">` aur head mein ek chhoti script hai — inhe na chherain. Har pann ki body par `data-page` (jaise `home`, `reveal`, `shak`, `maafi`, `qadr`, `dua`) aur `data-mood` hai; JS aur CSS isi se decide karte hain ke kya chalana hai.

---

## Share karna

Folder khud ek mukammal website hai. Kisi bhi static host par chal jayegi (background song `assets/audio/` mein hai, is liye upload mein ~18 MB audio bhi shamil hoga). Hosted link (https) par soft page shifts aur lagataar music dono kaam karte hain:

- **Netlify Drop** — poora `new year wish` folder <https://app.netlify.com/drop> par drag karein.
- **GitHub Pages** — repository banayein, files upload karein, *Settings → Pages → Deploy from branch* (`main`, `/root`).
- **Vercel / Cloudflare Pages** — folder import karein; koi build command nahi, output directory root hai.

Link akela bhej dein ya ek chhoti si line ke saath — baqi invitation page khud sambhal leta hai. Koi personal data kahin collect ya transmit nahi hota; heart button aur sound sab local hain.

---

## Project structure

```
new year wish/
├── index.html                 # 01 Shuruaat (home)
├── naya-saal.html             # 02 Naya Saal Mubarak (fireworks)
├── shak.html                  # 03 Ek Sachi Baat (Special Sorry — "Suno Meri Jaan...")
├── maafi.html                 # 04 Maafi (khat)
├── qadr.html                  # 05 Tumhari Qadr (qmarquee + bento)
├── dua.html                   # 06 Dua (final wish + hearts + replay)
├── README.md
└── assets/
    ├── css/
    │   ├── fonts.css          # @font-face (self-hosted woff2)
    │   ├── base.css           # tokens, reset, festive night bg + twinkling lights, topbar, steps, sound, buttons, live type, ticker, reading bar, tease, curtain, chapter shell, Maafi light overrides
    │   ├── home.css           # 01 hero layout + marigold ribbon
    │   ├── pages.css          # 02 reveal, 04 maafi (letter)
    │   ├── shak.css           # 03 shak: page shell, cold midnight → dawn layer, shak-end + teases
    │   ├── sorry.css          # 03 Special Sorry (.sps): plum jewel panel, auroras, thread, notes, finale (animations + reduced-motion)
    │   ├── pages-b.css        # 05 qadr (colourful bento), 06 dua
    │   └── newyear.css        # sab pages ka animated "Happy New Year" backdrop (fireworks, lanterns, diyas, toran, bunting, confetti, stamps)
    ├── audio/
    │   └── best-of-arijit-singh-mashup-2024.mp3   # background song (Best of Arijit Singh Mashup 2024 — AMEET Mashup, ~18 MB)
    ├── js/
    │   ├── fx.js              # Canvas engine: fireworks, gold dust, confetti (window.NY_FX) — har page par
    │   ├── audio.js           # Background song (loop + fade + soft-shift continuity + resume on real page loads) + Web Audio chimes; generative ambience fallback (window.NY_AUDIO)
    │   └── app.js             # Controller: curtain, soft page shifts (fetch + swap, persistent audio/canvas), history Back/Forward, year, sound, twinkling lights, kinetic letters, reveals, reading bar, shak dawn + Special Sorry (thread, notes, finale hearts), hearts, replay
    └── fonts/                 # Bricolage Grotesque (full wght+wdth), Instrument Serif (+italic), Plus Jakarta Sans, Caveat
```

Scripts har page par `defer` ke saath is order mein load hote hain: `fx.js → audio.js → app.js`. Har page ke `</body>` se pehle ek hi shared `<canvas class="fx" id="fx">` hai (soft shifts mein yahi canvas zinda rehta hai). `shak.html` par `base.css` ke baad apni `shak.css`, phir `sorry.css` (Special Sorry), aur sab se aakhir mein `newyear.css` aati hai. Sab pages par sab se aakhir mein `newyear.css` load hoti hai (soft shift par bhi nayi stylesheet `newyear.css` se pehle lagti hai aur purani hat jati hai). Fonts self-hosted hain — koi Google Fonts request nahi.

---

## Design system (cheat sheet)

- **Fonts:** `Bricolage Grotesque` (display; poora variable font — weight 200–800 aur width 75–100%), `Instrument Serif` italic (sirf romantic accent lafz), `Plus Jakarta Sans` (body/UI — parhne mein saaf aur aasan, 400–800 weight), `Caveat` (handwritten notes, bara aur saaf).
- **Parhai (readability):** body text `1.0625rem`/1.7, muted text ki opacity 0.9 aur faint 0.74, cream cards par gehra plum ink (`#2b1136` / 84% soft), letter ka body 1.82 line-height — chhote screens par bhi har lafz saaf.
- **Rang:** deep royal-indigo raat (`#170a36` → `#321766`), ivory text (`#fff8ea`), cream cards (`#fff5e4`), plum ink (`#2b1136`), aur jashn ke accents — marigold `#ffc94d`, saffron `#ffb627`, gulabi `#ff4d8d`, coral `#ff6b45`, teal `#1fc8b3`, violet `#8a5cff`. Asli values `assets/css/base.css` ke `:root` tokens mein hain.
- **Shak ka rang-safar (03):** `body[data-mood='shak']` thanda midnight blue hai (`#0b0a24` + neele blobs). `shak.html` ke `.bg` mein ek extra `.bg__dawn` layer hai jis ki opacity JS `--warm` (0 → 1) se chalti hai: jaise hi *"Maan Jao Na Meri Jaan..."* (`.sps__h--maan`) screen par aata hai, raat garam plum/saffron subah mein badalne lagti hai. Reduced-motion mein bhi ye sirf scroll ke saath badalta hai, koi transition nahi.
- **Special Sorry (03, `sorry.css`):** `.sps` ek gehra plum/gulabi jewel panel hai jis mein do teh hain — peeche `.sps__world` (dheeme bahati auroras, outline lafz "SORRY" / "PLEASE", ghoomta `#ny-stamp`, phoolte `#ny-burst`, tairte emoji ornaments) aur aage `.sps__in` saaf ivory text. Har chapter staged reveal (`.rv--l/--r/--pop`) se aata hai aur beech mein dil wale dividers hain. Scroll ke saath ek **soneri reading-thread** (`.sps__thread`, `--sp` variable se) chalti hai jis ke sire par chhota dil rehta hai. Chhe **cute sorry notes** asli `<button>` hain: tap/Enter par jelly-pop, note se 7 dil udte hain aur (awaaz on ho to) naram pop bajta hai; un ke emoji par halka pulsing ring batata hai ke ye tap ho sakte hain. *"Na… Na… Bas…"* mein pehli do lines par scroll par strike-through hota hai aur "Bas" wali line gradient banner ban jati hai. Aakhir mein **I'M REALLY SORRY, MERI JAAN!** par dhadakta `spsHeart` scale chalta hai; ye hissa screen par aate hi 30 dil teen lehron mein udte hain (sirf ek baar) aur awaaz on ho to chime bajta hai. Base CSS hi poori static tasveer hai, is liye reduced-motion mein sirf animations band ho jati hain.
- **Live typography:** `data-kinetic` wale display lines ko `app.js` (`initKinetic`) harf-ba-harf spans mein todta hai — page khulte hi harf ek ke baad ek bounce karke aate hain (host par `aria-label`, harfon par `aria-hidden`), aur hover par halka sa wiggle karte hain. Gradient wale accent lafzon par `gradPan` shimmer chalti hai. Reduced-motion mein ye sab static ho jata hai.
- **Aasman ki battiyan:** `initLights()` `.bg` ke andar 10–16 timtimati hui chhoti stars banata hai (aria-hidden, reduced-motion mein skip). Shak page par dawn ubharte hi ye stars bhi dheeme ho jate hain.
- **Happy New Year backdrop (`newyear.css`):** har page ke `.bg` ke andar ek alag `.ny` layer hai (aria-hidden, pointer-events none, sirf CSS animations — JS ki zaroorat nahi). Icons/symbols har page ke existing `.sprite` mein inline hain (`#ny-burst`, `#ny-lantern`, `#ny-diya`, `#ny-toran`, `#ny-bunting`, `#ny-stamp`), is liye file:// par bhi kaam karte hain. Har pann ka apna mood hai: **home** — upar bunting, side par ghoomte "HAPPY NEW YEAR ✦ 2027" stamps, edge fireworks, udte lanterns, confetti aur upar gradient "Happy New Year"; **naya-saal** — title ke peeche bara ghoomta stamp, 4 bare bursts, confetti barish; **shak** — chup-chaap door fireworks (dawn ke saath `--warm` se fade), 2–3 lanterns, halka script "Happy New Year"; **maafi** — ghoomti sunburst rays, pastel bunting, garam outline "Happy New Year", sparkles, confetti; **qadr** — oopar marigold toran, neeche jalte diyas, fireworks, confetti; **dua** — crescent moon, saat lanterns, shooting stars, calligraphy "Happy New Year" (existing hearts ke saath). Base styles hi poori static tasveer hain, is liye reduced-motion mein sirf `animation: none` ho jata hai.
- **Reading bar:** `initReadbar()` har page par screen ke bilkul oopar ek 3px ki gradient line banata hai jo scroll ke saath bharti hai (`aria-hidden`, sirf JS ke saath).
- **Mood:** har page ke `body[data-mood]` se background aur accents badalte hain (`home`, `reveal`, `shak`, `maafi`, `qadr`, `dua`). Maafi par poora pann dhoop wali subah jaisa cream ho jata hai (topbar, dots, sound toggle aur tease bhi usi ke mutabiq).
- **Motion:** `html.js` par page pehle curtain ke neeche hota hai; load hone par curtain uth-ta hai (≈460ms) aur phir content reveal hota hai. Internal links (`data-nav`) curtain gira kar navigate karte hain (≈660ms). Reduced-motion mein ye sab ~40–60ms ka ho jata hai.
- **Soft page shifts (lagataar music):** http/https par internal links (`a[data-nav]`, brand, step dots, pichhla/agla, open button, replay) normal page load nahi karte. `app.js` agla HTML `fetch()` karke `DOMParser` se parhta hai, missing stylesheet pehle load karta hai, phir `#curtain` ke neeche `body` ka content (sprite, sky, topbar, main) swap kar deta hai — aur `#curtain`, `#fx` canvas, reading bar aur sab se ahem **`new Audio()` se chal rahi background song** wahi ke wahi zinda rehte hain. Address bar `history.pushState` se update hota hai, Back/Forward par wahi soft swap hota hai, title/meta/`data-page`/`data-mood` badalte hain, scroll top par jata hai aur naya `main` focus hota hai. Purane pann ke listeners/timers/observers cleanup se hat jate hain. Hover/touch par agla page pehle hi prefetch ho jata hai. Agar `fetch()` fail ho, ya `file://` ho (jahan browser fetch block karta hai), to wahi purana tareeqa — curtain + normal page load — chalta hai. Reduced-motion mein soft shift bhi foran hota hai.
- **FX:** fireworks/gold dust/confetti `fx.js` canvas par chalte hain; sirf tab tak animate karte hain jab tak particles zinda hon. Counts mobile/desktop ke liye cap hain aur DPR 2 tak. Particle canvas har page par maujood hai aur soft shift par `FX.clear()` ke baad naye pann ke liye dobara use hota hai.
- **Sound:** **default mute.** Toggle dabane se pehle koi audio load ya play nahi hota. Toggle on karte hi background song — **"Best of Arijit Singh Mashup 2024"** (AMEET Mashup, `assets/audio/best-of-arijit-singh-mashup-2024.mp3`) — loop mein, halke fade-in ke saath (volume 0.5) chalti hai; toggle off par fade-out ke baad pause. Soft shifts mein wahi audio object bajaati rehti hai — pann badalne par ek pal ke liye bhi pause nahi hoti, chahe mobile browser ho jise naye page par autoplay ke liye tap chahiye hota hai. Button ke chime/pop/spark Web Audio par hi rehte hain, is liye song ke upar narm se bajte hain. Asli page load par (pehli visit, reload, `file://`) choice `sessionStorage` se yaad rehti hai aur song ki position bhi save hoti hai: browser ijazat de to foran usi line se aage chalti hai (bina volume dip ke), warna page par pehla tap/key use foran chaloo kar deta hai. Agar MP3 load na ho to purani generative ambience (pads + music-box arpeggio) khud sambhal leti hai. Web Audio na ho to toggle chhup jata hai. Toggle ka label aur `aria-pressed` update hote hain.

---

## Accessibility & fallbacks

- **Reduced motion (`prefers-reduced-motion: reduce`):** koi fireworks/confetti/flying hearts nahi, saare reveals foran visible, curtain/transition foran — reading kabhi block nahi hoti. Shak page par dawn bina transition ke scroll ke saath badalta hai; Special Sorry mein saara animation ruk jata hai — thread poori bhari hui, *"Na / Na"* lines par poora strike-through, finale ka heartbeat aur notes ke rings band, aur notes par tap karne se sirf jelly-pop ke baghair koi dil nahi udta. `newyear.css` ka backdrop bhi ruk jata hai: fireworks, lanterns, confetti, stamps aur shimmer sab apni jagah par static dikhte hain (shooting stars chhup jate hain).
- **No-JS:** `<html class="no-js">` par curtain hidden rehta hai, hero text visible hota hai, shak page ka poora Special Sorry khula rehta hai (saari lines, poora strike-through, thread poori), aur oopar ek chhota `.noscript` notice dikhta hai. Har pann ka core text bina JS ke bhi parha ja sakta hai.
- **Keyboard:** sab buttons/links native `<button>`/`<a>` hain; dots par descriptive `aria-label` aur current page par `aria-current="page"`; heart note par `aria-live="polite"`; clear `:focus-visible` outlines; touch targets ≥ 44px (chhote screens par bhi).
- **Skip:** hero aur chapters mein semantic headings (`h1` ek hi, baqi `h2`/`h3`), `header`/`main`/`footer`/`nav` landmarks, aur decorative elements `aria-hidden`.
- **Copy:** `lang="ur-Latn"` — Roman Urdu ke liye.

---

## Browser support

Current Chrome, Edge, Safari (iOS 15.4+) aur Firefox. Graceful degradation: `svh` ka fallback `vh`, `overflow: clip` normal flow ban jata hai, Web Animations API na ho to flying hearts skip ho jate hain, aur `IntersectionObserver` na ho to sab `.rv` foran visible ho jate hain.

---

## Credits

- Typefaces: **Bricolage Grotesque** (Mathieu Triay), **Instrument Serif** (Instrument), **Plus Jakarta Sans** (Tokotype), **Caveat** (Impallari Type) — sab SIL Open Font License ke tehat, self-hosted.
- Design, CSS, canvas particle engine, generative audio aur saara Roman Urdu text — is project ke liye original.
