// The service worker after an update (gui/src/playground/service-worker.js): a visitor whose
// browser still has the old version's saved files must get the new extension scripts and
// projects at once, and the saved ones offline or when a download stalls.
// Uses a tiny site, no build needed. Run: node test/browser/sw-update-e2e.mjs
// (SW=<file> tests another copy of the service worker.)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const WebSocket = require('../../../gui/node_modules/ws');
const PORT = Number(process.env.PORT || 8181);
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = process.env.SHOTS || process.env.TEMP || '.';
const SW = fs.readFileSync(process.env.SW || '../gui/src/playground/service-worker.js', 'utf8');

const FILES = ['editor', 'extensions/arduino.js', 'extensions/arduino/codeai-board.hex', 'starters/a.sb3', 'images/a.svg'];
let release = 'old';
let mode = 'ok'; // 'ok' | 'stall' (headers and half the file, then nothing) | 'down'
const server = http.createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname.slice(1);
  if (p === 'sw.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript' });
    res.end(`const VERSION='v1';const PRECACHE=${JSON.stringify(Object.fromEntries(FILES.map((f) => [f, 'h1'])))};\n${SW}`);
  } else if (mode === 'down') req.socket.destroy();
  else if (!FILES.includes(p)) { res.writeHead(404); res.end(); }
  else {
    res.writeHead(200, { 'Content-Type': p === 'editor' ? 'text/html' : 'text/plain', 'Cache-Control': 'public, max-age=0, must-revalidate' });
    if (mode === 'stall' && p !== 'editor') res.write('half');
    else res.end(p === 'editor' ? '<title>x</title>' : release);
  }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

// ---- Chrome over the DevTools protocol -----------------------------------------------
const profile = fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 'sw-e2e-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9334', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1400,900', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
let ws;
for (let i = 0; i < 50 && !ws; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9334/json')).json();
    const page = list.find((t) => t.type === 'page');
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((ok, no) => { ws.once('open', ok); ws.once('error', no); });
  } catch { ws = null; await new Promise((r) => setTimeout(r, 200)); }
}
let id = 0;
const pending = new Map();
const logs = [];
ws.on('message', (data) => {
  const m = JSON.parse(data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.consoleAPICalled') logs.push(`${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
  // "Leave site? Changes may not be saved" when the test moves on from an edited project.
  if (m.method === 'Page.javascriptDialogOpening') ws.send(JSON.stringify({ id: ++id, method: 'Page.handleJavaScriptDialog', params: { accept: true } }));
  if (m.method === 'Runtime.exceptionThrown') logs.push(`exception: ${m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text}`);
});
const cdp = (method, params = {}) => new Promise((resolve, reject) => {
  const n = ++id;
  pending.set(n, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
  ws.send(JSON.stringify({ id: n, method, params }));
});
const js = async (expression) => {
  const r = await cdp('Runtime.evaluate', { expression: `(async () => { ${expression} })()`, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(what, expression, ms = 15000) {
  const end = Date.now() + ms;
  let last;
  while (Date.now() < end) {
    try { last = await js(expression); if (last) return last; } catch (e) { last = e.message; }
    await sleep(150);
  }
  throw new Error(`timed out: ${what} (last: ${JSON.stringify(last)})`);
}
async function shot(name) {
  const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(SHOTS, name), Buffer.from(data, 'base64'));
}

const results = [];
const check = (name, ok, detail = '') => { results.push([name, ok, detail]); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };

try {
  await cdp('Runtime.enable');
  await cdp('Page.enable');
  const get = (p) => js(`const r = await Promise.race([fetch('/${p}').then(r => r.text()), new Promise(r => setTimeout(r, 9000, 'HUNG'))]); return r;`);
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/editor` });
  await sleep(500);
  await js(`await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; return true;`);
  await until('service worker in charge', 'return !!navigator.serviceWorker.controller');
  release = 'new'; // the site is updated; this browser still has the old version's files
  const all = async (want) => {
    for (const p of FILES.slice(1, 4)) { const got = await get(p); check(`${mode}: ${p} is the ${want} one`, got === want, got); }
  };
  await all('new');
  check('ok: pictures still come from the saved files', (await get('images/a.svg')) === 'old');
  mode = 'stall';
  await all('old');
  mode = 'down';
  await all('old');
} catch (err) {
  check('test ran to the end', false, err.message);
  await shot('sw-failure.png').catch(() => {});
} finally {
  const errors = logs.filter((l) => /exception|error/i.test(l) && !/favicon|DevTools|sw\.js|serviceWorker/i.test(l));
  if (errors.length) console.log('browser errors:\n  ' + errors.slice(0, 15).join('\n  '));
  ws.close();
  chrome.kill();
  server.closeAllConnections();
  server.close();
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
}
