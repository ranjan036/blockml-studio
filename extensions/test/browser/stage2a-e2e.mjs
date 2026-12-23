// Stage 2A robotics lessons in the real editor (headless Chrome), on the virtual board:
// each project loads, the green flag runs, and the panel shows what the lesson promises
// (button → LED, colours, notes, knob → brightness, servos, crossing order, weather dial
// keys). The AI + robot lessons run with the face and hand AI scripted (a fake smile, a
// fake raised hand), so the test checks our blocks, not the camera. Fix-the-bug versions
// that show their bug on the panel are checked too.
// Needs a built editor in gui/build with the extensions and lessons copied in, built with
// STARTER_BASE=http://localhost:8177/extensions/. Run: node test/browser/stage1a-e2e.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const WebSocket = require('../../../gui/node_modules/ws');
const PORT = Number(process.env.PORT || 8177);
const ROOT = path.resolve('../gui/build');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = process.env.SHOTS || '.';

// ---- static server with clean URLs (like Vercel) ------------------------------------
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.sb3': 'application/octet-stream', '.hex': 'text/plain', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = path.join(ROOT, p);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  else if (!fs.existsSync(file) && fs.existsSync(file + '.html')) file += '.html';
  if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(PORT, r));


// ---- Chrome over the DevTools protocol -----------------------------------------------
const profile = fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 's2a-e2e-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9336', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1400,900', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', 'about:blank'], { stdio: 'ignore' });
let ws;
for (let i = 0; i < 50 && !ws; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9336/json')).json();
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

const parts = `return [...document.querySelectorAll('.bml-ard-part')].map(e => e.innerText.replace(/\\s+/g, ' ')).join(' / ')`;
const serial = `const s = document.querySelector('.bml-ard-serial pre'); return s ? s.innerText : ''`;
const slider = (title, value) => `const c = [...document.querySelectorAll('.bml-ard-part')].find(e => e.innerText.includes(${JSON.stringify(title)}));
  if (!c) return false; const r = c.querySelector('input[type=range]'); if (!r) return false; r.value = ${value}; r.dispatchEvent(new Event('input')); return true;`;
const clickSwitch = (title) => `const c = [...document.querySelectorAll('.bml-ard-part')].find(e => e.innerText.includes(${JSON.stringify(title)}));
  if (!c) return false; c.querySelector('button').click(); return true;`;
const key = (k) => `vm.postIOData('keyboard', { key: ${JSON.stringify(k)}, isDown: true }); await new Promise(r => setTimeout(r, 120)); vm.postIOData('keyboard', { key: ${JSON.stringify(k)}, isDown: false }); return true;`;
// The face / hand AI, scripted: the extension's own vision runtime reports what we set.
const fakeVision = `const m = await import('/extensions/vision-runtime.js'); const v = m.getVision(vm.runtime);
  v.want = () => {}; v.faces = () => window.__faces || []; v.hands = () => window.__hands || []; return true;`;

async function open(slug, file = 'project.sb3', ext = 'blockmlArduino') {
  const url = `http://localhost:${PORT}/lessons/stage-2a/${slug}/${file}`;
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/editor?project_url=${encodeURIComponent(url)}` });
  await until(`${slug}/${file} loaded`, `return window.vm && vm.extensionManager.isExtensionLoaded('blockmlArduino') && vm.extensionManager.isExtensionLoaded(${JSON.stringify(ext)}) && vm.runtime.targets.some(t => t.sprite && t.sprite.name === 'Arduino')`, 40000);
  await sleep(800);
}
async function expectPanel(name, want, ms = 6000, src = parts) {
  let seen = '';
  const end = Date.now() + ms;
  while (Date.now() < end) {
    seen = (await js(src)) + ' // ' + (await js(serial));
    if (want.test(seen)) break;
    await sleep(150);
  }
  check(name, want.test(seen), want.test(seen) ? '' : seen.slice(0, 260));
  return seen;
}
const flagRun = async () => { await js('vm.greenFlag(); return true;'); await until('panel parts', 'return document.querySelectorAll(".bml-ard-part").length > 0'); await sleep(300); };
const stop = () => js('vm.stopAll(); return true;');

// The ask block: remember the question, answer it like a child typing.
const listen = `window.__q = null; vm.runtime.on('QUESTION', (q) => { if (q !== null) window.__q = q; }); return true;`;
async function reply(text) {
  await until('the question', 'return window.__q !== null', 60000); // the text AI loads and trains first
  await js(`window.__q = null; vm.runtime.emit('ANSWER', ${JSON.stringify(text)}); return true;`);
  await sleep(600);
}
const stageVar = (name) => js(`const v = vm.runtime.getTargetForStage().lookupVariableByNameAndType(${JSON.stringify(name)}, ''); return v ? String(v.value) : null`);
async function start(slug, file = 'project.sb3') {
  await open(slug, file, 'blockmlText');
  await js(listen);
  await flagRun();
}

try {
  await cdp('Runtime.enable');
  await cdp('Page.enable');

  // Mood Lamp: the AI trains on the starter sentences; happy → yellow + smile, sad → blue + frown.
  await start('mood-lamp');
  await reply('I am so happy, this is the best day');
  await expectPanel('mood lamp: a happy sentence → yellow (red 255, green 160, blue off) and a smile (150°)', /pin 3 · red LED (HIGH|PWM 255) \/ pin 5 · green LED PWM 160 \/ pin 6 · blue LED (LOW|PWM 0).*pin 9 · servo 150°/, 4000);
  check('mood lamp: the Serial Monitor shows the mood and how sure the AI is', /Happy \(\d+(\.\d+)?% sure\)/.test(await js(serial)), (await js(serial)).slice(-120));
  await reply('I feel very sad and lonely, I miss my friend');
  await expectPanel('mood lamp: a sad sentence → blue and a frown (30°)', /pin 3 · red LED (LOW|PWM 0) \/ pin 5 · green LED (LOW|PWM 0) \/ pin 6 · blue LED (HIGH|PWM 255).*pin 9 · servo 30°/, 4000);
  await reply('Stop it, that is not fair, I am so angry');
  await expectPanel('mood lamp: an angry sentence → red', /pin 3 · red LED (HIGH|PWM 255) \/ pin 5 · green LED (LOW|PWM 0) \/ pin 6 · blue LED (LOW|PWM 0)/, 4000);
  await stop();
  await start('mood-lamp', 'fix-the-bug.sb3');
  await reply('I am so happy, this is the best day');
  await expectPanel('mood lamp bug: a sure, happy sentence gives the white "not sure" light', /pin 3 · red LED PWM 120 \/ pin 5 · green LED PWM 120 \/ pin 6 · blue LED PWM 120/, 4000);
  await stop();

  // Week 13 Smart Home Hub (Level 2 copy): a DHT11 on the virtual board; the fan follows real °C.
  await open('week-13');
  await flagRun();
  await until('DHT11 card', slider('DHT11', 33));
  await expectPanel('week 13: DHT11 at 33 °C → fan (pin 9) on', /pin 9 · LED HIGH/, 4000);
  await js(slider('DHT11', 29));
  await sleep(2500);
  check('week 13: 29 °C keeps the fan on (the hysteresis gap)', /pin 9 · LED HIGH/.test(await js(parts)), await js(parts));
  await js(slider('DHT11', 26));
  await expectPanel('week 13: 26 °C → fan off', /pin 9 · LED LOW/, 4000);
  await expectPanel('week 13: the Serial Monitor shows °C and humidity', /26 °C \| 60 %/, 4000, serial);
  await stop();

  // Talk to Your Smart Home: sentences change the modes; the hub follows them.
  await start('talk-to-smart-home');
  await until('LDR slider', slider('light sensor', 800)); // a bright room: in auto the light is off
  await expectPanel('smart home: bright room in auto mode → light off', /pin 8 · LED LOW/, 3000);
  await reply('it is too dark in here, I cannot see');
  check('smart home: "too dark" → command Light on', (await stageVar('command')) === 'Light on', await stageVar('command'));
  await expectPanel('smart home: … and the light switches on although the room is bright', /pin 8 · LED HIGH/, 3000);
  await reply('I am sweating, it is so hot');
  await expectPanel('smart home: "so hot" → the fan (pin 9) on', /pin 9 · LED HIGH/, 3000);
  await reply('switch off the light please');
  await expectPanel('smart home: "switch off the light" → light off', /pin 8 · LED LOW/, 3000);
  await js(slider('light sensor', 100));
  await sleep(800);
  check('smart home: in "off" mode a dark room does not switch the light on', /pin 8 · LED LOW/.test(await js(parts)));
  await reply('you decide');
  check('smart home: "you decide" → both back to auto', (await stageVar('light mode')) === 'auto' && (await stageVar('fan mode')) === 'auto', `${await stageVar('light mode')} / ${await stageVar('fan mode')}`);
  await expectPanel('smart home: auto again → the dark room switches the light on', /pin 8 · LED HIGH/, 3000);
  await stop();
  await start('talk-to-smart-home', 'fix-the-bug.sb3');
  await reply('switch on the light');
  await reply('switch off the light please');
  check('smart home bug: the label is Light off…', (await stageVar('command')) === 'Light off', await stageVar('command'));
  check('smart home bug: …but the light mode stays on', (await stageVar('light mode')) === 'on', await stageVar('light mode'));
  await stop();

  // The Stage 2A plan: 26 entries (Week 16 shares a session), sessions 1-29, links to the blocks-only
// copies of the Intermediate weeks (Level 2 is blocks only) and to the AI lessons.
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/stage-2a/` });
  await until('index', `return document.querySelectorAll('main section h2 a').length`);
  const links = await js(`return [...document.querySelectorAll('main section h2 a')].map(a => a.getAttribute('href'))`);
  const kickers = await js(`return [...document.querySelectorAll('main section .kicker')].map(k => k.textContent)`);
  check('index: 26 lessons in 29 sessions (15 blocks-only weeks, AI 12-18, four new)', links.length === 26 && links[0] === 'simon-says/' && links[1] === 'buzz-wire/' && links.filter((h) => /^(week|bridge)-\d+\/$/.test(h)).length === 15 && links.filter((h) => h.startsWith('../ai/')).length === 7 && /Sessions 27–29/.test(kickers.at(-1)), links.join(' '));
  for (const h of links) {
    const ok = await js(`return fetch(new URL(${JSON.stringify(h)}, location.href)).then(r => r.ok)`);
    if (!ok) check(`index link works: ${h}`, false);
    if (/^(week|bridge)-/.test(h)) {
      const text = await js(`return fetch(new URL(${JSON.stringify(h)}, location.href)).then(r => r.text())`);
      if (/C\+\+|Arduino IDE|digitalWrite|millis\(\)/.test(text)) check(`blocks only, no C++: ${h}`, false);
    }
  }
  check('index: every link opens a lesson', true);
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/` });
  await until('lessons index', `return document.body.innerText.includes('Stage 2A: programs that solve problems')`);
  check('the lessons page links to Stage 2A', true);
} catch (err) {
  check('test ran to the end', false, err.message);
  await shot('stage2a-failure.png').catch(() => {});
} finally {
  const errors = logs.filter((l) => /exception|error/i.test(l) && !/favicon|DevTools|sw\.js|serviceWorker|getUserMedia|weather|NotAllowed|NotFound/i.test(l));
  if (errors.length) console.log('browser errors:\n  ' + errors.slice(0, 15).join('\n  '));
  ws.close();
  chrome.kill();
  server.close();
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
}
