# Naya Saal, Nayi Kahani — tumhare liye

Ek romantic New Year wish — **saat alag alag panno** (chapters) ka modern static website. Poora text **Roman Urdu** mein hai, koi framework ya build step nahi, koi tracking nahi, aur koi external request nahi. Fonts, sound, sab kuch isi folder ke andar hai.

Design ka naam **"Aurora Editorial"** hai: ink-night background par electric dawn gradients, glass cards, bade Bricolage Grotesque headlines, Instrument Serif italic accents, bento layouts aur tickers. Har pann apna alag rang-mood le kar aata hai, aur panno ke darmiyan ek **curtain transition** chalti hai.

---

## Safar (7 pann)

| # | File | Pann | Kya hota hai |
|---|------|------|--------------|
| 01 | `index.html` | **Shuruaat** | *"Tumhare liye, naya saal."* — hero title, ticker aur **Chalo, shuru karein** button. Button dabate hi confetti phootta hai aur curtain ke saath page 02 khul jata hai. |
| 02 | `naya-saal.html` | **Naya Saal** | Full-screen celebration: **Naya Saal Mubarak**, teen fireworks (gold, rose, aurora), neeche se uthti gold dust, aur screen par kahin bhi tap/click karne par ek extra firework. |
| 03 | `hamari-kahani.html` | **Hamari Kahani** | Chaar memory cards (scroll par fade/rise hote hain) aur ek ticker. Har card par **"Ek chhoti si baat padho"** button hai jo ek handwritten note kholta hai. |
| 04 | `maafi.html` | **Maafi** | Sukoon-bhara ivory khat — koi shor nahi. Seedhi, sachai wali maafi, aakhir mein **Fahad** ka signature. |
| 05 | `qadr.html` | **Tumhari Qadr** | Gradient qmarquee + 5-card bento grid: hansi, sabr, dil, umeed, saath. |
| 06 | `waday.html` | **Waday** | Subah ki roshni (dawn) ka background aur teen waade: sunoonga, sach kahoonga, khayal rakhoonga. |
| 07 | `dua.html` | **Dua** | Aakhri dua: **"Naya saal mubarak ho, meri jaan"**, Fahad ka sign-off, udte hue floating hearts, **Ek chhota sa dil bhejo** button (dil ka toofan + pyari line), aur **Phir se, shuru se** replay jo wapas page 01 par le jata hai. |

Har pann ke oopar ek slim **topbar** hai: brand (wapas home), **7 dots** (kisi bhi pann par jump karein, current dot highlighted), aur **Awaaz band / Awaaz chaloo** toggle. Har pann ke neeche **Pichhla pann / Agla pann** navigation hai.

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

Phir browser mein <http://localhost:8080> kholen. `index.html` ko double-click karke bhi khol sakte hain, magar local server recommended hai.

---

## Apna banayein (personalize)

Poora text seedha HTML files mein hai — koi content file ya build step nahi. Sirf relevant file kholen aur lafz badal den:

| Kya badalna hai | Kahan |
|---|---|
| **Naam / sign-off** | `maafi.html` mein `letter__sign-name` aur `dua.html` mein `dua__signoff` — dono mein **Fahad** likha hai. |
| **Jise wish karni hai** | `dua.html` mein `<em class="dua__name">meri jaan</em>`. |
| **Hero copy (01)** | `index.html` → `.hero__title`, `.hero__sub`, `.hero__hint`, ticker ke words. |
| **Reveal copy (02)** | `naya-saal.html` → `.reveal__title`, `.reveal__sub`, `.chip`. |
| **Yaadein (03)** | `hamari-kahani.html` → chaar `.mcard` blocks. Har card mein title, caption, aur hidden note (`#note-1` … `#note-4`). Note ka button label JS badalta hai (`Band karo` / `Ek chhoti si baat padho` — `assets/js/app.js`, `initKahani`). |
| **Maafi ka khat (04)** | `maafi.html` → `.letter__title`, `.letter__lead`, `.letter__body` ke paragraphs, `.letter__sign`. |
| **Qadr (05)** | `qadr.html` → `.qmarquee` ke words aur paanch `.bento` cards. |
| **Waday (06)** | `waday.html` → teen `.vow` cards. |
| **Dua & dil ki lines (07)** | `dua.html` → `.dua__wish`, `.dua__closing`, `.dua__signline`. Heart button ki rotating lines `assets/js/app.js` → `initDua()` ke `notes` array mein hain. |
| **Curtain ke notes** | Har HTML ke `.curtain__note` mein. |
| **Page titles / meta description** | Har HTML ke `<head>` mein (titles ke saal khud update ho jate hain). |

**Zaroori:** Har HTML ke oopar `<html lang="ur-Latn" dir="ltr" class="no-js">` aur head mein ek chhoti script hai — inhe na chherain. Har pann ki body par `data-page` (jaise `home`, `reveal`, `kahani`, `maafi`, `qadr`, `waday`, `dua`) aur `data-mood` hai; JS aur CSS isi se decide karte hain ke kya chalana hai.

