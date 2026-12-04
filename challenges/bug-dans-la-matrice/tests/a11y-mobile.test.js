/* Keyboard-only play, 375/360px layouts, reduced motion, file://, blocked storage, iframe. */
const path = require('path');
const { startServer, launch, watch, SHOTS } = require('./helpers');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
function check(c, m) { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; }

(async () => {
  const srv = await startServer();
  const URL = srv.url;
  const FILEURL = 'file:///' + path.join(__dirname, '..', 'index.html').replace(/\\/g, '/');
  const browser = await launch();
  const errors = [];
  async function newPage(vp) {
    const p = await browser.newPage();
    watch(p, errors);
    await p.setViewport(vp);
    return p;
  }

  /* ── keyboard only, desktop ── */
  const page = await newPage({ width: 1280, height: 800 });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => localStorage.clear());
  await page.goto(URL + '#intro', { waitUntil: 'domcontentloaded' });
  const active = () => page.evaluate(() => { const a = document.activeElement; return (a.className || a.tagName) + '|' + (a.textContent || '').trim().slice(0, 40); });
  async function tabTo(pred, max = 60) {
    for (let i = 0; i < max; i++) { await page.keyboard.press('Tab'); await sleep(30); if (pred(await active())) return true; }
    return false;
  }
  check(await tabTo((a) => a.includes('ENTER THE MUSEUM')), 'Tab reaches ENTER THE MUSEUM');
  await page.keyboard.press('Enter'); await sleep(900);
  check(await page.evaluate(() => location.hash) === '#timeline', 'Enter → timeline');
  const yearsKbd = ['2010', '2011', '2012', '2013', '2014'];
  for (const y of yearsKbd) {
    check(await tabTo((a) => a.startsWith('year') && a.endsWith(y), 70), 'Tab reaches year ' + y);
    await page.keyboard.press('Enter'); await sleep(350);
    const f = await active();
    if (y === '2010') check(f.includes('Open exhibition'), 'keyboard select moves focus to Open exhibition');
    await page.keyboard.press('Escape'); await sleep(350);
    const back = await active();
    if (y === '2010') check(back.endsWith('2010'), 'Escape closes panel, focus returns to year');
  }
  await page.waitForSelector('[data-action="investigate"]:not([hidden])', { timeout: 15000 });
  await sleep(200);
  check((await active()).includes('INVESTIGATE'), 'focus on INVESTIGATE');
  await page.keyboard.press('Enter'); await sleep(900);
  check(await page.evaluate(() => location.hash) === '#room-1', 'keyboard → room-1');
  check(await tabTo((a) => a.startsWith('card') && a.includes('Opening Night')), 'Tab reaches café card');
  await page.keyboard.press('Enter'); await sleep(500);
  check((await active()).includes('modal__close'), 'modal focuses close button');
  check(await tabTo((a) => a.startsWith('hotspot')), 'Tab reaches a hotspot button');
  // tab through hotspots to the device one (aria-label based)
  let found = false;
  for (let i = 0; i < 6 && !found; i++) {
    const lbl = await page.evaluate(() => document.activeElement.getAttribute('aria-label') || '');
    if (lbl.includes('Unidentified')) found = true; else { await page.keyboard.press('Tab'); await sleep(30); }
  }
  check(found, 'device hotspot reachable by keyboard');
  await page.keyboard.press('Enter'); await sleep(150);
  check(await tabTo((a) => a.includes('Report inconsistency'), 15), 'Tab reaches Report');
  await page.keyboard.press('Enter'); await sleep(300);
  check((await page.$eval('.inspect__result', (e) => e.textContent)).includes('ANOMALY CONFIRMED'), 'keyboard report confirms');
  check(await tabTo((a) => a.includes('Request archive hint'), 10), 'Tab reaches hint button');
  await page.keyboard.press('Enter'); await sleep(250);
  check((await active()).includes('Archive hint'), 'focus stays on hint button after reveal');
  check(await tabTo((a) => a.startsWith('yref') && a.endsWith('2038'), 10), 'Tab reaches 2038 cross-ref in hint');
  await page.keyboard.press('Enter'); await sleep(250);
  check((await page.$eval('.xref', (e) => e.textContent)).includes('holo-slate goes on sale'), 'keyboard cross-ref shows 2038 record');
  check((await active()).startsWith('yref'), 'focus stays on cross-ref button');
  // focus trap: many tabs stay in modal
  for (let i = 0; i < 25; i++) await page.keyboard.press('Tab');
  check(await page.evaluate(() => !!document.activeElement.closest('#exhibitModal')), 'focus trapped in modal');
  await page.keyboard.press('Escape'); await sleep(450);
  check(await page.$eval('#exhibitModal', (m) => m.hidden), 'Escape closes modal');
  check((await active()).startsWith('card'), 'focus returns to card');
  // journal by keyboard
  check(await tabTo((a) => a.includes('journal-fab')), 'Tab reaches journal button');
  await page.keyboard.press('Enter'); await sleep(500);
  check(await page.evaluate(() => location.hash) === '#journal', 'journal opens by keyboard');
  await page.keyboard.press('Escape'); await sleep(500);
  check(await page.evaluate(() => location.hash) === '#room-1', 'Escape closes journal (back to room-1)');
  // browser back button
  await page.goBack(); await sleep(700);
  check(await page.evaluate(() => location.hash) !== '#room-1', 'back button navigates (' + await page.evaluate(() => location.hash) + ')');
  await page.goForward(); await sleep(700);
  check(await page.evaluate(() => location.hash) === '#room-1', 'forward button returns to room-1');
  // locked archive
  await page.evaluate(() => { location.hash = '#archive'; }); await sleep(700);
  check((await page.$eval('.denied', (e) => e.textContent)) === 'ACCESS DENIED — 1/8 anomalies', 'archive locked screen 1/8');
  await page.screenshot({ path: SHOTS + '/20-archive-locked.png' });
  // unknown route
  await page.evaluate(() => { location.hash = '#nope'; }); await sleep(600);
  check(await page.evaluate(() => location.hash) === '#intro', 'unknown route → intro');

  /* ── 375px mobile ── */
  const m = await newPage({ width: 375, height: 740, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await m.goto(URL + '#timeline', { waitUntil: 'domcontentloaded' });
  await sleep(800);
  const overflow = async () => m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(!(await overflow()), 'no horizontal overflow (timeline 375)');
  check(await m.evaluate(() => document.querySelector('section[data-screen="timeline"]').getBoundingClientRect().top < 200), 'direct #timeline load: screen at top of page');
  check(await m.evaluate(() => { const r = document.querySelector('.year[data-year="2026"]').getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }), 'year cloud inside the 375px viewport');
  await m.screenshot({ path: SHOTS + '/30-m-timeline.png' });
  await m.evaluate(() => document.querySelector('.year[data-year="2038"]').click()); await sleep(600);
  await m.screenshot({ path: SHOTS + '/31-m-panel.png' });
  await m.evaluate(() => { location.hash = '#room-1'; }); await sleep(800);
  check(!(await overflow()), 'no horizontal overflow (room 375)');
  await m.screenshot({ path: SHOTS + '/32-m-room.png' });
  await m.evaluate(() => document.querySelector('[data-exhibit="cafe"]').click()); await sleep(600);
  check(!(await overflow()), 'no horizontal overflow (modal 375)');
  await m.screenshot({ path: SHOTS + '/33-m-modal.png' });
  await m.evaluate(() => document.querySelector('.modal__close').click()); await sleep(400);
  await m.evaluate(() => { location.hash = '#journal'; }); await sleep(600);
  await m.screenshot({ path: SHOTS + '/34-m-journal.png' });
  await m.evaluate(() => { location.hash = '#room-4'; }); await sleep(800);
  check(!(await overflow()) && !!(await m.$('.sealed')), 'sealed room at 375 (no overflow)');
  await m.screenshot({ path: SHOTS + '/36-m-sealed.png' });
  await m.evaluate(() => { location.hash = '#intro'; }); await sleep(700);
  check(!(await overflow()), 'no horizontal overflow (intro 375)');
  await m.screenshot({ path: SHOTS + '/35-m-intro.png' });
  // 360px
  await m.setViewport({ width: 360, height: 700, isMobile: true, hasTouch: true });
  await m.evaluate(() => { location.hash = '#room-3'; }); await sleep(700);
  check(!(await overflow()), 'no horizontal overflow (room 360)');

  /* ── reduced motion ── */
  const r = await newPage({ width: 1280, height: 800 });
  await r.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await r.goto(URL + '#timeline', { waitUntil: 'domcontentloaded' });
  const t1 = await r.$eval('.year[data-year="2020"]', (e) => e.style.transform); await sleep(800);
  const t2 = await r.$eval('.year[data-year="2020"]', (e) => e.style.transform);
  check(t1 === t2, 'reduced motion: cloud does not auto-rotate');

  /* ── file:// ── */
  const f = await newPage({ width: 1280, height: 800 });
  await f.goto(FILEURL + '#timeline', { waitUntil: 'domcontentloaded' });
  await sleep(800);
  check(await f.$$eval('.year', (b) => b.length) === 41, 'file:// works (41 years)');

  /* ── storage unavailable ── */
  const s = await newPage({ width: 1280, height: 800 });
  await s.evaluateOnNewDocument(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } });
  });
  await s.goto(URL + '#timeline', { waitUntil: 'domcontentloaded' });
  await s.evaluate(() => document.querySelector('.year[data-year="2010"]').click()); await sleep(300);
  check((await s.$eval('#tlHint', (e) => e.textContent)).startsWith('Archives explored: 1/5'), 'works with storage blocked (in-memory)');

  /* ── iframe embed ── */
  const i = await newPage({ width: 1280, height: 800 });
  await i.setContent('<iframe src="' + URL + '#timeline" style="width:1000px;height:700px;border:0"></iframe>');
  await sleep(1500);
  const fr = i.frames()[1];
  check(fr && (await fr.$$eval('.year', (b) => b.length)) === 41, 'works inside an iframe');

  console.log('\nErrors:', errors.length ? errors : 'none');
  if (errors.length) fails++;
  await browser.close();
  srv.close();
  console.log(fails ? fails + ' FAILURE(S)' : 'ALL CHECKS PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('CRASH', e); process.exit(2); });
