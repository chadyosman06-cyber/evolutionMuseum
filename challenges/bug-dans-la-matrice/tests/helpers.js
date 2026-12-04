/* Shared test helpers: tiny static server, browser launch, check(). Dev-only. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(__dirname, '..'); // the module folder
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.md': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png' };
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
      const file = path.resolve(ROOT, rel);
      if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
      fs.readFile(file, (err, buf) => {
        if (err) { res.writeHead(404); return res.end('not found'); }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
        res.end(buf);
      });
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ url: 'http://127.0.0.1:' + port + '/index.html', origin: 'http://127.0.0.1:' + port, close: () => server.close() });
    });
  });
}

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
  ];
  const hit = candidates.find((c) => fs.existsSync(c));
  if (!hit) throw new Error('No Chrome found. Set CHROME_PATH.');
  return hit;
}

function launch() {
  return puppeteer.launch({ executablePath: chromePath(), headless: true, args: ['--no-sandbox', '--allow-file-access-from-files'] });
}

/* Collect page errors; external font failures are reported separately (venue network, not the app). */
function watch(page, errors) {
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) return; // tolerated: fonts have system fallbacks
    errors.push('requestfailed: ' + r.url() + ' ' + (r.failure() || {}).errorText);
  });
  page.on('response', (r) => { if (r.status() >= 400 && !/fonts\./.test(r.url())) errors.push('HTTP ' + r.status() + ' ' + r.url()); });
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\./.test(m.text()) && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
}

function makeChecker(name) {
  let fails = 0, passes = 0;
  return {
    check(cond, msg) { if (cond) passes++; else fails++; console.log((cond ? 'PASS ' : 'FAIL ') + msg); },
    done(errors) {
      if (errors && errors.length) { console.log('Errors:', errors); fails++; }
      console.log(`\n${name}: ${passes} passed, ${fails} failed`);
      return fails;
    }
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = { startServer, launch, watch, makeChecker, sleep, SHOTS, ROOT };