---

## Share karna

Folder khud ek mukammal website hai. Kisi bhi static host par chal jayegi:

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
├── hamari-kahani.html         # 03 Hamari Kahani (memory cards + notes)
├── maafi.html                 # 04 Maafi (khat)
├── qadr.html                  # 05 Tumhari Qadr (qmarquee + bento)
├── waday.html                 # 06 Waday (dawn + 3 promises)
├── dua.html                   # 07 Dua (final wish + hearts + replay)
├── README.md
└── assets/
    ├── css/
    │   ├── fonts.css          # @font-face (self-hosted woff2)
    │   ├── base.css           # tokens, reset, aurora bg, topbar, steps, sound, buttons, ticker, curtain, chapter shell
    │   ├── home.css           # 01 hero layout
    │   ├── pages.css          # 02 reveal, 03 kahani, 04 maafi
    │   └── pages-b.css        # 05 qadr, 06 waday, 07 dua
    ├── js/
    │   ├── fx.js              # Canvas engine: fireworks, gold dust, confetti (window.NY_FX)
    │   ├── audio.js           # Web Audio ambience + chimes (window.NY_AUDIO)
    │   └── app.js             # Controller: curtain, year, sound, reveals, notes, hearts, replay
    └── fonts/                 # Bricolage Grotesque, Instrument Serif (+italic), Space Grotesk, Caveat
```

Scripts har page par `defer` ke saath is order mein load hote hain: `audio.js → app.js` (aur `index.html` / `naya-saal.html` par `fx.js` bhi). Fonts self-hosted hain — koi Google Fonts request nahi.

---

## Design system (cheat sheet)

- **Fonts:** `Bricolage Grotesque` (display), `Instrument Serif` italic (romantic accents), `Space Grotesk` (body/UI), `Caveat` (handwritten notes).
- **Rang:** ink-night base (`#070512` ke aas paas), ivory text, aur electric dawn accents (amber, coral, rose, violet, cyan). Asli values `assets/css/base.css` ke `:root` tokens mein hain.
- **Mood:** har page ke `body[data-mood]` se background aur accents badalte hain (`home`, `reveal`, `kahani`, `maafi`, `qadr`, `waday`, `dua`).
- **Motion:** `html.js` par page pehle curtain ke neeche hota hai; load hone par curtain uth-ta hai (≈460ms) aur phir content reveal hota hai. Internal links (`data-nav`) curtain gira kar navigate karte hain (≈660ms). Reduced-motion mein ye sab ~40–60ms ka ho jata hai.
- **FX:** fireworks/gold dust/confetti `fx.js` canvas par chalte hain; sirf tab tak animate karte hain jab tak particles zinda hon. Counts mobile/desktop ke liye cap hain aur DPR 2 tak.
- **Sound:** **default mute.** Toggle dabane se pehle kuch create nahi hota. Web Audio se ambient pads + music-box arpeggio + chimes generate hote hain. Web Audio na ho to toggle chhup jata hai. Toggle ka label aur `aria-pressed` update hote hain; choice sirf usi visit tak rehti hai.

---

## Accessibility & fallbacks

- **Reduced motion (`prefers-reduced-motion: reduce`):** koi fireworks/confetti/flying hearts nahi, saare reveals foran visible, curtain/transition foran, sunrise static — reading kabhi block nahi hoti.
- **No-JS:** `<html class="no-js">` par curtain hidden rehta hai, hero text visible hota hai, memory notes khud-ba-khud khule rehte hain (toggle chhupa hota hai), aur oopar ek chhota `.noscript` notice dikhta hai. Har pann ka core text bina JS ke bhi parha ja sakta hai.
- **Keyboard:** sab buttons/links native `<button>`/`<a>` hain; dots par descriptive `aria-label` aur current page par `aria-current="page"`; notes par `aria-expanded` + `aria-controls`; heart note par `aria-live="polite"`; clear `:focus-visible` outlines; touch targets ≥ 44px (chhote screens par bhi).
- **Skip:** hero aur chapters mein semantic headings (`h1` ek hi, baqi `h2`), `header`/`main`/`footer`/`nav` landmarks, aur decorative elements `aria-hidden`.
- **Copy:** `lang="ur-Latn"` — Roman Urdu ke liye.

---

## Browser support

Current Chrome, Edge, Safari (iOS 15.4+) aur Firefox. Graceful degradation: `svh` ka fallback `vh`, `overflow: clip` normal flow ban jata hai, Web Animations API na ho to flying hearts skip ho jate hain, aur `IntersectionObserver` na ho to sab `.rv` foran visible ho jate hain.

---

## Credits

- Typefaces: **Bricolage Grotesque** (Mathieu Triay), **Instrument Serif** (Instrument), **Space Grotesk** (Florian Karsten), **Caveat** (Impallari Type) — sab SIL Open Font License ke tehat, self-hosted.
- Design, CSS, canvas particle engine, generative audio aur saara Roman Urdu text — is project ke liye original.
