/* Full journey: intro → timeline → trigger → gated rooms → 8 anomalies → archive → Begin again. */
const { startServer, launch, watch, SHOTS } = require('./helpers');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
function check(cond, msg) { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) fails++; }

(async () => {
  const srv = await startServer();
  const URL = srv.url;
  const browser = await launch();
  const page = await browser.newPage();
  const errors = [];
  watch(page, errors);
  await page.setViewport({ width: 1366, height: 850 });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => localStorage.clear());
  await page.goto(URL + '#intro', { waitUntil: 'domcontentloaded' });
  await sleep(600);
  await page.screenshot({ path: SHOTS + '/01-intro.png' });
  const st = () => page.evaluate(() => JSON.parse(localStorage.getItem('m46-state') || '{}'));
  const text = (sel) => page.$eval(sel, (e) => e.textContent.trim()).catch(() => null);

  check((await text('.intro__title')).includes('MUSEUM'), 'intro title');
  check(await page.$eval('#villageLink', (a) => a.getAttribute('href')) === '../../index.html', 'village link href from config');

  await page.click('a[href="#timeline"].btn');
  await sleep(900);
  check(await page.evaluate(() => location.hash) === '#timeline', 'enter → #timeline');
  check(await page.$$eval('.year', (b) => b.length) === 41, '41 year buttons');
  check((await text('#tlHint')).startsWith('Archives explored: 0/5 · Open era: 2006–2046'), 'hint 0/5 + every era open before the attack');
  check(await page.$eval('#museumNav', (n) => n.hidden), 'nav hidden before trigger');
  check(await page.$$eval('.year.is-sealed', (b) => b.length) === 0, 'no sealed years before the attack');
  await page.screenshot({ path: SHOTS + '/02-timeline.png' });

  const clickYear = (y) => page.evaluate((y) => document.querySelector('.year[data-year="' + y + '"]').click(), y);
  // before the attack a far era is open: 2041 shows its record and counts
  await clickYear(2041); await sleep(350);
  check((await text('[data-yp="event"]')) !== 'SEALED RECORD' && (await text('[data-yp="open"]')) === 'Open exhibition', 'year 2041 open before the attack');
  await page.screenshot({ path: SHOTS + '/03a-open-year.png' });
  check(((await st()).visitedYears || []).length === 1 && (await text('#tlHint')).startsWith('Archives explored: 1/5'), 'far-era year counted');
  for (const y of [2006, 2008, 2013]) { await clickYear(y); await sleep(350); }
  check((await text('[data-yp="event"]')).includes('Marseille'), 'panel shows 2013 record');
  await page.screenshot({ path: SHOTS + '/03-panel.png' });
  check((await text('#tlHint')).startsWith('Archives explored: 4/5'), 'hint 4/5 after 4 distinct');
  await clickYear(2015); await sleep(300);
  check((await text('[data-yp="event"]')).includes('Paris climate'), '2015 event');
  await sleep(2600);
  check(!(await page.$eval('#triggerOverlay', (e) => e.hidden)), 'trigger overlay shown after 5 years');
  await page.waitForSelector('#triggerOverlay:not([hidden]) [data-action="investigate"]:not([hidden])', { visible: true, timeout: 15000 });
  await page.screenshot({ path: SHOTS + '/04-trigger.png' });
  check((await text('.overlay__lines')).includes('Your mission: discover what has been altered.'), 'typed lines');
  check((await st()).investigationUnlocked === true, 'investigationUnlocked stored');
  check(await page.$$eval('.year.is-sealed', (b) => b.length) === 31, 'attack seals 31 years (only 2006–2015 open)');
  await page.click('[data-action="investigate"]');
  await sleep(800);
  check(await page.evaluate(() => location.hash) === '#room-1', 'investigate → #room-1');
  check(!(await page.$eval('#museumNav', (n) => n.hidden)), 'nav visible after trigger');
  check(!(await page.$eval('#journalFab', (n) => n.hidden)), 'journal fab visible');
  check(await page.$$eval('#museumNav a', (a) => a.length) === 6, 'nav: timeline + 5 spaces');
  check((await text('#museumNav a[href="#archive"]')).includes('ACCESS DENIED — 0/8'), 'archive locked label');
  check((await text('#museumNav a[href="#room-2"]')).includes('Sealed'), 'nav: room II sealed');
  check((await text('.room__count')) === 'Anomalies hidden in this room: 0/1 found', 'room I counter 0/1');
  await page.screenshot({ path: SHOTS + '/05-room1.png' });
  await page.evaluate(() => { location.hash = '#room-3'; }); await sleep(700);
  check((await text('.sealed__stamp')) === 'ROOM III · SEALED' && (await text('.sealed')).includes('1 anomaly in Room I'), 'direct #room-3 → sealed screen, blocked by Room I');
  check((await page.$$('[data-exhibit]')).length === 0, 'sealed room shows no exhibits');
  await page.screenshot({ path: SHOTS + '/05a-sealed-room.png' });
  await page.click('.sealed a[href="#room-1"]'); await sleep(700);

  async function open(id) { await page.click('[data-exhibit="' + id + '"]'); await sleep(450); }
  async function sel(fid) { await page.click('#exhibitModal [data-fact="' + fid + '"]'); await sleep(120); }
  async function report() { await page.click('#exhibitModal [data-action="report"]'); await sleep(250); return text('.inspect__result'); }
  async function close() { await page.click('.modal__close'); await sleep(400); }
  async function goRoom(n) { await page.click('#museumNav a[href="#room-' + n + '"]'); await sleep(700); }

  // 1 café — wrong report first, then the device
  await open('cafe');
  check(await page.$$eval('#exhibitModal .hotspot', (h) => h.length) === 4, 'cafe has 4 hotspots');
  check(await page.$eval('[data-action="report"]', (b) => b.disabled), 'report disabled before selection');
  await sel('laptop');
  check((await report()) === 'ARCHIVE CHECK: record consistent with the official timeline.', 'wrong report → neutral message');
  check((await st()).falseReports === 1, 'falseReports = 1');
  await sel('device');
  await page.click('#exhibitModal [data-action="pin"]'); await sleep(200);
  check((await st()).evidence.length === 1, 'pinned evidence');
  await page.screenshot({ path: SHOTS + '/06-modal-cafe.png' });
  check((await report()).includes('ANOMALY CONFIRMED'), 'cafe device confirmed');
  await sleep(200);
  check((await text('#toasts')).includes('ANOMALY CONFIRMED — 1/8'), 'toast 1/8');
  await page.screenshot({ path: SHOTS + '/07-confirmed.png' });
  check((await report()).startsWith('Already logged'), 're-report → already logged');
  await close();
  check(!!(await page.$('[data-exhibit="cafe"] .card__marker')), 'card red marker');
  check((await text('#toasts')).includes('ROOM II UNSEALED · 2016–2020 restored'), 'room II unsealed toast');
  check((await text('.room__count')) === 'Anomalies hidden in this room: 1/1 found', 'room I counter 1/1');
  check(!(await text('#museumNav a[href="#room-2"]')).includes('Sealed') && (await text('#museumNav a[href="#room-3"]')).includes('Sealed'), 'nav: II open, III still sealed');
  check(await page.evaluate(() => !document.querySelector('.year[data-year="2018"]').classList.contains('is-sealed') && document.querySelector('.year[data-year="2021"]').classList.contains('is-sealed')), 'timeline: 2016–2020 unsealed, 2021 sealed');

  // Room II — portrait two-view rule + echo
  await goRoom(2);
  await open('portrait');
  const svg1 = await page.$eval('#exhibitModal .art', (s) => s.innerHTML);
  await sel('condition');
  check((await report()) === 'Insufficient evidence. One observation is not enough.', 'portrait 1st view → insufficient evidence');
  check((await st()).falseReports === 1, 'insufficient evidence does not count as false report');
  await close();
  await open('portrait');
  const svg2 = await page.$eval('#exhibitModal .art', (s) => s.innerHTML);
  check(svg1 !== svg2, 'portrait SVG changed on 2nd opening');
  await sel('condition');
  check((await report()).includes('ANOMALY CONFIRMED'), 'portrait confirmed on 2nd view');
  await close();
  await open('echo');
  await sleep(900);
  check((await text('#toasts')).includes('You have already discovered this anomaly.'), 'echo first-open toast');
  const visitlog = await page.$eval('#exhibitModal [data-fact="visitlog"] .fact__value', (e) => e.textContent);
  check(visitlog === 'Badge #0412 — previous visits: 7', 'echo previous visits 7 (loop 0)');
  await sel('visitlog');
  check((await report()).includes('ANOMALY CONFIRMED'), 'echo confirmed');
  await close();

  // Journal check mid-way
  await page.click('#journalFab'); await sleep(500);
  check(await page.evaluate(() => location.hash) === '#journal', 'journal route');
  const jt = await text('#journal .drawer__body');
  check(jt.includes('ANACHRONISM') && jt.includes('SHIFTING GAZE') && jt.includes('ECHO'), 'journal lists found codenames');
  check((await page.$$eval('.jitem--slot', (s) => s.length)) === 5, '5 ??? slots');
  check(jt.includes('Unidentified device'), 'journal evidence pinned');
  await page.screenshot({ path: SHOTS + '/08-journal.png' });
  // reset → cancel
  await page.click('[data-action="reset"]'); await sleep(300);
  check(!(await page.$eval('#confirmDialog', (d) => d.hidden)), 'confirm dialog opens');
  await page.screenshot({ path: SHOTS + '/09-confirm.png' });
  await page.click('[data-c="cancel"]'); await sleep(200);
  check((await st()).found.length === 3, 'cancel keeps progress');
  // reopen exhibit from journal
  await page.click('.jitem--found[data-open="cafe"]'); await sleep(1200);
  check(await page.evaluate(() => location.hash) === '#room-1', 'journal item → room-1');
  check(!(await page.$eval('#exhibitModal', (m) => m.hidden)), 'journal item reopens exhibit');
  await close();

  // Room III
  await goRoom(3);
  await open('morel');
  await page.click('#exhibitModal [data-action="hint"]'); await sleep(200);
  check((await text('#exhibitModal .hint')).includes('Can the dead give speeches?'), 'hint shows clue');
  check((await st()).hintsUsed.length === 1, 'hintsUsed = 1');
  await sel('died');
  check((await text('.inspect__xcheck')).includes('2041'), 'cross-check chip for 2041');
  await page.click('.inspect__xcheck .yref[data-year="2041"]'); await sleep(200);
  check((await text('.xref')).includes('Dr. Inès Morel dies in Lisbon'), 'cross-ref shows sealed-era 2041 record');
  await page.screenshot({ path: SHOTS + '/14-hint-xref.png' });
  await sel('keynote');
  check((await report()).includes('ANOMALY CONFIRMED'), 'morel keynote confirmed'); await close();
  await open('books');
  await page.click('#exhibitModal [data-action="hint"]'); await sleep(200);
  check((await text('#exhibitModal .hint')).includes('No discrepancies flagged in this record.'), 'normal exhibit hint → no discrepancies');
  await close();
  await open('sketchpad'); await sel('patent');
  check((await report()).startsWith('ARCHIVE CHECK'), 'sketchpad patent → neutral'); await sel('prototype');
  check((await report()).includes('ANOMALY CONFIRMED'), 'sketchpad prototype confirmed'); await close();

  // Room IV
  await goRoom(4);
  await open('guestbook'); await sel('venn');
  check((await report()).includes('ANOMALY CONFIRMED'), 'guestbook venn confirmed'); await close();
  await open('blueprint'); await sel('room6');
  check((await report()).includes('ANOMALY CONFIRMED'), 'blueprint room6 confirmed'); await close();
  await open('k31');
  const obs = await page.$eval('#exhibitModal [data-fact="observed"] .fact__value', (e) => e.textContent);
  const s = await st();
  check(obs === 'Subject has examined ' + s.examined.length + ' exhibits and filed ' + s.falseReports + ' unverified reports', 'k31 observed live: ' + obs);
  const pred = await page.$eval('#exhibitModal [data-fact="predicted"] .fact__value', (e) => e.textContent);
  check(/at \d\d:\d\d$/.test(pred), 'k31 predicted time: ' + pred);
  await page.screenshot({ path: SHOTS + '/10-k31.png' });
  await sel('predicted');
  check((await report()).includes('ANOMALY CONFIRMED'), 'k31 confirmed (8/8)');
  await page.waitForFunction(() => location.hash === '#archive', { timeout: 8000 });
  check(true, 'auto-navigate to #archive');
  await sleep(700);
  await page.screenshot({ path: SHOTS + '/11-archive-corrupt.png' });
  await sleep(4500);
  await page.screenshot({ path: SHOTS + '/12-archive-typing.png' });
  await page.waitForSelector('[data-action="begin-again"]', { visible: true, timeout: 30000 });
  const at = await text('.archive');
  check(at.includes('IT WAS CREATED TO REWRITE IT.') && at.includes('Human creativity cannot be reconstructed.') && at.includes('Session archived. See you soon, visitor.'), 'archive sequence complete');
  check(at.includes('MNEMOS') && at.includes('Elara Venn'), 'narrative reveal');
  await page.screenshot({ path: SHOTS + '/13-archive-end.png', fullPage: true });
  check((await st()).archiveUnlocked === true, 'archiveUnlocked stored');

  await page.click('[data-action="begin-again"]'); await sleep(1200);
  const s2 = await st();
  check(await page.evaluate(() => location.hash) === '#intro', 'begin again → intro');
  check(s2.loopCount === 1 && s2.found.length === 0 && !s2.investigationUnlocked, 'reset with loopCount 1');
  check(await page.$eval('#museumNav', (n) => n.hidden), 'nav hidden again after loop');
  await page.evaluate(() => { location.hash = '#room-2'; }); await sleep(700);
  check(!(await page.$('.sealed')) && !!(await page.$('[data-exhibit]')), 'after the loop, room II is open again (orientation)');
  // new loop: unlock the investigation and confirm the café, then check the echo counter
  await page.evaluate(() => { location.hash = '#timeline'; }); await sleep(700);
  for (const y of [2006, 2007, 2008, 2009, 2010]) { await clickYear(y); await sleep(300); }
  await page.waitForSelector('#triggerOverlay:not([hidden]) [data-action="investigate"]:not([hidden])', { visible: true, timeout: 15000 });
  await page.click('[data-action="investigate"]'); await sleep(800);
  await open('cafe'); await sel('device'); await report(); await close();
  await goRoom(2);
  await open('echo');
  const echoTxt = await text('#exhibitModal .record');
  check(echoTxt.includes('previous visits: 8'), 'badge visit count increased to 8');
  await close();

  // reload persistence
  await page.reload({ waitUntil: 'domcontentloaded' }); await sleep(500);
  check((await st()).loopCount === 1, 'state persisted across reload');

  console.log('\nConsole/page errors:', errors.length ? errors : 'none');
  if (errors.length) fails++;
  await browser.close();
  srv.close();
  console.log(fails ? '\n' + fails + ' FAILURE(S)' : '\nALL CHECKS PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('CRASH', e); process.exit(2); });
