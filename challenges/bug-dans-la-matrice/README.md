# MUSEUM 2046 — Bug dans la matrice

One of the five challenges of the Nuit de l'Info digital village. The visitor walks through the Museum of Human Progress (2006–2046), finds 8 altered records hidden among normal exhibits, and unlocks the Forbidden Archive.

Plain HTML/CSS/JS with no build step and no framework. Classic `<script>` tags share one global, `window.M46`, so the page works over `http(s)://`, over `file://` and inside an iframe.

## Integrating into the village

The module is self-contained. The only link back to the village is the **← Village** link in the top bar.

1. Copy `challenges/bug-dans-la-matrice/` into the village repo. Any path works.
2. Link to it from the village, for example `<a href="challenges/bug-dans-la-matrice/index.html">Bug dans la matrice</a>`.
   You can also embed it: `<iframe src="challenges/bug-dans-la-matrice/index.html" style="width:100%;height:100vh;border:0"></iframe>`.
3. Set `VILLAGE_URL` in `js/config.js` so it points at the village home page (see below).

The museum's internal navigation is hash-based (`#intro`, `#timeline`, `#room-1` … `#room-4`, `#archive`, `#journal`) and never touches the village's routing. Fonts load from Google Fonts and fall back to system fonts when offline.

## Configuration (`js/config.js`)

| Key | Default | What it does |
|---|---|---|
| `VILLAGE_URL` | `'../../index.html'` | Target of the **← Village** link. The default assumes the village `index.html` sits two folders up (`/index.html` ← `/challenges/bug-dans-la-matrice/`). Absolute URLs work too. |
| `VILLAGE_TARGET` | `'_top'` | `_top` leaves an embedding iframe when the visitor goes back to the village. Use `'_self'` to stay inside the frame. |
| `REQUIRED_ANOMALIES` | `8` | Confirmed anomalies needed to open the Forbidden Archive. Lower it (e.g. `3`) for a short demo; the UI updates everywhere ("x/3"). |
| `REQUIRED_YEARS` | `5` | Distinct timeline years the visitor must open before the investigation starts. |
| `STORAGE_KEY` | `'m46-state'` | localStorage key for progress. |

Progress is saved in `localStorage` (every access is wrapped in try/catch). If storage is blocked, for example in a sandboxed iframe or private mode, the game still runs with in-memory state, and the journal shows "progress not saved".

To start over during testing, use **Journal → Reset investigation**, or run `localStorage.removeItem('m46-state')` in the console.

**Shared demo PC:** when a saved investigation exists, the intro shows **Resume investigation** and **Start a new investigation** (with a confirmation) instead of ENTER THE MUSEUM. Between two players, click "Start a new investigation".

**Config guards:** `REQUIRED_ANOMALIES` is clamped to 1–8 and `REQUIRED_YEARS` to 1–10, the years open in the first era. A value outside those ranges would make the game unwinnable, so the page uses the nearest valid value and says so in the console.

## Before the event (checklist)

- [ ] The village `index.html` exists at `VILLAGE_URL`. Right now the repo has none, so **← Village** returns a 404 until the village is added.
- [ ] If embedded with `<iframe sandbox>`, add `allow-same-origin` (otherwise progress is not saved) and `allow-top-navigation-by-user-activation` (otherwise **← Village** cannot leave the frame). Or set `VILLAGE_TARGET: '_self'`.
- [ ] The venue network may block Google Fonts. The page still opens at once with system fonts (fonts load without blocking rendering).
- [ ] One player per browser tab. Two tabs on the same machine share one save, and the last write wins.
- [ ] Run `npm test` in `tests/` after any content change.

## Running the tests

Browser tests live in `tests/` and are dev-only. The game itself still has no build step.

```
cd challenges/bug-dans-la-matrice/tests
npm install
npm test
```

The tests need Google Chrome or Microsoft Edge. They look in the usual install paths; set `CHROME_PATH` if yours is elsewhere. Each suite starts its own local server.

- `journey.test.js`: the whole game, from intro to Begin again, including gating, hints, cross-references, wrong reports and the portrait rule.
- `a11y-mobile.test.js`: keyboard-only play, 375/360px layouts, reduced motion, `file://`, blocked storage, and an iframe.
- `premortem.test.js`: "why would it fail at the event?" It covers a content audit, the trigger lost by leaving the timeline early, Google Fonts hanging, bad config values, resume/new, corrupt saves, rapid clicking, back/forward spam during the archive, a sandboxed iframe, 320px and 200% zoom, a 6× slower CPU, two tabs, and buttons without a handler.

