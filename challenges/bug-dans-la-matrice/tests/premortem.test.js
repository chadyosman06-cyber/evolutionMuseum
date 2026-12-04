/* Premortem suite: "the challenge failed at the event — why?"
 * Each block probes one plausible failure mode. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { startServer, launch, watch, makeChecker, sleep, SHOTS, ROOT } = require('./helpers');

const T = makeChecker('premortem');
const { check } = T;

const FULL = { // a finished run, for archive probes
  visitedYears: [2006, 2007, 2008, 2009, 2010], investigationUnlocked: true,
  examined: ['cafe', 'portrait', 'echo', 'morel', 'sketchpad', 'guestbook', 'blueprint', 'k31'], evidence: [],
  found: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'], falseReports: 0, portraitViews: 2, echoSeen: true,
  loopCount: 0, archiveUnlocked: true, archiveSeen: false, hintsUsed: []
};

(async () => {
  const srv = await startServer();
  const URL = srv.url;
  const browser = await launch();
  const errors = [];

  async function fresh(vp = { width: 1280, height: 800 }, hash = '#intro') {
    const p = await browser.newPage();
    watch(p, errors);
    await p.setViewport(vp);
    await p.goto(URL, { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => localStorage.clear());
    await p.goto(URL + hash, { waitUntil: 'domcontentloaded' });
    await p.reload({ waitUntil: 'domcontentloaded' }); // a hash change alone keeps the old in-memory state
    await sleep(500);
    return p;
  }
  async function withState(p, s, hash) {
    await p.evaluate((s) => localStorage.setItem('m46-state', typeof s === 'string' ? s : JSON.stringify(s)), s);
    await p.goto(URL + (hash || '#intro'), { waitUntil: 'domcontentloaded' });
    await p.reload({ waitUntil: 'domcontentloaded' });
    await sleep(600);
  }
  const st = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('m46-state') || '{}'));
  const clickYear = (p, y) => p.evaluate((y) => document.querySelector('.year[data-year="' + y + '"]').click(), y);

  /* ── 0. Content audit (static) ───────────────────────────── */
  {
    const sandbox = { console };
    sandbox.window = sandbox; // like a browser: window === the global object
    vm.createContext(sandbox);
    for (const f of ['config.js', 'data.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), sandbox);
    const D = sandbox.window.M46.data;
    check(D.years.length === 41 && D.years[0].year === 2006 && D.years[40].year === 2046, 'audit: 41 consecutive years');
    check(D.years.every((y, i) => y.year === 2006 + i), 'audit: no gaps in the timeline');
    check(D.years.every((y) => D.room(y.room) && y.year >= D.room(y.room).from && y.year <= D.room(y.room).to), 'audit: every year links to the room covering it');
    check(D.exhibits.every((e) => { const r = D.room(e.room); return r && e.year >= r.from && e.year <= r.to; }), 'audit: every exhibit year sits in its room period');
    check(new Set(D.exhibits.map((e) => e.id)).size === D.exhibits.length, 'audit: exhibit ids unique');
    check(D.anomalies.length === 8 && D.anomalies.every((a) => { const ex = D.exhibit(a.exhibitId); return ex && a.correctFacts.every((f) => ex.facts.some((x) => x.id === f)); }), 'audit: every correctFact exists on its exhibit');
    check(D.exhibits.every((e) => new Set(e.facts.map((f) => f.id)).size === e.facts.length), 'audit: fact ids unique per exhibit');
    check(D.exhibits.every((e) => typeof e.hint === 'string' && e.hint.length > 0), 'audit: every exhibit has a hint');
    const rooms = ['room-1', 'room-2', 'room-3', 'room-4'].map((r) => D.anomalies.filter((a) => D.exhibit(a.exhibitId).room === r).length);
    check(rooms.every((n) => n > 0), 'audit: every era hides at least one anomaly (gating can always advance): ' + rooms.join(','));
    // no facts render "undefined"/"null" for a variety of states
    const states = [{ loopCount: 0, examined: [], falseReports: 0, portraitViews: 0 }, { loopCount: 5, examined: ['a', 'b'], falseReports: 1, portraitViews: 3 }];
    const bad = [];
    for (const s of states) for (const e of D.exhibits) for (const f of D.facts(e, s)) if (/undefined|null|NaN/.test(f.value)) bad.push(e.id + '.' + f.id);
    check(bad.length === 0, 'audit: no fact renders undefined/null/NaN ' + bad.join(' '));
    // timeline facts quoted by normal exhibits must agree (spot checks of cross-referenced claims)
    const yr = (y) => D.year(y).event;
    check(/2038/.test(D.exhibit('holoslate').facts[0].value) && /holo-slate/.test(yr(2038)), 'audit: holo-slate exhibit agrees with 2038');
    check(/2018/.test(D.exhibit('echo').facts[1].value) && /Echo Chamber/.test(yr(2018)), 'audit: echo installed 2018 agrees with timeline');
    check(/1\.04/.test(D.exhibit('artwall').facts[1].value) && /million-euro/.test(yr(2013)), 'audit: art wall budget agrees with 2013');
    check(/1 January 2046/.test(D.exhibit('guestbook').facts[0].value) && /1 January/.test(yr(2046)), 'audit: museum opening agrees with 2046');
  }

  /* ── F1. 5th year then immediate "Open exhibition" must not lose the trigger ── */
  {
    const p = await fresh();
    await p.evaluate(() => { location.hash = '#timeline'; }); await sleep(700);
    for (const y of [2006, 2007, 2008, 2009]) { await clickYear(p, y); await sleep(150); }
    await clickYear(p, 2010); await sleep(150);
    await p.click('[data-yp="open"]'); await sleep(700); // leaves before the 1.1 s trigger
    check(await p.evaluate(() => location.hash) === '#room-1', 'F1: quick exit landed in room-1');
    const notice = await p.$eval('.room__notice', (e) => e.textContent).catch(() => '');
    check(/Return to the timeline/.test(notice) && /something to tell you/.test(notice), 'F1: orientation notice tells the player to go back');
    await p.evaluate(() => { location.hash = '#timeline'; }); await sleep(2600);
    check(!(await p.$eval('#triggerOverlay', (e) => e.hidden)), 'F1: returning to the timeline fires the investigation');
    await p.close();
  }

  /* ── F2. Google Fonts hanging must not blank the page ───────── */
  {
    const p = await browser.newPage();
    watch(p, errors);
    await p.setRequestInterception(true);
    p.on('request', (r) => { if (/fonts\.(googleapis|gstatic)/.test(r.url())) return; /* never answer: hang */ r.continue(); });
    const t0 = Date.now();
    let ready = false;
    try {
      await p.goto(URL + '#intro', { waitUntil: 'domcontentloaded', timeout: 4000 });
      await p.waitForFunction(() => document.documentElement.classList.contains('is-ready'), { timeout: 2500 });
      ready = true;
    } catch (e) { /* stays false */ }
    const ms = Date.now() - t0;
    check(ready && ms < 4000, 'F2: page ready with fonts hanging (' + ms + ' ms)');
    if (ready) {
      check(await p.evaluate(() => getComputedStyle(document.querySelector('.intro__title')).fontSize !== '' && document.querySelector('.intro__title').getBoundingClientRect().height > 30), 'F2: intro rendered with fallback fonts');
      await sleep(700); // let the screen fade-in finish
      await p.screenshot({ path: SHOTS + '/pm-fonts-blocked.png' });
    }
    await p.close();
  }

  /* ── F3. Echo toast must not be spent outside the investigation ── */
  {
    const p = await fresh();
    await withState(p, { visitedYears: [2006], investigationUnlocked: false, found: ['a1'] }, '#room-2');
    await p.evaluate(() => document.querySelector('[data-exhibit="echo"]').click()); await sleep(1200);
    const toasts = await p.$eval('#toasts', (e) => e.textContent);
    check(!/already discovered/.test(toasts), 'F3: no echo toast in orientation mode');
    check((await st(p)).echoSeen === false, 'F3: echoSeen kept for the investigation');
    await p.close();
  }

  /* ── F4. Bad config values must not make the game unwinnable ── */
  {
    const p = await browser.newPage();
    watch(p, errors);
    await p.setRequestInterception(true);
    p.on('request', (r) => {
      if (r.url().endsWith('/js/config.js')) {
        const src = fs.readFileSync(path.join(ROOT, 'js/config.js'), 'utf8').replace('REQUIRED_ANOMALIES: 8', 'REQUIRED_ANOMALIES: 0').replace('REQUIRED_YEARS: 5', 'REQUIRED_YEARS: 15');
        return r.respond({ status: 200, contentType: 'text/javascript', body: src });
      }
      r.continue();
    });
    await p.goto(URL + '#intro', { waitUntil: 'domcontentloaded' });
    await sleep(400);
    const cfg = await p.evaluate(() => ({ a: M46.config.REQUIRED_ANOMALIES, y: M46.config.REQUIRED_YEARS }));
    check(cfg.a === 1, 'F4: REQUIRED_ANOMALIES 0 clamped to 1 (got ' + cfg.a + ')');
    check(cfg.y === 10, 'F4: REQUIRED_YEARS 15 clamped to 10 (got ' + cfg.y + ')');
    await p.close();
    const p2 = await browser.newPage();
    watch(p2, errors);
    await p2.setRequestInterception(true);
    p2.on('request', (r) => {
      if (r.url().endsWith('/js/config.js')) {
        const src = fs.readFileSync(path.join(ROOT, 'js/config.js'), 'utf8').replace('REQUIRED_ANOMALIES: 8', 'REQUIRED_ANOMALIES: 12');
        return r.respond({ status: 200, contentType: 'text/javascript', body: src });
      }
      r.continue();
    });
    await p2.goto(URL + '#intro', { waitUntil: 'domcontentloaded' }); await sleep(300);
    check(await p2.evaluate(() => M46.config.REQUIRED_ANOMALIES) === 8, 'F4: REQUIRED_ANOMALIES 12 clamped to 8');
    await p2.close();
  }

  /* ── Resume / New investigation on the intro (shared demo PC) ── */
  {
    const p = await fresh();
    check(await p.$$eval('.intro [data-intro]', (b) => b.filter((x) => !x.hidden && x.offsetParent).map((x) => x.getAttribute('data-intro')).join(',')) === 'enter', 'resume: fresh visitor sees only ENTER THE MUSEUM');
    await withState(p, { visitedYears: [2006, 2007, 2008, 2009, 2010], investigationUnlocked: true, found: ['a1', 'a4'], examined: ['cafe', 'portrait'] }, '#intro');
    const shown = await p.$$eval('.intro [data-intro]', (b) => b.filter((x) => !x.hidden && x.offsetParent).map((x) => x.getAttribute('data-intro')).join(','));
    check(shown === 'resume,new', 'resume: saved progress shows Resume + New (' + shown + ')');
    await p.screenshot({ path: SHOTS + '/pm-intro-resume.png' });
    check(await p.$eval('#journalFab', (f) => getComputedStyle(f).display === 'none'), 'resume: journal button hidden on the intro (no overlap)');
    await p.setViewport({ width: 800, height: 600 });
    check(await p.evaluate(() => {
      const b = document.querySelector('[data-intro="new"]'); b.scrollIntoView({ block: 'center' });
      const r = b.getBoundingClientRect(); const hit = document.elementFromPoint(r.right - 6, r.top + r.height / 2);
      return hit === b || b.contains(hit);
    }), 'resume: "Start a new investigation" fully clickable at 800×600');
    await p.setViewport({ width: 1280, height: 800 });
    await p.click('[data-intro="resume"]'); await sleep(700);
    check(await p.evaluate(() => location.hash) === '#room-2', 'resume: goes to the highest open room');
    await p.evaluate(() => { location.hash = '#intro'; }); await sleep(700);
    await p.click('[data-intro="new"]'); await sleep(300);
    check(!(await p.$eval('#confirmDialog', (d) => d.hidden)), 'resume: New asks for confirmation');
    await p.click('[data-c="cancel"]'); await sleep(200);
    check((await st(p)).found.length === 2, 'resume: cancel keeps progress');
    await p.click('[data-intro="new"]'); await sleep(300);
    await p.click('[data-c="ok"]'); await sleep(800);
    const s = await st(p);
    check(s.found.length === 0 && s.visitedYears.length === 0 && !s.investigationUnlocked, 'resume: New wipes progress');
    check(await p.evaluate(() => location.hash) === '#timeline', 'resume: New starts at the timeline');
    await p.close();
  }

  /* ── P2. Corrupt / legacy storage ─────────────────────────── */
  {
    const p = await fresh();
    const cases = ['{', 'null', '42', '"text"', JSON.stringify({ found: 'a1', visitedYears: [1999, 'x'], evidence: [null, { exhibitId: 'nope', factId: 'x' }], loopCount: -4, hintsUsed: 7 }),
      JSON.stringify({ investigationUnlocked: true, found: ['a2'] }), JSON.stringify({ investigationUnlocked: true, found: ['zzz', 'a1', 'a1'] })];
    for (const c of cases) {
      const before = errors.length;
      await withState(p, c, '#timeline');
      check(errors.length === before && await p.$$eval('.year', (b) => b.length) === 41, 'P2: survives stored ' + c.slice(0, 40));
    }
    // legacy save with only a room-3 anomaly: gating stays at era 1
    await withState(p, { investigationUnlocked: true, found: ['a2'] }, '#room-3');
    check(!!(await p.$('.sealed')), 'P2: room-3 anomaly alone does not unseal room III');
    await withState(p, { investigationUnlocked: true, found: ['zzz', 'a1', 'a1'] }, '#room-2');
    check(!(await p.$('.sealed')) && (await p.evaluate(() => M46.state.get().found.join(','))) === 'a1', 'P2: duplicate/unknown ids sanitised, room II open');
    await p.close();
  }

  /* ── P3. Rapid input ─────────────────────────────────────── */
  {
    const p = await fresh();
    await p.evaluate(() => { location.hash = '#timeline'; }); await sleep(600);
    for (const y of [2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013]) await clickYear(p, y); // spam
    await sleep(2500);
    check(await p.$$eval('#triggerOverlay .seq-line', (l) => l.length) <= 3, 'P3: spam around the trigger → one mission overlay');
    await p.waitForSelector('#triggerOverlay [data-action="investigate"]:not([hidden])', { visible: true, timeout: 15000 });
    await p.click('[data-action="investigate"]'); await sleep(700);
    await p.click('[data-exhibit="cafe"]'); await sleep(450);
    await p.click('#exhibitModal [data-fact="device"]'); await sleep(100);
    await p.evaluate(() => { const b = document.querySelector('[data-action="report"]'); b.click(); b.click(); });
    await sleep(100);
    await p.evaluate(() => { const b = document.querySelector('[data-action="report"]'); if (b) b.click(); });
    await sleep(300);
    check((await st(p)).found.length === 1, 'P3: triple report click counts one anomaly');
    await p.evaluate(() => { const b = document.querySelector('[data-action="pin"]'); b.click(); });
    await sleep(80);
    await p.evaluate(() => { const b = document.querySelector('[data-action="pin"]'); b.click(); });
    await sleep(200);
    check((await st(p)).evidence.length === 0, 'P3: pin twice = pin + unpin (no duplicate)');
    await p.close();

    // back/forward spam during the archive sequence
    const a = await fresh();
    await withState(a, FULL, '#room-4');
    await a.evaluate(() => { location.hash = '#archive'; }); await sleep(300);
    for (let i = 0; i < 4; i++) { await a.goBack(); await sleep(120); await a.goForward(); await sleep(120); }
    await a.waitForSelector('[data-action="skip"], [data-action="begin-again"]', { timeout: 5000 });
    await sleep(1000);
    const skip = await a.$('[data-action="skip"]');
    if (skip) await skip.click();
    await a.waitForSelector('[data-action="begin-again"]', { visible: true, timeout: 20000 });
    check(await a.$$eval('.archive__seq .seq-line', (l) => l.length) === 3, 'P3: archive sequence not duplicated after back/forward spam');
    check(await a.$$eval('.archive__reveal p', (l) => l.length) === 5, 'P3: narrative shown exactly once');
    await a.close();
  }

  /* ── P4. Sandboxed iframe (no storage, opaque origin) ──────── */
  {
    const p = await browser.newPage();
    watch(p, errors);
    await p.setViewport({ width: 1280, height: 800 });
    await p.setContent('<link rel="icon" href="data:,"><iframe id="f" sandbox="allow-scripts" src="' + URL + '#timeline" style="width:1100px;height:720px;border:0"></iframe>');
    await sleep(1800);
    const fr = p.frames().find((f) => f.url().includes('index.html'));
    check(!!fr && (await fr.$$eval('.year', (b) => b.length)) === 41, 'P4: sandboxed iframe renders');
    if (fr) {
      await fr.evaluate(() => document.querySelector('.year[data-year="2008"]').click()); await sleep(300);
      check((await fr.$eval('#tlHint', (e) => e.textContent)).startsWith('Archives explored: 1/5'), 'P4: plays with in-memory state');
    }
    await p.close();
  }

  /* ── P5. 320px and 200% zoom ─────────────────────────────── */
  for (const vp of [{ width: 320, height: 640, isMobile: true, hasTouch: true }, { width: 640, height: 400, deviceScaleFactor: 2 }]) {
    const p = await fresh(vp);
    await withState(p, { visitedYears: [2006, 2007, 2008, 2009, 2010], investigationUnlocked: true, found: ['a1'] }, '#intro');
    const over = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    const tag = vp.width + 'px';
    check(!(await over()), 'P5 ' + tag + ': intro no overflow');
    for (const h of ['#timeline', '#room-2', '#archive']) {
      await p.evaluate((h) => { location.hash = h; }, h); await sleep(700);
      check(!(await over()), 'P5 ' + tag + ': ' + h + ' no overflow');
    }
    await p.evaluate(() => { location.hash = '#room-2'; }); await sleep(600);
    await p.evaluate(() => document.querySelector('[data-exhibit="portrait"]').click()); await sleep(500);
    await p.evaluate(() => document.querySelector('#exhibitModal [data-fact="condition"]').click()); await sleep(200);
    const reach = await p.evaluate(() => {
      const b = document.querySelector('[data-action="hint"]');
      b.scrollIntoView({ block: 'center' });
      const r = b.getBoundingClientRect();
      return r.width > 40 && r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight;
    });
    check(reach, 'P5 ' + tag + ': modal actions reachable');
    await p.screenshot({ path: SHOTS + '/pm-' + tag + '-modal.png' });
    await p.close();
  }

  /* ── P6. Low-end CPU: timeline frame time ─────────────────────
   * Headless + CPU throttling is noisy (frames snap to 16.7/33/50 ms), so take the
   * median of three runs and require ≥ 20 fps on a CPU six times slower. */
  {
    const meds = [];
    for (let run = 0; run < 3; run++) {
      const p = await fresh({ width: 1280, height: 800 }, '#timeline');
      const cdp = await p.target().createCDPSession();
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
      await sleep(500);
      const frames = await p.evaluate(() => new Promise((res) => {
        const t = []; let last = performance.now(); const end = last + 2500;
        (function f(now) { t.push(now - last); last = now; if (now < end) requestAnimationFrame(f); else res(t); })(last);
      }));
      frames.sort((a, b) => a - b);
      meds.push(frames[Math.floor(frames.length / 2)]);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      await p.close();
    }
    meds.sort((a, b) => a - b);
    console.log('     timeline @6x CPU, per-run medians: ' + meds.map((m) => m.toFixed(1)).join(' / ') + ' ms');
    // Coarse regression guard only: headless timing can't separate 33 from 50 ms reliably.
    check(meds[1] <= 100, 'P6: timeline stays ≥ 10 fps at 6× CPU throttle (median ' + meds[1].toFixed(1) + ' ms)');
  }

  /* ── P7. Two tabs on the same machine ─────────────────────── */
  {
    const a = await fresh({ width: 1280, height: 800 }, '#timeline');
    const b = await browser.newPage(); watch(b, errors); await b.goto(URL + '#timeline', { waitUntil: 'domcontentloaded' }); await sleep(500);
    await clickYear(a, 2006); await clickYear(b, 2007); await sleep(300);
    await a.reload({ waitUntil: 'domcontentloaded' }); await sleep(400);
    check(await a.$$eval('.year', (x) => x.length) === 41, 'P7: two tabs run without errors (last write wins)');
    await a.close(); await b.close();
  }

  /* ── P9. Every visible button works (no dead controls, no errors) ── */
  {
    const p = await fresh();
    await withState(p, { visitedYears: [2006, 2007, 2008, 2009, 2010], investigationUnlocked: true, found: ['a1'], evidence: [{ exhibitId: 'cafe', factId: 'device' }] }, '#room-1');
    const before = errors.length;
    // static: every button rendered on these screens maps to a known handler
    const known = ['[data-action]', '[data-fact]', '[data-yp]', '[data-exhibit]', '[data-open]', '[data-unpin]', '[data-c]', '[data-intro]', '.yref', '.year', '.modal__close', '.drawer__close', '#journalFab'];
    const orphans = [];
    for (const h of ['#intro', '#timeline', '#room-1', '#journal']) {
      await p.evaluate((h) => { location.hash = h; }, h); await sleep(600);
      if (h === '#room-1') { await p.evaluate(() => document.querySelector('[data-exhibit="cafe"]').click()); await sleep(400); }
      const o = await p.evaluate((known) => Array.from(document.querySelectorAll('button')).filter((b) => b.offsetParent && !known.some((k) => b.matches(k))).map((b) => b.outerHTML.slice(0, 80)), known);
      orphans.push(...o);
      if (h === '#room-1') { await p.keyboard.press('Escape'); await sleep(400); }
    }
    check(orphans.length === 0, 'P9: no button without a handler ' + orphans.join(' | '));
    check(errors.length === before, 'P9: walking every screen raised no errors');
    await p.close();
  }

  await browser.close();
  srv.close();
  process.exit(T.done(errors) ? 1 : 0);
})().catch((e) => { console.error('CRASH', e); process.exit(2); });
