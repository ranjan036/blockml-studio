// Stage 1B robotics lessons in the real editor (headless Chrome), on the virtual board:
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
const profile = fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 's1b-e2e-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9335', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1400,900', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', 'about:blank'], { stdio: 'ignore' });
let ws;
for (let i = 0; i < 50 && !ws; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9335/json')).json();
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
  const url = `http://localhost:${PORT}/lessons/stage-1b/${slug}/${file}`;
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

const keyDown = (k, down) => `vm.postIOData('keyboard', { key: ${JSON.stringify(k)}, isDown: ${down} }); return true;`;
const car = () => js(`const c = vm.runtime.targets.find(t => t.getName() === 'Car'); return { x: c.x, y: c.y, dir: c.direction }`);
const setCar = (x, y, dir) => js(`const c = vm.runtime.targets.find(t => t.getName() === 'Car'); c.setXY(${x}, ${y}); c.setDirection(${dir}); return true;`);
const stageVar = (name) => js(`const v = vm.runtime.getTargetForStage().lookupVariableByNameAndType(${JSON.stringify(name)}, ''); return v ? Number(v.value) : null`);
// The practice oval: a rounded rectangle, centre lines x = ±100, y = ±40, corner radius 90 (stage coordinates).
const offTrack = ({ x, y }) => { const dx = Math.max(Math.abs(x) - 100, 0), dy = Math.max(Math.abs(y) - 40, 0); return Math.abs(Math.hypot(dx, dy) - 90); };
const turnOf = (a, b) => { let d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

try {
  await cdp('Runtime.enable');
  await cdp('Page.enable');

  // Plant-thirst alarm: dry (100) → alarm (green off, the serial says so); wet (800) → green on. The bug is the other way round.
  await open('plant-alarm');
  await flagRun();
  await until('soil slider', slider('soil moisture', 100));
  await expectPanel('plant: dry soil (100) → green LED off, serial "soil 100"', /green LED LOW[\s\S]*soil 100/, 4000);
  await js(slider('soil moisture', 800));
  await expectPanel('plant: wet soil (800) → green LED on', /green LED HIGH/, 4000);
  await stop();
  await open('plant-alarm', 'fix-the-bug.sb3');
  await flagRun();
  await until('soil slider', slider('soil moisture', 800));
  await expectPanel('plant bug: wet soil (800) still raises the alarm (green off)', /green LED LOW[\s\S]*soil 800/, 4000);
  await stop();

  // Smart dustbin: hand at 10 cm → lid opens (100°), one use counted while the hand stays; hand gone → lid closes.
  await open('smart-dustbin');
  await flagRun();
  await until('sonar slider', slider('Trig 7', 10));
  await expectPanel('dustbin: hand at 10 cm → lid opens to 100°', /servo 100°/, 3000);
  await sleep(3500);
  check('dustbin: a hand that stays counts as one use', (await stageVar('uses')) === 1, `uses = ${await stageVar('uses')}`);
  await js(slider('Trig 7', 60));
  await expectPanel('dustbin: hand gone → lid closes to 0°', /servo 0°/, 3000);
  await stop();
  await open('smart-dustbin', 'fix-the-bug.sb3');
  await flagRun();
  await until('sonar slider', slider('Trig 7', 10));
  await sleep(5500);
  const bugUses = await stageVar('uses');
  check('dustbin bug: a hand that stays is counted again and again', bugUses >= 2, `uses = ${bugUses}`);
  await stop();

  // Motor & driver: knob full → forward 255; button held → backward; the bug tops out at 100.
  await open('motor-driver');
  await flagRun();
  await until('pot slider', slider('potentiometer', 1023));
  await expectPanel('motor: knob full → motor A forward 255', /motor A · EN 11 · IN 6\/7 forward 255/);
  await until('switch', clickSwitch('input pull-up'));
  await expectPanel('motor: button pressed → backward 255', /backward 255/);
  await stop();
  await open('motor-driver', 'fix-the-bug.sb3');
  await flagRun();
  await until('pot slider', slider('potentiometer', 1023));
  await expectPanel('motor bug: knob full only gives forward 100', /forward 100/);
  await stop();

  // Build the car: drives a square (it turns about 90° at each corner); the bug never turns.
  await open('robot-car');
  await flagRun();
  const sq0 = await car();
  let maxTurn = 0;
  for (let t = 0; t < 28; t++) { await sleep(250); maxTurn = Math.max(maxTurn, turnOf((await car()).dir, 90)); }
  await expectPanel('car: square done, motors stopped', /6\/7 stopped \/ motor B · EN 3 · IN 5\/4 stopped/, 6000);
  const sq1 = await car();
  check('car: the square ends near where it started, facing the same way (it turned through 180° on the way)', maxTurn > 150 && Math.hypot(sq1.x - sq0.x, sq1.y - sq0.y) < 40 && turnOf(sq1.dir, 90) < 25, JSON.stringify({ sq0, sq1, maxTurn: Math.round(maxTurn) }));
  await stop();
  await open('robot-car', 'fix-the-bug.sb3');
  await flagRun();
  await sleep(3500);
  const cb = await car();
  check('car bug: never turns (still heading about 90°)', turnOf(cb.dir, 90) < 10 && cb.x > -100, JSON.stringify(cb));
  await stop();

  // Robot dance: ends with the motors stopped and the light on; the bug ends still spinning.
  await open('robot-dance');
  await flagRun();
  await expectPanel('dance: the dance ends with the motors stopped and the light on', /motor A · EN 11 · IN 6\/7 stopped \/ motor B · EN 3 · IN 5\/4 stopped.*pin 12 · LED HIGH/, 12000);
  await stop();
  await open('robot-dance', 'fix-the-bug.sb3');
  await flagRun();
  await expectPanel('dance bug: the dance ends with the car still spinning', /motor A · EN 11 · IN 6\/7 forward 120 \/ motor B · EN 3 · IN 5\/4 backward 120.*pin 12 · LED HIGH/, 12000);
  await stop();

  // Keyboard remote: up arrow → both forward 160; let go → stop. The bug keeps driving.
  await open('remote-control');
  await flagRun();
  await js(keyDown('ArrowUp', true));
  await expectPanel('remote: up arrow → both motors forward 160', /motor A · EN 11 · IN 6\/7 forward 160 \/ motor B · EN 3 · IN 5\/4 forward 160/);
  await js(keyDown('ArrowUp', false));
  await expectPanel('remote: let go → stop', /motor A · EN 11 · IN 6\/7 stopped \/ motor B · EN 3 · IN 5\/4 stopped/);
  await stop();
  await open('remote-control', 'fix-the-bug.sb3');
  await flagRun();
  await js(keyDown('ArrowUp', true));
  await sleep(500);
  await js(keyDown('ArrowUp', false));
  await sleep(800);
  await expectPanel('remote bug: let go → still driving forward', /motor A · EN 11 · IN 6\/7 forward 160/);
  await stop();

  // Line follower: follows the edge of the oval for 10 s; the bug leaves the line.
  const follow = async (file) => {
    await open('line-follower', file);
    await sleep(800);
    await flagRun();
    let worst = 0, path = 0, far = 0, prev = await car();
    const first = prev;
    for (let t = 0; t < 40; t++) {
      await sleep(250);
      const p = await car();
      worst = Math.max(worst, offTrack(p));
      path += Math.hypot(p.x - prev.x, p.y - prev.y);
      far = Math.max(far, Math.hypot(p.x - first.x, p.y - first.y));
      prev = p;
    }
    await stop();
    return { worst: Math.round(worst), path: Math.round(path), far: Math.round(far) };
  };
  const good = await follow('project.sb3');
  check('line follower: goes round the oval (gets far from the start) and stays on the edge of the line', good.far > 150 && good.worst < 30, JSON.stringify(good));
  await shot('stage1b-line.png');
  const bad = await follow('fix-the-bug.sb3');
  check('line follower bug: the car circles on the spot and never gets round the oval', bad.far < 60, JSON.stringify(bad));

  // Obstacle-avoiding car: drives about the room without crashing.
  await open('obstacle-car');
  await sleep(800);
  await flagRun();
  let turned = false, crashed = '';
  const start = await car();
  for (let t = 0; t < 32; t++) {
    await sleep(250);
    const p = await car();
    if (turnOf(p.dir, start.dir) > 30) turned = true;
    const txt = await js(parts);
    if (/CRASHED/.test(txt)) crashed = txt.match(/CRASHED into [^/]*/)[0];
  }
  check('obstacle car: turns away before hitting the wall or the rock', turned && !crashed, crashed || 'no crash');
  await stop();
  // Open space (no echo, the sensor gives 0): the car drives on; the bug thinks 0 is a wall.
  const openSpace = async (file) => {
    await open('obstacle-car', file);
    await sleep(800);
    await flagRun();
    await setCar(-220, -160, 60);
    await sleep(1200);
    const p = await car();
    await stop();
    return p;
  };
  const o1 = await openSpace('project.sb3');
  check('obstacle car: open space (no echo = 0) → drives straight on', turnOf(o1.dir, 60) < 5 && o1.x > -180, JSON.stringify(o1));
  const o2 = await openSpace('fix-the-bug.sb3');
  check('obstacle car bug: in open space it backs up and turns', turnOf(o2.dir, 60) > 20 || o2.x < -220, JSON.stringify(o2));

  // Hand-sign driver, with the hand AI scripted.
  const hand = (n) => `window.__hands = ${n === null ? '[]' : `[{ points: { wrist: { x: 0, y: 0 } }, fingersUp: ${n} }]`}; return true;`;
  await open('hand-sign-driver', 'project.sb3', 'blockmlHands');
  await flagRun();
  await until('hand AI runtime', fakeVision, 30000);
  await js(hand(1));
  await expectPanel('hand driver: 1 finger → forward', /motor A · EN 11 · IN 6\/7 forward 130 \/ motor B · EN 3 · IN 5\/4 forward 130/);
  await js(hand(2));
  await expectPanel('hand driver: 2 fingers → spin left', /motor A · EN 11 · IN 6\/7 backward 110 \/ motor B · EN 3 · IN 5\/4 forward 110/);
  await js(hand(0));
  await expectPanel('hand driver: fist → stop', /motor A · EN 11 · IN 6\/7 stopped \/ motor B · EN 3 · IN 5\/4 stopped/);
  await js(hand(1));
  await expectPanel('hand driver: forward again', /motor A · EN 11 · IN 6\/7 forward 130/);
  await js(hand(null));
  await expectPanel('hand driver: no hand → stop', /motor A · EN 11 · IN 6\/7 stopped \/ motor B · EN 3 · IN 5\/4 stopped/);
  await stop();
  await js('window.__hands = []; return true;');
  await open('hand-sign-driver', 'fix-the-bug.sb3', 'blockmlHands');
  await flagRun();
  await until('hand AI runtime', fakeVision, 30000);
  await js(hand(1));
  await expectPanel('hand driver bug: forward…', /motor A · EN 11 · IN 6\/7 forward 130/);
  await js(hand(null));
  await sleep(800);
  await expectPanel('hand driver bug: …and no hand does not stop it', /motor A · EN 11 · IN 6\/7 forward 130/);
  await stop();

  // AI sorter arm: loads with the image AI, arm parked at 0°, asks to be trained.
  await open('sorter-arm', 'project.sb3', 'blockmlImage');
  await flagRun();
  await expectPanel('sorter arm: arm parked at 0°, both lights set up', /red LED.*green LED.*pin 9 · servo 0°/);
  await stop();

  // The index lists all 20 lessons (4 games and AI apps, 16 robotics), reused ones linking to Fundamental Robotics.
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/stage-1b/` });
  await until('index', `return document.querySelectorAll('main section h2 a').length`);
  const links = await js(`return [...document.querySelectorAll('main section h2 a')].map(a => a.getAttribute('href'))`);
  check('index: 20 lessons, 4 from Fundamental Robotics', links.length === 20 && ['apple-factory/', 'ski-slalom/', 'voice-notebook/', 'drone-delivery/', 'face-lock/', 'robot-pet/'].every((h) => links.includes(h)) && links.filter((h) => h.startsWith('../robotics/')).length === 4, links.join(' '));
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/` });
  await until('lessons index', `return document.body.innerText.includes('Stage 1B robotics')`);
  check('the lessons page links to Stage 1B', true);
} catch (err) {
  check('test ran to the end', false, err.message);
  await shot('stage1b-failure.png').catch(() => {});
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