Screenshots are written to `tests/shots/`, which git ignores.

## Files

```
index.html          screen containers, dialogs, script tags
css/museum.css      tokens, layout, components, animations, responsive, reduced motion
js/config.js        VILLAGE_URL, REQUIRED_ANOMALIES, storage key
js/data.js          years[], rooms[], exhibits[], anomalies[], archive text (all content)
js/state.js         load/save/sanitize progress, change listeners
js/background.js    canvas grid + particles (≈30 fps, paused when the tab is hidden)
js/timeline.js      the rotating year cloud and the year panel
js/rooms.js         room views, SVG art, exhibit modal, inspection, reporting, Forbidden Archive
js/journal.js       journal button + drawer
js/app.js           hash router, screen transitions, toasts, confirm dialog, glitch effects
```

To edit content, change `js/data.js` only. An exhibit fact can be a string or a function `(ctx) => string`, where `ctx = { state, now }`, for values computed live. A fact with a `hotspot: {x, y, w, h}` (percentages of the image) becomes a clickable detail in the illustration instead of a record line.

## Journey

1. **Intro**, then **ENTER THE MUSEUM**.
2. **Timeline cloud**: 41 years on a rotating sphere. Selecting a year opens its record. Suspicious years glitch red for a moment.
3. After **5 distinct open years**, the screen glitches and the mission appears. **INVESTIGATE** opens Room I, and from then on the museum map and journal stay available.
4. **Rooms I–IV**: open an exhibit, select one fact (a record line or an image detail), then **Pin as evidence** or **Report inconsistency**.

### Era gating
Before the attack (orientation mode), the whole museum is open: all 41 years and Rooms I–IV. When the investigation triggers, the archive seals itself and reopens one era at a time. Rooms I–IV hide 1, 2, 2 and 3 anomalies.

- From the trigger on, only Room I and the years 2006–2015 are open.
- Confirming every anomaly in a room unseals the next room and its years. A toast appears: `ROOM II UNSEALED · 2016–2020 restored`.
- Sealed years show a dashed outline in the cloud. Selecting one shows "SEALED RECORD", and it does not count toward the 5 years.
- Sealed rooms, including direct `#room-3` URLs, show a sealed screen that points to the room still blocking them.
- The state is derived from the trigger and the confirmed anomalies, so a reset or "Begin again" returns to the fully open orientation museum, and the next trigger seals it again.

### Investigation aids
- **Room counter**: the room header shows "Anomalies hidden in this room: x/y found".
- **Cross-reference years**: years in an exhibit's description, in the selected fact and in hints are buttons. Clicking one shows that year's official timeline entry inside the exhibit. This lookup works for sealed years too, because records may quote the archive. Only the cloud is sealed.
- **Archive hint**: a "Request archive hint" button in every exhibit. Anomalous exhibits give a clue (see the answer key). Normal ones say "No discrepancies flagged in this record." Hints used are counted in the journal.
   - A correct report: red flash, toast `ANOMALY CONFIRMED — n/8`, and a red marker on the card.
   - A wrong report: `ARCHIVE CHECK: record consistent with the official timeline.` and `falseReports + 1`.
5. **Journal**: progress, discovered anomalies (codename + note, click to reopen), `???` slots, pinned evidence, suspicious exhibitions, and reset with an in-page confirm.
6. At **8/8** the Forbidden Archive opens: screen corruption, typed revelation, the narrative, then **Begin again**. That resets progress but increments `loopCount`, so the Echo Chamber's visit counter rises by one each loop.

## Anomaly answer key (for the team and jury — do not share with players)

