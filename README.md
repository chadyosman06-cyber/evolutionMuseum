# Evolution Museum — MUSEUM 2046

> *The future was never written.*

An interactive web experience set in the **Museum of Human Progress**, a museum that covers 40 years of human creativity, from 2006 to 2046. Wander a rotating cloud of years, open the exhibits, read every record closely, and find the **8 altered records** hidden among the normal ones. Find them all to unlock the **Forbidden Archive**.

This is the **"Bug dans la matrice"** challenge, one of the five challenges of the **Nuit de l'Info** digital village, the French national overnight coding challenge. It is built to run on its own and plug into the larger village site.

## Highlights

- **A 3D year cloud**: 41 real buttons placed on a slowly rotating ellipsoid, with depth-based scale, blur and opacity.
- **Four themed rooms** (I–IV) of exhibits drawn as inline SVG illustrations, plus a hidden fifth space, the Forbidden Archive.
- **A detective loop**: inspect a fact, pin it as evidence, or report it as an inconsistency. Wrong reports are counted, and every exhibit can give an archive hint.
- **Era gating**: once the investigation starts, the museum seals itself and reopens one era at a time as anomalies are confirmed.
- **An investigation journal** that tracks discoveries, pinned evidence, hints used and reports.
- **Accessible by design**: fully keyboard playable, focus-trapped dialogs, `prefers-reduced-motion` support, and layouts that work down to 360 px.
- **Resilient**: works over `http(s)://`, `file://` and inside an `<iframe>`, and keeps playing from memory if `localStorage` is blocked.

## Tech

Plain **HTML, CSS and JavaScript**: no framework, no bundler and no build step. Scripts are classic `<script>` tags that share a single global, `window.M46`. Fonts load from Google Fonts without blocking rendering and fall back to system fonts when offline.

Tests are dev-only and use [Puppeteer](https://pptr.dev/) (`puppeteer-core`) driving Chrome or Edge.

## Run it

Open `challenges/bug-dans-la-matrice/index.html` directly in a browser, or serve the folder:

```bash
cd challenges/bug-dans-la-matrice
python3 -m http.server 8080
# then open http://localhost:8080/
```

Progress is saved in the browser's `localStorage`. To start over, use **Journal → Reset investigation**, or run `localStorage.removeItem('m46-state')` in the console.

## Run the tests

You need Node.js and Google Chrome or Microsoft Edge. If your browser is in an unusual location, set `CHROME_PATH`.

```bash
cd challenges/bug-dans-la-matrice/tests
npm install
npm test
```

| Suite | Covers |
|---|---|
| `journey.test.js` | The whole game from intro to "Begin again": era gating, hints, cross-references, wrong reports |
| `a11y-mobile.test.js` | Keyboard-only play, 375/360 px layouts, reduced motion, `file://`, blocked storage, iframe |
| `premortem.test.js` | "Why would it fail at the event?": bad config, corrupt saves, slow CPU, sandboxed iframe, two tabs and more |

## Project structure

```
challenges/
  bug-dans-la-matrice/
    index.html        Screens, dialogs and script tags
    css/museum.css    Design tokens, layout, animations, responsive rules
    js/
      config.js       Village link, required anomalies and years, storage key
      data.js         All content: years, rooms, exhibits, anomalies, archive text
      state.js        Saved progress and era-gating rules
      background.js   Canvas grid and particles
      timeline.js     The rotating year cloud and year panel
      rooms.js        Rooms, SVG art, exhibit modal, reporting, Forbidden Archive
      journal.js      Journal button and drawer
      app.js          Hash router, transitions, toasts, dialogs, effects
    tests/            Puppeteer browser tests
    README.md         Full module documentation
```

All content lives in `js/data.js`, so exhibits, years and hints can be edited without touching the logic.

## Configuration

The main settings are in `challenges/bug-dans-la-matrice/js/config.js`:

| Key | Purpose |
|---|---|
| `VILLAGE_URL` | Where the **← Village** link goes (default `../../index.html`) |
| `VILLAGE_TARGET` | `_top` to leave an embedding iframe, `_self` to stay inside it |
| `REQUIRED_ANOMALIES` | Anomalies needed to open the Forbidden Archive (1–8, default 8) |
| `REQUIRED_YEARS` | Distinct years to open before the investigation starts (default 5) |
| `STORAGE_KEY` | `localStorage` key for saved progress |

## Integrating into the village

Copy the `bug-dans-la-matrice/` folder into the village repo and link to it, or embed it:

```html
<a href="challenges/bug-dans-la-matrice/index.html">Bug dans la matrice</a>

<iframe src="challenges/bug-dans-la-matrice/index.html"
        style="width:100%;height:100vh;border:0"></iframe>
```

If you embed it in a sandboxed iframe, add `allow-same-origin` (so progress can be saved) and `allow-top-navigation-by-user-activation` (so **← Village** can leave the frame). This repo does not contain the village itself, so the **← Village** link returns a 404 until the village `index.html` exists at `VILLAGE_URL`.

## Full documentation

The module's own README, [`challenges/bug-dans-la-matrice/README.md`](challenges/bug-dans-la-matrice/README.md), documents the journey, era gating, hints, accessibility notes and the event checklist. It also contains the **anomaly answer key**, so **don't read it if you want to play the game unspoiled**.
