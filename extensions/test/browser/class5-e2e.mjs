// Class 5 lessons in the real editor (headless Chrome): each project loads, the green flag runs,
// and the sprites do what the lesson promises; the face, hand and voice AI and the microphone
// are scripted, so the test checks our blocks, not the camera. Fix-the-bug versions are checked
// to show their bug. Needs gui/build with the lessons built with
// STARTER_BASE=http://localhost:8177/extensions/. Run from extensions/: node test/browser/class5-e2e.mjs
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
// The whole test takes several minutes. To run it in parts side by side: ONLY=serve keeps the site up
// (stop it when done), then ONLY=motion, camera, apps, games, ai or robots, each with its own DEBUG_PORT.
const ONLY = process.env.ONLY || '';
const part = (name) => !ONLY || ONLY === name;
await new Promise((ok, no) => { server.once('error', (e) => (ONLY && e.code === 'EADDRINUSE' ? ok() : no(e))); server.listen(PORT, ok); });
if (ONLY === 'serve') await new Promise(() => {});
const DEBUG_PORT = Number(process.env.DEBUG_PORT || 9336);


// ---- Chrome over the DevTools protocol -----------------------------------------------
const profile = fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 'c5-e2e-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1400,900', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', 'about:blank'], { stdio: 'ignore' });
let ws;
for (let i = 0; i < 50 && !ws; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json`)).json();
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
// The face / hand AI, scripted: the extension's own vision runtime reports what we set.
const fakeVision = `const m = await import('/extensions/vision-runtime.js'); const v = m.getVision(vm.runtime);
  v.want = () => {}; v.faces = () => window.__faces || []; v.hands = () => window.__hands || []; return true;`;
const T = (name) => `vm.runtime.targets.find(t => t.isOriginal && t.sprite.name === ${JSON.stringify(name)})`;
const pos = (name) => js(`const t = ${T(name)}; return { x: Math.round(t.x), y: Math.round(t.y), costume: t.getCostumes()[t.currentCostume].name, visible: t.visible, size: Math.round(t.size) }`);
const bubble = (name) => js(`const t = ${T(name)}; const b = t.getCustomState('Scratch.looks'); return b && b.text || ''`);
const varOf = (name) => js(`const s = vm.runtime.getTargetForStage(); const v = Object.values(s.variables).find(v => v.name === ${JSON.stringify(name)}); return v ? v.value : null`);

async function open(slug, file = 'project.sb3', ext = null) {
  const url = `http://localhost:${PORT}/lessons/class-5/${slug}/${file}`;
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/editor?project_url=${encodeURIComponent(url)}` });
  await until(`${slug}/${file} loaded`, `return window.vm && vm.runtime.targets.length > 1 ${ext ? `&& vm.extensionManager.isExtensionLoaded(${JSON.stringify(ext)})` : ''}`, 40000);
  await sleep(800);
}
const flagRun = async () => { await js('vm.greenFlag(); return true;'); await sleep(300); };
const stop = () => js('vm.stopAll(); return true;');
const within = async (name, ms, test) => { const end = Date.now() + ms; let last; while (Date.now() < end) { last = await test(); if (last === true) break; await sleep(150); } check(name, last === true, last === true ? '' : JSON.stringify(last)); };

const typeAnswer = async (text) => { await js(`vm.runtime.emit('ANSWER', ${JSON.stringify(String(text))}); return true;`); await sleep(250); };
const click = (name) => js(`const t = ${T(name)}; vm.runtime.startHats('event_whenthisspriteclicked', null, t); return true;`);
const hold = (k, down) => js(`vm.postIOData('keyboard', { key: ${JSON.stringify(k)}, isDown: ${down} }); return true;`);

try {
  await cdp('Runtime.enable');
  await cdp('Page.enable');

  if (part('motion')) {
  // Walking Cat: walks and turns round at the edge; the bug version gets stuck at the edge.
  await open('walking-cat');
  await flagRun();
  await within('walking cat: walks (x changes, costumes change)', 3000, async () => { const p = await pos('Cat'); return p.x > -100 || p; });
  await within('walking cat: bounces back from the right edge', 12000, async () => { const d = await js(`return ${T('Cat')}.direction`); return d === -90 || d; });
  await open('walking-cat', 'fix-the-bug.sb3');
  await flagRun();
  await sleep(8000);
  { const p = await pos('Cat'); const d = await js(`return ${T('Cat')}.direction`); check('walking cat bug: stuck at the right edge, still facing right', p.x > 150 && d === 90, JSON.stringify({ ...p, d })); }
  await stop();

  // Hungry Fish: food under the fish → one point and the food moves; the bug keeps scoring.
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('hungry-fish', file);
    await flagRun();
    await js(`const f = ${T('Food')}, fish = ${T('Fish')}; f.setXY(fish.x, fish.y); return true;`);
    await sleep(1500);
    const score = await varOf('score');
    const food = await pos('Food'); const fish = await pos('Fish');
    const moved = Math.hypot(food.x - fish.x, food.y - fish.y) > 40;
    check(bug ? 'hungry fish bug: the food stays and the score runs up' : 'hungry fish: one bite = 1 point, the food moves away', bug ? (score > 2 && !moved) : (score === 1 && moved), JSON.stringify({ score, food, fish }));
    await stop();
  }

  // Cat and Mouse: the cat catches the mouse; the bug cat goes to the cheese instead.
  await open('cat-and-mouse');
  await flagRun();
  await within('cat and mouse: the cat chases and catches you', 15000, async () => { const b = await bubble('Cat'); return /Caught you/.test(b) || b; });
  await open('cat-and-mouse', 'fix-the-bug.sb3');
  await flagRun();
  await within('cat and mouse bug: the cat sits on the cheese, never catches', 15000, async () => {
    const c = await pos('Cat'), ch = await pos('Cheese'), b = await bubble('Cat');
    return (Math.hypot(c.x - ch.x, c.y - ch.y) < 30 && !/Caught/.test(b)) || { c, ch, b };
  });
  await stop();

  // Birthday Card: walk in, then speak, then the cake; the bug speaks off screen.
  await open('birthday-card');
  await flagRun();
  await sleep(500);
  { const p = await pos('Kid'); const b = await bubble('Kid'); check('birthday card: walks in silent first', p.x < -150 && b === '', JSON.stringify({ p, b })); }
  await within('birthday card: then the cake appears', 9000, async () => { const c = await pos('Cake'); return c.visible || c; });
  await open('birthday-card', 'fix-the-bug.sb3');
  await flagRun();
  await sleep(500);
  { const p = await pos('Kid'); const b = await bubble('Kid'); check('birthday card bug: speaks while still off screen', p.x < -250 && /Happy Birthday/.test(b), JSON.stringify({ p, b })); }
  await stop();

  // Earth to Saturn: two presses of → reach Mars (the bug reaches Jupiter).
  for (const [file, want] of [['project.sb3', 'Mars'], ['fix-the-bug.sb3', 'Jupiter']]) {
    await open('earth-to-saturn', file);
    await flagRun();
    await sleep(500);
    for (let i = 0; i < 2; i++) { await js(key('ArrowRight')); await sleep(2600); }
    const a = await pos('Astronaut'); const pl = await pos(want);
    check(`earth to saturn${file.includes('bug') ? ' bug' : ''}: stop 3 is ${want}`, Math.hypot(a.x - pl.x, a.y - 40 - pl.y) < 5 && (await varOf('stop')) === 3, JSON.stringify({ a, pl }));
    await stop();
  }

  // Dance Party: still dancing after 2 s; the bug has already finished.
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('dance-party', file);
    await flagRun();
    await sleep(2000);
    const b = await bubble('Dancer');
    check(bug ? 'dance party bug: the dance is over at once' : 'dance party: still dancing after 2 s', bug ? /Ta-da/.test(b) : b === '', b);
    await stop();
  }

  }

  if (part('camera')) {
  // Emoji Mirror: smile → happy, mouth open → surprised, eyes closed → sleepy; the bug swaps two.
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('emoji-mirror', file, 'blockmlFace');
    await js(fakeVision);
    await flagRun();
    const seen = [];
    for (const f of [{ smile: 90 }, { smile: 10, 'mouth open': 80 }, { smile: 10, 'left eye open': 5, 'right eye open': 5 }, { smile: 10 }]) {
      await js(`window.__faces = [{ features: ${JSON.stringify(f)}, points: {} }]; return true;`);
      await sleep(500);
      seen.push((await pos('Emoji')).costume);
    }
    const want = bug ? 'surprised happy sleepy calm' : 'happy surprised sleepy calm';
    check(`emoji mirror${bug ? ' bug' : ''}: ${want}`, seen.join(' ') === want, seen.join(' '));
    await stop();
  }

  // Parachute Pal: hand up → flies up; no hand → falls; the bug falls when the hand is up.
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('parachute-pal', file, 'blockmlHands');
    await js(fakeVision);
    await flagRun();
    await sleep(2400);
    await js(`window.__hands = [{ points: { wrist: { x: 0, y: 120 } }, gesture: 'open', fingersUp: 5 }]; return true;`);
    const y0 = (await pos('Pal')).y; await sleep(1000); const p1 = await pos('Pal');
    check(bug ? 'parachute pal bug: hand up → falls' : 'parachute pal: hand up → flies up, parachute open', bug ? p1.y < y0 : (p1.y > y0 && p1.costume === 'flying'), JSON.stringify({ y0, p1 }));
    if (!bug) {
      await js(`window.__hands = []; return true;`);
      const y1 = (await pos('Pal')).y; await sleep(1000); const p2 = await pos('Pal');
      check('parachute pal: no hand → falls', p2.y < y1 && p2.costume === 'falling', JSON.stringify({ y1, p2 }));
    }
    await stop();
  }

  // Fruit Catcher: the basket follows the nose's x; the bug follows y.
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('fruit-catcher', file, 'blockmlFace');
    await js(fakeVision);
    await flagRun();
    await js(`window.__faces = [{ features: {}, points: { 'nose tip': { x: 120, y: -30 } } }]; return true;`);
    await sleep(800);
    const b = await pos('Basket');
    check(bug ? 'fruit catcher bug: basket takes the nose y' : 'fruit catcher: basket follows the nose x', bug ? b.x === -30 : b.x === 120, JSON.stringify(b));
    await stop();
  }

  // Random costumes really are random: with the highest random number, costume 3 is worn.
  for (const [slug, sprite, ext] of [['fruit-catcher', 'Fruit', 'blockmlFace'], ['balloon-pop', 'Balloon']]) {
    await open(slug, 'project.sb3', ext);
    if (ext) await js(fakeVision);
    await js('window.__random = Math.random; Math.random = () => 0.999; return true;');
    await flagRun();
    await sleep(1500);
    const n = await js(`const t = vm.runtime.targets.filter(t => t.sprite.name === ${JSON.stringify(sprite)}).pop(); return t.currentCostume + 1;`);
    check(`${slug}: pick random chooses the costume`, n === 3, String(n));
    await js('Math.random = window.__random; return true;');
    await stop();
  }

  // Loud Rocket: loud → climbs; quiet → sinks; the bug climbs when quiet.
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('loud-rocket', file);
    await js(`vm.runtime.audioEngine && (vm.runtime.audioEngine.getLoudness = () => window.__loud ?? 0); return true;`);
    await js('window.__loud = 0; return true;');
    await flagRun();
    await sleep(500);
    await js('window.__loud = 70; return true;');
    const y0 = (await pos('Rocket')).y; await sleep(800); const p = await pos('Rocket');
    check(bug ? 'loud rocket bug: loud → sinks' : 'loud rocket: loud → climbs with the flame', bug ? p.y <= y0 : (p.y > y0 && p.costume === 'flying'), JSON.stringify({ y0, p }));
    await stop();
  }

  // Air Painter: brush follows the fingertip; pen down only when pointing (the bug always draws).
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('air-painter', file, 'blockmlHands');
    await js(fakeVision);
    await flagRun();
    await sleep(2300);
    await js(`window.__hands = [{ points: { index_finger_tip: { x: -50, y: 40 }, wrist: { x: -50, y: 0 } }, gesture: 'open', fingersUp: 5 }]; return true;`);
    await sleep(500);
    const b = await pos('Brush');
    const down = await js(`const t = ${T('Brush')}; const s = t.getCustomState('Scratch.pen'); return !!(s && s.penDown)`);
    check(bug ? 'air painter bug: pen down with an open hand' : 'air painter: brush at the fingertip, pen up with an open hand', b.x === -50 && b.y === 40 && down === bug, JSON.stringify({ b, down }));
    if (!bug) {
      await js(`window.__hands[0].gesture = 'pointing'; return true;`);
      await sleep(400);
      const d2 = await js(`const s = ${T('Brush')}.getCustomState('Scratch.pen'); return !!(s && s.penDown)`);
      check('air painter: pointing → pen down', d2, String(d2));
    }
    await stop();
  }

  // Talking Pet: heard words start their scripts (speech scripted through the voice state).
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('talking-pet', file, 'blockmlVoice');
    await js('window.__blockmlVoice.listening = true; return true;');
    await flagRun();
    await js(`window.__blockmlVoice.heard = 'sit'; window.__blockmlVoice.heardAt = performance.now(); return true;`);
    await sleep(600);
    const c = (await pos('Pet')).costume;
    check(bug ? 'talking pet bug: “sit” → sleep' : 'talking pet: “sit” → sit', c === (bug ? 'sleep' : 'sit'), c);
    if (!bug) {
      await sleep(1500);
      await js(`window.__blockmlVoice.heard = 'sleep'; window.__blockmlVoice.heardAt = performance.now(); return true;`);
      await sleep(600);
      check('talking pet: “sleep” → sleep', (await pos('Pet')).costume === 'sleep');
    }
    await stop();
  }

  }

  if (part('apps')) {
  // ---- Unit 4: apps ------------------------------------------------------------------------
  for (const [file, want] of [['project.sb3', 5], ['fix-the-bug.sb3', 13]]) {
    await open('calculator', file);
    await flagRun();
    await sleep(2300);
    await click('Calc'); await sleep(300);
    for (const a of ['9', '4', '-']) await typeAnswer(a);
    await sleep(300);
    check(`calculator${want === 13 ? ' bug' : ''}: 9 - 4 = ${want}`, (await varOf('result')) === want, String(await varOf('result')));
    await stop();
  }
  for (const [file, want] of [['project.sb3', 3], ['fix-the-bug.sb3', 2]]) {
    await open('quiz-master', file);
    await flagRun();
    await sleep(2300);
    for (const a of ['Delhi', '56', 'Mars']) { await typeAnswer(a); await sleep(2300); }
    check(`quiz master${want === 2 ? ' bug' : ''}: all right answers → ${want}`, (await varOf('score')) === want, String(await varOf('score')));
    await stop();
  }
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('times-table-tutor', file, 'blockmlVoice');
    await flagRun();
    await typeAnswer('7');
    await sleep(3000);
    const lines = await js(`const s = vm.runtime.getTargetForStage(); return Object.values(s.variables).find(v => v.name === 'lines').value`);
    check(bug ? 'times table bug: says 7 × 1 again and again' : 'times table: 7 × 1, 7 × 2, 7 × 3 …', bug ? lines.length >= 2 && lines.every((l) => l === '7 × 1 = 7') : lines.slice(0, 3).join('|') === '7 × 1 = 7|7 × 2 = 14|7 × 3 = 21', lines.join('|'));
    await stop();
  }
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('class-vote', file);
    await flagRun();
    for (const n of ['Banana', 'Banana', 'Mango']) { await click(n); await sleep(400); }
    const b = await varOf('Banana'), a = await varOf('Apple');
    check(bug ? 'class vote bug: Banana’s votes go to Apple' : 'class vote: 2 Banana votes counted', bug ? (a === 2 && b === 0) : (b === 2 && a === 0), JSON.stringify({ a, b }));
    if (!bug) { await js(key('w')); await sleep(300); check('class vote: W says Banana wins', /Banana wins/.test(await bubble('Counter')), await bubble('Counter')); }
    await stop();
  }
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('qr-reader', file, 'blockmlScan');
    await js(`const m = await import('/extensions/vision-runtime.js'); const v = m.getVision(vm.runtime); v.want = () => {}; v.codes = () => window.__codes || []; return true;`);
    await flagRun();
    await js(`window.__codes = [{ kind: 'qr', text: 'Treasure is under the mat', x: 0, y: 0, width: 100, height: 100, size: 100 }]; return true;`);
    await sleep(800);
    const b = await bubble('Reader');
    check(bug ? 'qr reader bug: never reads the code' : 'qr reader: says the code’s text', bug ? !/Treasure/.test(b) : /Treasure is under the mat/.test(b), b);
    await js('window.__codes = []; return true;');
    await stop();
  }

  }

  if (part('games')) {
  // ---- Unit 5: games ---------------------------------------------------------------------
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('maze-runner', file);
    await flagRun();
    await sleep(1700);
    await hold('ArrowRight', true); await sleep(2000); await hold('ArrowRight', false);
    const r = await pos('Runner');
    check(bug ? 'maze runner bug: walks through the first wall' : 'maze runner: the first wall stops the runner', bug ? r.x > -130 : r.x < -150, JSON.stringify(r));
    if (!bug) {
      await js(`${T('Runner')}.setXY(190, 60); return true;`);
      await hold('ArrowUp', true); await sleep(800); await hold('ArrowUp', false);
      await within('maze runner: reaching the green exit wins', 2000, async () => /escaped/.test(await bubble('Runner')) || await bubble('Runner'));
    }
    await stop();
  }
  for (const [file, want] of [['project.sb3', 'Smaller'], ['fix-the-bug.sb3', 'Bigger']]) {
    await open('guess-my-number', file);
    await flagRun();
    await sleep(300);
    await js(`const s = vm.runtime.getTargetForStage(); Object.values(s.variables).find(v => v.name === 'secret').value = 30; return true;`);
    await sleep(2000);
    await typeAnswer('50');
    const b = await bubble('Bot');
    check(`guess my number${want === 'Bigger' ? ' bug' : ''}: secret 30, guess 50 → ${want}`, b.startsWith(want), b);
    await typeAnswer('30'); await sleep(300);
    if (want === 'Smaller') check('guess my number: 30 wins in 2 tries', /Yes! It was 30\. You took 2 tries/.test(await bubble('Bot')), await bubble('Bot'));
    await stop();
  }
  for (const [file, want] of [['project.sb3', 2], ['fix-the-bug.sb3', 1]]) {
    await open('balloon-pop', file);
    await flagRun();
    await sleep(2000);
    for (let i = 0; i < 2; i++) {
      await js(`const c = vm.runtime.targets.find(t => !t.isOriginal && t.sprite.name === 'Balloon' && t.getCostumes()[t.currentCostume].name !== 'pop'); vm.runtime.startHats('event_whenthisspriteclicked', null, c); return true;`);
      await sleep(400);
    }
    check(`balloon pop${want === 1 ? ' bug' : ''}: two pops → score ${want}`, (await varOf('score')) === want, String(await varOf('score')));
    await stop();
  }
  for (const [file, want] of [['project.sb3', 2], ['fix-the-bug.sb3', 4]]) {
    await open('meteor-dodge', file);
    await flagRun();
    await sleep(300);
    await js(`const m = ${T('Meteor')}, s = ${T('Ship')}; m.setXY(s.x, s.y + 20); return true;`);
    await sleep(600);
    check(`meteor dodge${want === 4 ? ' bug' : ''}: a hit → lives ${want}`, (await varOf('lives')) === want, String(await varOf('lives')));
    await stop();
  }
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('race-car', file);
    await flagRun();
    await sleep(250);
    const onRoad = await varOf('speed');
    await js(`${T('Car')}.setXY(-200, 100); return true;`);
    await sleep(400);
    const onGrass = await varOf('speed');
    check(bug ? 'race car bug: slow on the road, fast on the grass' : 'race car: fast on the road, slow on the grass', bug ? (onRoad === 1 && onGrass === 4) : (onRoad === 4 && onGrass === 1), JSON.stringify({ onRoad, onGrass }));
    await stop();
  }

  }

  if (part('ai')) {
  // ---- Unit 6: AI ----------------------------------------------------------------------
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('rock-paper-scissors', file, 'blockmlHands');
    await flagRun();
    const round = async (me, cpu) => { await js(`const s = vm.runtime.getTargetForStage(); const set = (n, x) => Object.values(s.variables).find(v => v.name === n).value = x; set('me', '${me}'); set('computer', '${cpu}'); vm.runtime.startHats('event_whenbroadcastreceived', { BROADCAST_OPTION: 'decide' }); return true;`); await sleep(300); return varOf('result'); };
    const got = [await round('scissors', 'paper'), await round('rock', 'scissors'), await round('paper', 'scissors'), await round('rock', 'rock')];
    const want = bug ? ['Computer wins!', 'You win!', 'Computer wins!', 'Draw!'] : ['You win!', 'You win!', 'Computer wins!', 'Draw!'];
    check(`rock paper scissors${bug ? ' bug' : ''}: the rules`, got.join('|') === want.join('|'), got.join('|'));
    if (!bug) {
      await js(fakeVision);
      await js(`window.__hands = [{ points: {}, gesture: 'victory', fingersUp: 2 }]; return true;`);
      await js(key(' ')); await sleep(2800);
      check('rock paper scissors: two fingers = scissors', (await varOf('me')) === 'scissors', String(await varOf('me')));
      await js('window.__hands = []; return true;');
    }
    await stop();
  }
  for (const [slug, ext] of [['what-is-ai', 'blockmlLens'], ['happy-or-sad', 'blockmlImage'], ['weather-buddy', 'blockmlWeather'], ['talk-to-ai', 'blockmlChat']]) {
    await open(slug, 'project.sb3', ext);
    check(`${slug}: loads with its AI blocks`, true);
  }

  }

  if (part('robots')) {
  // ---- Unit 7: robots on the virtual board -------------------------------------------------
  await open('blink-and-chase', 'project.sb3', 'blockmlArduino');
  await flagRun();
  await expectPanel('blink and chase: pin 8 blinks', /pin 8 · red LED HIGH/, 3000);
  await expectPanel('blink and chase: then the chase reaches pin 10', /pin 10 · green LED HIGH/, 6000);
  await stop();
  await open('traffic-light', 'project.sb3', 'blockmlArduino');
  await flagRun();
  await expectPanel('traffic light: red first', /pin 8 · red LED HIGH/, 2000);
  await expectPanel('traffic light: then green', /pin 10 · green LED HIGH/, 6000);
  await expectPanel('traffic light: then yellow', /pin 9 · yellow LED HIGH/, 6000);
  await stop();
  await open('traffic-light', 'fix-the-bug.sb3', 'blockmlArduino');
  await flagRun();
  await sleep(11000);
  check('traffic light bug: yellow never comes on', !/yellow LED HIGH/.test(await js(parts)) && (await varOf('light')) !== 'YELLOW: get ready to stop', await js(parts));
  await stop();
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('doorbell', file, 'blockmlArduino');
    await flagRun();
    await sleep(1200);
    const before = await varOf('visitors');
    check(bug ? 'doorbell bug: rings by itself' : 'doorbell: silent until pressed', bug ? before > 0 : before === 0, String(before));
    if (!bug) {
      await until('switch', clickSwitch('input pull-up'));
      await expectPanel('doorbell: pressed → ding (660 Hz)', /♪ 660 Hz/, 3000);
    }
    await stop();
  }
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('night-lamp', file, 'blockmlArduino');
    await flagRun();
    await until('ldr slider', slider('light sensor', 100));
    await expectPanel(bug ? 'night lamp bug: dark → lamp off' : 'night lamp: dark → lamp on', bug ? /pin 9 · white LED LOW/ : /pin 9 · white LED HIGH/, 3000);
    await js(slider('light sensor', 900));
    await expectPanel(bug ? 'night lamp bug: bright → lamp on' : 'night lamp: bright → lamp off', bug ? /pin 9 · white LED HIGH/ : /pin 9 · white LED LOW/, 3000);
    await stop();
  }
  await open('robot-music', 'project.sb3', 'blockmlArduino');
  await flagRun();
  await expectPanel('robot music: the tune starts on Sa (262 Hz)', /♪ 262 Hz/, 2000);
  await expectPanel('robot music: then Pa (392 Hz)', /♪ 392 Hz/, 4000);
  await stop();
  await js(key('6'));
  await expectPanel('robot music: key 6 plays Dha (440 Hz)', /♪ 440 Hz/, 2000);
  await stop();
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('waving-robot', file, 'blockmlArduino');
    await flagRun();
    await js(key(' '));
    if (bug) { await sleep(1500); check('waving robot bug: never reaches 135°', !/servo 135°/.test(await js(parts)), await js(parts)); }
    else await expectPanel('waving robot: space → waves to 135°', /servo 135°/, 2000);
    await stop();
  }
  for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
    await open('face-lock-light', file, 'blockmlFace');
    await js(fakeVision);
    await flagRun();
    await js(`window.__faces = [{ features: { smile: 90 }, points: {} }]; return true;`);
    await expectPanel(bug ? 'face lock bug: smile → red on' : 'face lock: smile → green on, red off', bug ? /pin 8 · red LED HIGH/ : /pin 8 · red LED LOW.*pin 10 · green LED HIGH/, 3000);
    await js(`window.__faces = [{ features: { smile: 10 }, points: {} }]; return true;`);
    if (!bug) await expectPanel('face lock: no smile → red on', /pin 8 · red LED HIGH.*pin 10 · green LED LOW/, 3000);
    await stop();
  }

  // The quiz letters on the teacher page match the shuffled options on the lesson page.
  const teacherJson = JSON.parse(fs.readFileSync(path.join('..', 'api', '_teacher', 'class-5.json'), 'utf8'));
  let keyOk = 0;
  for (const slug of ['walking-cat', 'race-car', 'show-day']) {
    await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/class-5/${slug}/` });
    await until(`${slug} page`, `return document.querySelectorAll('section ol li').length > 0`);
    const shown = await js(`const qs = [...document.querySelectorAll('h2')].find(h => h.textContent === 'Quick quiz').parentElement; return [...qs.querySelectorAll('ol > li')].map(li => [...li.querySelectorAll('.tag')].map(t => t.textContent))`);
    const keyText = teacherJson.items.find((i) => i.url.endsWith(`/${slug}/`)).answer.replace(/.*Quiz:<\/b> /, '');
    const letters = keyText.split(' · ').map((s) => s.split(' ')[1]);
    const rights = { 'walking-cat': ['costumes', 'if on edge, bounce', 'forever'], 'race-car': ['touching the grass colour', 'turn the car', 'greater than 170'], 'show-day': ['what it does and how it works', 'listen and answer simply', 'how you solved a problem'] }[slug];
    if (letters.every((l, i) => shown[i]['abcd'.indexOf(l)] === `${l}) ${rights[i]}`)) keyOk++;
  }
  check('teacher quiz key matches the lesson pages', keyOk === 3, String(keyOk));

  // The Class 5 index lists all 48 classes; built ones are links.
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/class-5/` });
  await until('index', `return document.querySelectorAll('main li').length`);
  const idx = await js(`return { items: document.querySelectorAll('main li').length, links: document.querySelectorAll('main li a').length }`);
  check('class 5 index: 48 classes, all built', idx.items === 48 && idx.links === 48, JSON.stringify(idx));
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/class-5/parachute-pal/` });
  await until('lesson page', `return document.querySelector('h1') && document.querySelector('h1').textContent === 'Parachute Pal'`);
  const lp = await js(`return { open: !!document.querySelector('a[data-project="project.sb3"]').href.includes('/editor?project_url='), quiz: document.querySelectorAll('section ol li .tag').length }`);
  check('lesson page: opens in Studio, quiz shown', lp.open && lp.quiz >= 8, JSON.stringify(lp));
  await shot('class5-lesson.png');
  }
} catch (err) {
  check('test ran to the end', false, err.message);
  await shot('class5-failure.png').catch(() => {});
} finally {
  const errors = logs.filter((l) => /exception|error/i.test(l) && !/favicon|DevTools|sw\.js|serviceWorker|getUserMedia|weather|NotAllowed|NotFound|vosk|Vosk|model/i.test(l));
  if (errors.length) console.log('browser errors:\n  ' + errors.slice(0, 15).join('\n  '));
  ws.close();
  chrome.kill();
  server.close();
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
}