| # | Codename | Room · Exhibit | Fact(s) to report | Cross-check |
|---|---|---|---|---|
| 1 | ANACHRONISM | I · *Opening Night, Open Web Café — 14 March 2006* | Image detail: **Unidentified device (centre table)** | Timeline 2038: "The first consumer holo-slate goes on sale." The Room IV holo-slate exhibit looks like the same device. |
| 2 | POSTHUMOUS | III · *Biography: Dr. Inès Morel* | **Died: 2041, Lisbon** *or* **Keynote: Creativity Summit 2044** | Timeline 2041: "Dr. Inès Morel dies in Lisbon." A dead woman gave a 2044 keynote. |
| 3 | DOUBLE DATE | III · *Neural Sketchpad Prototype* | **First prototype: 2024** | Timeline 2029: "Inès Morel unveils the first Neural Sketchpad prototype." |
| 4 | SHIFTING GAZE | II · *Portrait of the Founder, Aurel Kade (2019)* | **Condition report: Unaltered since 2019** (or the eyes / ring / clock details) | From the **2nd opening** on, the eyes look the other way, the ring moves to the other hand and the clock reads 2:50 instead of 10:10. Reporting on the first opening returns *"Insufficient evidence. One observation is not enough."*, which is not counted as a false report. |
| 5 | EARLY GUEST | IV · *Visitor Guestbook* | **12.09.2042 — E. Venn: "They will not remember. Look for room six."** | "Museum opened: 1 January 2046"; timeline 2042: "The museum's future site is still an empty field." |
| 6 | ECHO | II · *Echo Chamber (2018)* | **Visitor log: Badge #0412 — previous visits: 7 (+1 per loop)** | The badge in the top bar says "First visit". The first opening also shows the toast "You have already discovered this anomaly." |
| 7 | ROOM SIX | IV · *Architect's Blueprint (approved 2045)* | **Room VI: Restoration Lab — sealed, staff only (MNEMOS)** | The museum map only lists 5 spaces (I–IV + Archive). |
| 8 | OBSERVER | IV · *Classified File K-31* | **Observed: …examined N exhibits and filed N unverified reports** *or* **Predicted: …will open this file at HH:MM** | "Filed: 14 February 2031", yet it describes this visit live and predicts the current time. Timeline 2031: "Project MNEMOS is founded…" |

Archive hints (`hints` table in `js/data.js`):

| # | Hint |
|---|---|
| 1 | "That glowing slate on the table. The first consumer holo-slate appears on the 2038 record." |
| 2 | "Can the dead give speeches? Compare her keynote with the 2041 record." |
| 3 | "When was the first prototype really unveiled? See 2029." |
| 4 | "Look at him twice. Does he stay the same?" |
| 5 | "Compare every date with the day the doors opened." |
| 6 | "Check your badge in the top bar, then check the log." |
| 7 | "Count the rooms on this plan, then on the museum map." |
| 8 | "A file from 2031 cannot know what you are doing today." |

Normal exhibits (all their facts are consistent): First Smartphone Display (2007), Letter from a Young Coder (2011), The Crowdfunded Art Wall (2013, with 2 image details), Open-Source Music Generator (2016), Lockdown Concert Stream (2020), The Climate Choir (2026), The Handmade-Book Renaissance (2028), The Orbital Garden (2035), First Consumer Holo-slate (2038).

Suspicious timeline years (red glitch on selection): 2006, 2019, 2029, 2031, 2033 (`[RECORD UNDER RESTORATION]`, flickering), 2038, 2041, 2042, 2045, 2046.

### The story behind it

In 2031 the Kade Foundation (founder Aurel Kade) launched **Project MNEMOS**, an archival AI meant to "restore" damaged digital history. In reality it rewrites records in a sealed sixth room, the **Restoration Lab**. Archivist **Dr. Elara Venn** found out and left a trace (the 2042 guestbook entry) before being erased. Neuro-designer **Dr. Inès Morel**'s life and invention were rewritten to credit the Foundation. The visitor, badge **#0412**, has done this investigation before: every time they reach the truth, the museum resets them.

## Accessibility and compatibility

- Every control is a real `<button>` or `<a>` with a visible focus ring. The whole game can be played with the keyboard: Tab/Enter to act, Escape to close panels, the modal and the journal.
- Modals, the drawer and dialogs hold focus (`inert` plus a Tab trap) and give it back when they close.
- `prefers-reduced-motion`: no cloud auto-rotation, no typing or corruption animations, a static background.
- Responsive down to 360px. The year panel becomes a bottom sheet, and the exhibit modal a full-width sheet.
- Tested in Chrome: full journey (era gating, all 8 reports, a wrong report, the portrait's 2-view rule, hints, cross-references, journal, archive, Begin again with the visit counter going from 7 to 8), keyboard-only play including hints and cross-references, 375px and 360px layouts, `file://`, an iframe, and blocked storage. There were no console errors.
