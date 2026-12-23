// Stage 2B robotics lessons in the real editor (headless Chrome), on the virtual board:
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
const profile = fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 's2b-e2e-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9337', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1400,900', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', 'about:blank'], { stdio: 'ignore' });
let ws;
for (let i = 0; i < 50 && !ws; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9337/json')).json();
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
  v.want = () => {}; v.faces = () => window.__faces || []; v.hands = () => window.__hands || []; v.codes = () => window.__codes || []; return true;`;

async function open(slug, file = 'project.sb3', ext = 'blockmlArduino') {
  const url = `http://localhost:${PORT}/lessons/stage-2b/${slug}/${file}`;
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

const car = () => js(`const c = vm.runtime.targets.find(t => t.getName() === 'Car'); return { x: c.x, y: c.y, dir: c.direction }`);
const setCar = (x, y, dir) => js(`const c = vm.runtime.targets.find(t => t.getName() === 'Car'); c.setXY(${x}, ${y}); c.setDirection(${dir}); return true;`);
const stageVar = (name) => js(`const v = vm.runtime.getTargetForStage().lookupVariableByNameAndType(${JSON.stringify(name)}, ''); return v ? String(v.value) : null`);
const listOf = (name) => js(`const v = vm.runtime.getTargetForStage().lookupVariableByNameAndType(${JSON.stringify(name)}, 'list'); return v ? v.value.map(String) : null`);
const servo = (pin) => js(`const c = [...document.querySelectorAll('.bml-ard-part')].map(e => e.innerText.replace(/\\s+/g, ' ')).find(t => t.startsWith('pin ${pin} · servo')); return c ? Number(c.match(/(-?\\d+)°/)[1]) : null`);
const say = (word) => js(`window.__blockmlVoice.listening = true; window.__blockmlVoice.heard = ${JSON.stringify(word)}; window.__blockmlVoice.heardAt = performance.now(); return true;`);
const tag = (id) => js(`window.__codes = ${id === null ? '[]' : `[{ kind: 'tag', id: ${id}, card: '', x: 0, y: 0, size: 60, direction: 0 }]`}; return true;`);
const MOTORS_STOPPED = /6\/7 stopped \/ motor B · EN 3 · IN 5\/4 stopped/;

try {
  await cdp('Runtime.enable');
  await cdp('Page.enable');

  // Hand-Follow Camera: hand far right → pan towards 0°, hand up → tilt towards 150°; no hand → back to 90°.
  await open('hand-follow-camera', 'project.sb3', 'blockmlHands');
  await flagRun();
  await until('hand AI runtime', fakeVision, 30000);
  await js(`window.__hands = [{ points: { wrist: { x: 240, y: 180 } }, fingersUp: 5 }]; return true;`);
  await until('the head turns to the hand', `const t = [...document.querySelectorAll('.bml-ard-part')].map(e => e.innerText.replace(/\\s+/g, ' ')).join(' / '); const m = t.match(/pin 9 · servo (\\d+)°/); return m && Number(m[1]) <= 3`, 8000).catch(() => {});
  const p1 = await servo(9), t1 = await servo(10);
  check('hand camera: hand at the right edge, top → pan near 0°, tilt near 150°, eye on', p1 <= 3 && t1 >= 147 && /pin 7 · red LED HIGH/.test(await js(parts)), `pan ${p1}, tilt ${t1}`);
  // Smooth: right after the hand jumps to the left, the pan is on its way, not there yet.
  await js(`window.__hands = [{ points: { wrist: { x: -240, y: 180 } }, fingersUp: 5 }]; return true;`);
  const path = [];
  for (let i = 0; i < 12; i++) { path.push(Math.round(Number(await stageVar('pan')))); await sleep(50); }
  await sleep(1500);
  const p2 = await servo(9);
  const between = path.filter((a) => a > 15 && a < 165).length;
  check('hand camera: it glides through angles in between (no jump), then reaches 180°', between >= 2 && p2 >= 177, `pan ${path.join(' ')} … ${p2}°`);
  await js(`window.__hands = []; return true;`);
  await sleep(2000);
  check('hand camera: no hand → back to the middle (90°), eye off', Math.abs((await servo(9)) - 90) <= 2 && /pin 7 · red LED LOW/.test(await js(parts)), `${await servo(9)}°`);
  await stop();
  await open('hand-follow-camera', 'fix-the-bug.sb3', 'blockmlHands');
  await flagRun();
  await until('hand AI runtime', fakeVision, 30000);
  await js(`window.__hands = [{ points: { wrist: { x: 120, y: 0 } }, fingersUp: 5 }]; return true;`);
  await sleep(1000);
  const seen = [];
  for (let i = 0; i < 8; i++) { seen.push(await servo(9)); await sleep(120); }
  check('hand camera bug: with the hand still, the pan keeps swinging (gain 2.2)', Math.max(...seen) - Math.min(...seen) > 60, seen.join(' '));
  await stop();
  await js(`window.__hands = []; return true;`);

  // Voice-Driven Rover: words change the state; every state has a timer; the sensor brakes.
  await open('voice-rover', 'project.sb3', 'blockmlVoice');
  await flagRun();
  await sleep(500);
  await say('forward');
  await expectPanel('voice rover: "forward" → both motors forward 150', /forward 150 \/ motor B · EN 3 · IN 5\/4 forward 150/, 2000);
  await sleep(3300);
  check('voice rover: after 3 s with no new word it stops by itself', (await stageVar('state')) === 'stopped' && MOTORS_STOPPED.test(await js(parts)), await stageVar('state'));
  const before = await car();
  await say('left');
  await expectPanel('voice rover: "left" → spin left', /backward 110 \/ motor B · EN 3 · IN 5\/4 forward 110/, 1500);
  await sleep(900);
  const after = await car();
  check('voice rover: the turn ends by itself (0.35 s)', (await stageVar('state')) === 'stopped' && Math.abs(after.dir - before.dir) > 20 && Math.abs(after.dir - before.dir) < 150, `${before.dir.toFixed(0)}° → ${after.dir.toFixed(0)}°`);
  await setCar(120, -40, 90);
  await sleep(300);
  await say('forward');
  await sleep(1500);
  const c3 = await car();
  check('voice rover: driving at the wall, the distance sensor stops it before it hits', (await stageVar('state')) === 'stopped' && !/CRASHED/.test(await js(parts)) && c3.x < 180, `x ${c3.x.toFixed(0)}`);
  await stop();
  await open('voice-rover', 'fix-the-bug.sb3', 'blockmlVoice');
  await flagRun();
  await sleep(4000); // more than 3 s since the start
  await say('forward');
  await sleep(500);
  check('voice rover bug: "forward" stops at once (its timer is never restarted)', (await stageVar('state')) === 'stopped', await stageVar('state'));
  await stop();

  // Card-Coded Rover: cards 1, 1, 2 (each taken away) → program [1, 1, 2]; card 5 runs it; card 6 clears.
  await open('card-coded-rover', 'project.sb3', 'blockmlScan');
  await flagRun();
  await until('vision runtime', fakeVision, 30000);
  for (const id of [1, 1, 2]) { await tag(id); await sleep(400); await tag(null); await sleep(400); }
  check('card rover: three cards (each shown and taken away) → program 1, 1, 2', JSON.stringify(await listOf('program')) === '["1","1","2"]', JSON.stringify(await listOf('program')));
  const start = await car();
  await tag(5); await sleep(300); await tag(null);
  await until('the program has run', `return /step 3: card 2/.test(document.querySelector('.bml-ard-serial pre').innerText)`, 8000);
  await sleep(800);
  const end = await car();
  check('card rover: card 5 runs the steps; the car moved forward twice and turned left', Math.hypot(end.x - start.x, end.y - start.y) > 60 && Math.abs(end.dir - start.dir) > 45 && MOTORS_STOPPED.test(await js(parts)), `${JSON.stringify(start)} → ${JSON.stringify(end)}`);
  await tag(6); await sleep(400); await tag(null); await sleep(300);
  check('card rover: card 6 clears the program', (await listOf('program')).length === 0);
  await stop();
  await open('card-coded-rover', 'fix-the-bug.sb3', 'blockmlScan');
  await flagRun();
  await until('vision runtime', fakeVision, 30000);
  await tag(1); await sleep(2000); await tag(null); await sleep(300);
  const many = await listOf('program');
  check('card rover bug: one card held for two seconds is added again and again', many.length >= 5, `${many.length} steps`);
  await stop();

  // The Stage 2B plan: sessions 1-30, every link works.
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/stage-2b/` });
  await until('index', `return document.querySelectorAll('main section h2 a').length`);
  const links = await js(`return [...document.querySelectorAll('main section h2 a')].map(a => a.getAttribute('href'))`);
  const kickers = await js(`return [...document.querySelectorAll('main section .kicker')].map(k => k.textContent)`);
  check('index: 24 lessons in 30 sessions, the four new ones included', links.length === 24 && ['hand-follow-camera/', 'voice-rover/', 'card-coded-rover/', 'waste-sorter/'].every((h) => links.includes(h)) && /Session 30 /.test(kickers.at(-1)), `${links.length}: ${kickers.at(-1)}`);
  let bad = [];
  for (const h of links) if (!(await js(`return fetch(new URL(${JSON.stringify(h)}, location.href)).then(r => r.ok)`))) bad.push(h);
  check('index: every link opens a lesson', !bad.length, bad.join(' '));
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/` });
  await until('lessons index', `return document.body.innerText.includes('Stage 2B: robots that decide')`);
  check('the lessons page links to Stage 2B', true);
} catch (err) {
  check('test ran to the end', false, err.message);
  await shot('stage2b-failure.png').catch(() => {});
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
