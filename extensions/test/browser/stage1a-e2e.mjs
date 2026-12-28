// Stage 1A robotics lessons in the real editor (headless Chrome), on the virtual board:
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
const profile = fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 's1a-e2e-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9334', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1400,900', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', 'about:blank'], { stdio: 'ignore' });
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
  const url = `http://localhost:${PORT}/lessons/stage-1a/${slug}/${file}`;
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

try {
  await cdp('Runtime.enable');
  await cdp('Page.enable');

  // The first-circuit projects on the virtual board (their timing and bugs: test/stage1a-circuits.test.js).
  await open('sos-lamp');
  await flagRun();
  await expectPanel('sos lamp: the light goes on', /pin 8 · LED HIGH/, 4000);
  await stop();
  await open('crossroads');
  await flagRun();
  await expectPanel('crossroads: A green while B is red', /(?=.*pin 7 · red LED HIGH)(?=.*pin 8 · green LED HIGH)/, 5000);
  await expectPanel('crossroads: then B green while A is red', /(?=.*pin 5 · green LED HIGH)(?=.*pin 10 · red LED HIGH)/, 10000);
  await stop();
  await open('quiz-buzzer');
  await flagRun();
  await js(clickSwitch('pin 2'));
  await expectPanel('quiz buzzer: red was first', /pin 8 · red LED HIGH/, 3000);
  await js(clickSwitch('pin 2'));
  await js(clickSwitch('pin 3'));
  await sleep(900);
  await expectPanel('quiz buzzer: blue is locked out', /(?=.*pin 8 · red LED HIGH)(?=.*pin 9 · blue LED LOW)/, 1000);
  await shot('quiz-buzzer.png');
  await stop();
  await open('siren-machine');
  await flagRun();
  await expectPanel('siren: slides up past 700 Hz', /♪ (7|8|9)\d\d Hz/, 4000);
  await stop();
  await open('treasure-alarm');
  await flagRun();
  await until('light slider', slider('light sensor', 60));
  await sleep(400);
  await expectPanel('treasure alarm: quiet in a closed box', /pin 9 · LED LOW/, 3000);
  await js(slider('light sensor', 800));
  await expectPanel('treasure alarm: rings when the lid opens', /♪ (600|900) Hz/, 3000);
  await js(slider('light sensor', 60));
  await sleep(1200);
  await expectPanel('treasure alarm: still rings when the box is closed again', /♪ (600|900) Hz/, 1500);
  await shot('treasure-alarm.png');
  await stop();

  // Push button: not pressed → LED LOW; pressed → HIGH. The bug version is the other way round.
  await open('push-button');
  await flagRun();
  await expectPanel('push button: not pressed → LED LOW', /pin 8 · LED LOW/);
  await until('switch', clickSwitch('input pull-up'));
  await expectPanel('push button: pressed → LED HIGH', /pin 2 · input pull-up pressed.*pin 8 · LED HIGH/);
  await stop();
  await open('push-button', 'fix-the-bug.sb3');
  await flagRun();
  await expectPanel('push button bug: LED on while NOT pressed', /not pressed.*pin 8 · LED HIGH/);
  await stop();

  // Colour mixer: the rainbow reaches cyan (green + blue) within 4 s.
  await open('colour-mixer');
  await flagRun();
  await expectPanel('colour mixer: yellow = red + green (blue off)', /pin 9 · red LED HIGH \/ pin 10 · green LED HIGH \/ pin 11 · blue LED LOW/, 3000);
  await expectPanel('colour mixer: cyan = green + blue (red off)', /pin 9 · red LED LOW \/ pin 10 · green LED HIGH \/ pin 11 · blue LED HIGH/, 5000);
  await stop();
  await js(key('o'));
  await expectPanel('colour mixer: O makes orange (red 255, green PWM 60)', /red LED HIGH \/ pin 10 · green LED PWM 60/, 3000);

  // Buzzer piano: the melody starts on C (262 Hz); key K plays high C.
  await open('buzzer-piano');
  await flagRun();
  await expectPanel('piano: Twinkle starts with C, 262 Hz', /♪ 262 Hz/, 3000);
  await stop();
  await js(key('k'));
  await expectPanel('piano: K plays high C, 523 Hz', /♪ 523 Hz/, 2000);
  await open('buzzer-piano', 'fix-the-bug.sb3');
  await js(key('g'));
  await sleep(1200);
  await expectPanel('piano bug: G keeps sounding after the key', /♪ 392 Hz/, 1500);

  // Knob dimmer: knob 1023 → full; knob 512 → about half (PWM ~128).
  await open('knob-dimmer');
  await flagRun();
  await until('pot slider', slider('potentiometer', 1023));
  await expectPanel('knob: turned right (1023) → LED full on', /pin 9 · LED HIGH/);
  await js(slider('potentiometer', 512));
  await expectPanel('knob: middle (512) → LED PWM about 128 and the Serial Monitor says so', /pin 9 · LED PWM 12[78].*knob 512 -> brightness 12[78]/);
  await stop();

  // Waving robot: shake its hand → the servo waves.
  await open('waving-robot');
  await flagRun();
  await expectPanel('waving robot: arm at 90° waiting', /servo 90°/);
  await until('switch', clickSwitch('input pull-up'));
  await expectPanel('waving robot: handshake → arm waves (45° or 135°)', /servo (45|135)°/, 3000);
  await stop();

  // Animatronic face: key 2 = angry (brows 50, mouth 50); the bug moves only the brows.
  await open('animatronic-face');
  await flagRun();
  await js(key('2'));
  await expectPanel('face: 2 = angry → brows (pin 9) 50°, mouth (pin 10) 50°, eyes full', /pin 5 · red LED HIGH.*pin 9 · servo 50°.*pin 10 · servo 50°/);
  await stop();
  await open('animatronic-face', 'fix-the-bug.sb3');
  await flagRun();
  await js(key('2'));
  await expectPanel('face bug: 2 moves the brows but the mouth stays at 90°', /pin 9 · servo 50°.*pin 10 · servo 90°/);
  await stop();

  // Railway crossing: train → lights flash and bell rings while the gate is still up; then it comes down.
  await open('railway-crossing');
  await flagRun();
  await until('switch', clickSwitch('input pull-up'));
  await expectPanel('crossing: warning first (bell 880 Hz, gate still at 90°)', /♪ 880 Hz.*pin 3 · servo 90°|pin 3 · servo 90°.*♪ 880 Hz/, 3000);
  await expectPanel('crossing: then the gate comes down to 0°', /pin 3 · servo 0°/, 6000);
  await stop();
  await open('railway-crossing', 'fix-the-bug.sb3');
  await flagRun();
  await until('switch', clickSwitch('input pull-up'));
  await sleep(600);
  await expectPanel('crossing bug: the gate is already moving before the warning finishes', /pin 3 · servo [0-8]?0°/, 1500);
  await stop();

  // Weather dial: the test keys move the pointer (the weather itself needs the internet).
  await open('weather-dial', 'project.sb3', 'blockmlWeather');
  await js(key('3'));
  await expectPanel('weather dial: key 3 = rain → servo 150°', /servo 150°/, 3000);
  await js(key('1'));
  await expectPanel('weather dial: key 1 = sunny → servo 30°', /servo 30°/, 3000);
  await stop();

  // Smile light, with the face AI scripted.
  await open('smile-light', 'project.sb3', 'blockmlFace');
  await flagRun();
  await until('face AI runtime', fakeVision, 30000);
  await js(`window.__faces = [{ features: { smile: 90 }, points: {} }]; return true;`);
  await expectPanel('smile light: smile 90 → lamp PWM 229, green LED on', /pin 8 · green LED HIGH.*pin 9 · LED PWM 229/);
  await js(`window.__faces = [{ features: { smile: 40 }, points: {} }]; return true;`);
  await expectPanel('smile light: smile 40 → lamp PWM 102, green LED off', /pin 8 · green LED LOW.*pin 9 · LED PWM 102/);
  await js(`window.__faces = []; return true;`);
  await expectPanel('smile light: no face → lamp off', /pin 9 · LED LOW/);
  await stop();
  await open('smile-light', 'fix-the-bug.sb3', 'blockmlFace');
  await flagRun();
  await until('face AI runtime', fakeVision, 30000);
  await js(`window.__faces = [{ features: { smile: 100 }, points: {} }]; return true;`);
  await expectPanel('smile light bug: biggest smile only gives PWM 100', /pin 9 · LED PWM 100/);
  await stop();

  // Hand-up flag, with the hand AI scripted.
  await open('hand-flag', 'project.sb3', 'blockmlHands');
  await flagRun();
  await until('hand AI runtime', fakeVision, 30000);
  await js(`window.__hands = [{ points: { wrist: { x: 0, y: 90 } }, fingersUp: 5 }]; return true;`);
  await expectPanel('hand flag: hand up (wrist y 90) → flag up 170°', /servo 170°/);
  await js(`window.__hands = [{ points: { wrist: { x: 0, y: -90 } }, fingersUp: 5 }]; return true;`);
  await expectPanel('hand flag: hand down (wrist y -90) → flag down 10°', /servo 10°/);
  await stop();

  // Voice light: loads with the voice extension and waits for the voice AI.
  await open('voice-light', 'project.sb3', 'blockmlVoice');
  await flagRun();
  await expectPanel('voice light: the white LED is set up and off', /pin 8 · white LED LOW/);
  await stop();

  // The Stage 1A index lists all 16 lessons (the unplugged start first), reused ones linking to Fundamental Robotics.
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/stage-1a/` });
  await until('index', `return document.querySelectorAll('main section h2 a').length`);
  const links = await js(`return [...document.querySelectorAll('main section h2 a')].map(a => a.getAttribute('href'))`);
  check('index: 19 lessons, the unplugged start first, 1 from Fundamental Robotics', links.length === 19 && ['sos-lamp/', 'crossroads/', 'quiz-buzzer/', 'siren-machine/', 'treasure-alarm/', 'digital-dice/', 'robot-claw/', 'mimic-face/'].every((h) => links.includes(h)) && links[0] === 'thinking-like-a-robot/' && links.filter((h) => h.startsWith('../robotics/')).length === 1, links.join(' '));
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/stage-1a/thinking-like-a-robot/` });
  await until('unplugged lesson', `return document.querySelector('h1') && document.querySelector('h1').textContent === 'Thinking Like a Robot'`);
  const un = await js(`return { svg: !!document.querySelector('svg[aria-label="Flowchart of a night lamp"]'), cards: (document.body.innerText.match(/FORWARD 1 step|TURN LEFT|REPEAT/g) || []).length, sessions: [...document.querySelectorAll('h2')].filter(h => /^Session [12]:/.test(h.textContent)).length }`);
  check('unplugged lesson: two sessions, the night-lamp flowchart and the command cards', un.svg && un.sessions === 2 && un.cards >= 3, JSON.stringify(un));
  await shot('stage1a-unplugged.png');
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/` });
  await until('lessons index', `return document.body.innerText.includes('Stage 1A robotics')`);
  check('the lessons page links to Stage 1A', true);
} catch (err) {
  check('test ran to the end', false, err.message);
  await shot('stage1a-failure.png').catch(() => {});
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
