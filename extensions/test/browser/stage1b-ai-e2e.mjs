// The Stage 1B AI apps (Voice Notebook, Drone Delivery) in the real editor (headless Chrome). The
// voice AI and the hand AI are scripted, so the test checks our blocks.
// Needs gui/build with the lessons built with STARTER_BASE=http://localhost:8177/extensions/.
// Run from extensions/: node test/browser/stage1b-ai-e2e.mjs
// (parts: notebook, notebookai, drone, dronemiss, droneai, dronesafe, pages)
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
// To run the parts side by side: ONLY=serve keeps the site up (stop it when done), and
// ONLY=<part>, each with its own DEBUG_PORT, use the site that is already there.
await new Promise((ok, no) => { server.once('error', (e) => (e.code === 'EADDRINUSE' ? ok() : no(e))); server.listen(PORT, ok); });
if (process.env.ONLY === 'serve') await new Promise(() => {});
const ONLY = process.env.ONLY;
const part = (name) => !ONLY || ONLY === name;
const DEBUG_PORT = Number(process.env.DEBUG_PORT || 9336);


// ---- Chrome over the DevTools protocol -----------------------------------------------
const profile = fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 's1ba-e2e-'));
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

const key = (k) => `vm.postIOData('keyboard', { key: ${JSON.stringify(k)}, isDown: true }); await new Promise(r => setTimeout(r, 120)); vm.postIOData('keyboard', { key: ${JSON.stringify(k)}, isDown: false }); return true;`;
const hold = (k, down) => js(`vm.postIOData('keyboard', { key: ${JSON.stringify(k)}, isDown: ${down} }); return true;`);
// The face / hand AI, scripted: the extension's own vision runtime reports what we set.
const fakeVision = `const m = await import('/extensions/vision-runtime.js'); const v = m.getVision(vm.runtime);
  v.want = () => {}; v.faces = () => window.__faces || []; v.hands = () => window.__hands || []; return true;`;
const T = (name) => `vm.runtime.targets.find(t => t.isOriginal && t.sprite.name === ${JSON.stringify(name)})`;
const pos = (name) => js(`const t = ${T(name)}; return { x: Math.round(t.x), y: Math.round(t.y), costume: t.getCostumes()[t.currentCostume].name, visible: t.visible, size: Math.round(t.size) }`);
const bubble = (name) => js(`const t = ${T(name)}; const b = t.getCustomState('Scratch.looks'); return b && b.text || ''`);
const varOf = (name) => js(`const s = vm.runtime.getTargetForStage(); const v = Object.values(s.variables).find(v => v.name === ${JSON.stringify(name)}); return v ? v.value : null`);

async function open(slug, file = 'basic.sb3', ext = null) {
  const url = `http://localhost:${PORT}/lessons/stage-1b/${slug}/${file}`;
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/editor?project_url=${encodeURIComponent(url)}` });
  await until(`${slug}/${file} loaded`, `return window.vm && vm.runtime.targets.length > 1 ${ext ? `&& vm.extensionManager.isExtensionLoaded(${JSON.stringify(ext)})` : ''}`, 40000);
  await sleep(800);
}
const flagRun = async () => { await js('vm.greenFlag(); return true;'); await sleep(300); };
const stop = () => js('vm.stopAll(); return true;');
const within = async (name, ms, test) => { const end = Date.now() + ms; let last; while (Date.now() < end) { last = await test(); if (last === true) break; await sleep(150); } check(name, last === true, last === true ? '' : JSON.stringify(last)); };

try {
  await cdp('Runtime.enable');
  await cdp('Page.enable');
  const num = async (name) => Number(await varOf(name));
  const notes = () => js(`return Object.values(vm.runtime.getTargetForStage().variables).find(v => v.name === 'notes').value`);
  const bubbleOf = (name) => bubble(name);

  if (part('notebook')) {
    // Type one line; the next question (in Tiger's speech bubble) is the reply.
    const type = async (line) => {
      await until('a question', `return window.__q !== null && window.__q !== undefined`);
      await js(`window.__q = null; vm.runtime.emit('ANSWER', ${JSON.stringify(line)}); return true;`);
      return until(`a reply to ${line}`, `return window.__q`);
    };
    const start = async (file) => { await open('voice-notebook', file); await js(`window.__q = null; vm.runtime.on('QUESTION', q => { if (q !== null) window.__q = q || (${T('Tiger')}.getCustomState('Scratch.looks') || {}).text; }); return true;`); await flagRun(); };
    await start('basic.sb3');
    check('notebook: starts by telling what to type', (await until('hello', 'return window.__q')) === 'Hello! Type: remember milk');
    const talk = [['remember milk', 'I wrote down milk.'], ['remember two green mangoes', 'I wrote down two green mangoes.'], ['REMEMBER Milk', 'Milk is already there.'], ['remember', 'Remember what?'], ['remember 7 eggs', 'I wrote down 7 eggs.'],
      ['read', 'You have: milk, two green mangoes, 7 eggs, '], ['remove two green mangoes', 'I took off two green mangoes.'], ['remove tea', 'I can’t find tea.'], ['dance now', 'I don’t know the word dance yet.'],
      ['clear', 'Clear everything? Type yes or no.'], ['no', 'I kept everything.'], ['read', 'You have: milk, 7 eggs, '], ['clear', 'Clear everything? Type yes or no.'], ['yes', 'All gone.'], ['read', 'Your notebook is empty.']];
    const wrong = [];
    for (const [line, want] of talk) { const got = await type(line); if (got !== want) wrong.push({ line, got, want }); if (line === 'remember 7 eggs') await shot('voice-notebook.png'); }
    check(`notebook: ${talk.length} typed lines get the right answers`, wrong.length === 0, JSON.stringify(wrong));
    check('notebook: tells the time', /^It is \d+ \d+\.$/.test(await type('time')), await js('return window.__q'));
    await type('remember eggs');
    check('notebook: command and details are cut at the first space', (await varOf('command')) === 'remember' && (await varOf('details')) === 'eggs');
    await stop(); await flagRun(); await sleep(300);
    check('notebook: the notes are still there after the green flag', JSON.stringify(await notes()) === '["eggs"]', JSON.stringify(await notes()));
    await stop();
    await start('fix-the-bug.sb3');
    for (const t of ['remember milk', 'remember bread', 'remember eggs']) await type(t);
    const said = await type('remove eggs');
    check('notebook bug: says eggs, but takes off the first note', said === 'I took off eggs.' && JSON.stringify(await notes()) === '["bread","eggs"]', JSON.stringify(await notes()));
    await stop();
  }

  if (part('notebookai')) {
    await open('voice-notebook', 'ai.sb3', 'blockmlVoice');
    // The voice AI, scripted: the test decides what it heard, and keeps what Tiger speaks.
    await js(`const p = vm.runtime._primitives; window.__heard = ''; window.__said = [];
      const words = (t) => String(t).toLowerCase().split(/[^a-z0-9']+/).filter(Boolean);
      p.blockmlVoice_isReady = () => true; p.blockmlVoice_startListening = () => {}; p.blockmlVoice_listenForAny = () => {};
      p.blockmlVoice_whatIHeard = () => window.__heard; p.blockmlVoice_clearHeard = () => { window.__heard = ''; };
      p.blockmlVoice_heardWord = ({ WORD }) => words(window.__heard).includes(String(WORD).toLowerCase());
      p.blockmlVoice_speakAndWait = ({ TEXT }) => { window.__said.push(String(TEXT)); }; return true;`);
    const hear = async (line, wait = true) => {
      const n = await js('return window.__said.length');
      await js(`window.__heard = ${JSON.stringify(line)}; return true;`);
      return wait ? until(`an answer to ${line}`, `return window.__said.length > ${n} && window.__said[window.__said.length - 1]`) : '';
    };
    await flagRun(); await until('hello', 'return window.__said.length === 1');
    await hear('what a nice day', false); await sleep(700);
    check('notebook AI: talk without the wake word is ignored', (await js('return window.__said.length')) === 1 && (await varOf('sentence')) !== 'what a nice day');
    const talk = [['tiger remember milk', 'I wrote down milk.'], ['tiger', 'Yes?'], ['remember brown bread', 'I wrote down brown bread.'], ['tiger read', 'You have: milk, brown bread, '], ['tiger remove milk', 'I took off milk.'],
      ['hey tiger remember tea', 'I don’t know the word hey yet.'], ['tiger clear', 'Clear everything? Say: Tiger, yes. Or: Tiger, no.'], ['tiger no', 'I kept everything.'], ['tiger clear', 'Clear everything? Say: Tiger, yes. Or: Tiger, no.'], ['tiger yes', 'All gone.']];
    const wrong = [];
    for (const [line, want] of talk) { const got = await hear(line); if (got !== want) wrong.push({ line, got, want }); if (line === 'remember brown bread') await shot('voice-notebook-ai.png'); }
    check(`notebook AI: ${talk.length} spoken lines get the right answers`, wrong.length === 0, JSON.stringify(wrong));
    await stop();
  }

  const mouse = (x, y, down = false) => js(`vm.postIOData('mouse', { x: ${x + 240}, y: ${180 - y}, canvasWidth: 480, canvasHeight: 360, isDown: ${down} }); return true;`);
  // Fly five parcels the way a player would. move(x, y, closed) is the mouse or the hand.
  const deliver = async (move, ms, name) => {
    let shotDone = false; const end = Date.now() + ms; const seen = new Set();
    while (Date.now() < end && (await num('delivered')) < 5) {
      const s = await js(`const d = ${T('Drone')}, h = ${T('House')}, g = (n) => Object.values(vm.runtime.getTargetForStage().variables).find(v => v.name === n).value; return { x: d.x, y: d.y, h: h.x, parcel: g('parcel'), wind: Number(g('wind')) }`);
      seen.add(s.parcel);
      const aim = (x) => x - s.wind * 8;
      if (s.parcel === 'waiting') await move(aim(-150), -10, Math.abs(s.x + 150) < 14 && Math.abs(s.y + 10) < 14);
      else if (s.parcel === 'carried') { await move(aim(s.h), 0, !(Math.abs(s.x - s.h) < 12)); if (!shotDone && s.x > -60) { await shot(name); shotDone = true; } }
      else await move(aim(-150), -10, false);
      await sleep(30);
    }
    return seen;
  };
  if (part('drone')) {
    await open('drone-delivery');
    await mouse(-40, 0);
    await flagRun(); await sleep(400);
    const y0 = (await pos('Drone')).y;
    await mouse(-40, -100); await sleep(300); await mouse(-40, -60); await sleep(400);
    check('drone: does not take off for a small lift of 40', y0 === -140 && (await pos('Drone')).y === -140 && (await num('lowest')) === -100, JSON.stringify(await pos('Drone')));
    await mouse(-40, -20); await sleep(1500);
    check('drone: takes off when lifted 60 from the lowest point', (await pos('Drone')).y > -40, JSON.stringify(await pos('Drone')));
    const seen = await deliver((x, y, d) => mouse(x, y, d), 55000, 'drone-delivery.png');
    await sleep(400);
    const said = await bubbleOf('Tower');
    check('drone: five parcels delivered, and the parcel goes waiting → carried → falling', (await num('delivered')) === 5 && ['waiting', 'carried', 'falling'].every((s) => seen.has(s)), `${[...seen]} broken ${await num('broken')}`);
    check('drone: says the time and the broken parcels', new RegExp(`^5 parcels in \\d+ seconds, ${await num('broken')} broken!$`).test(said), said);
    await stop();
  }
  if (part('dronemiss')) {
    await open('drone-delivery');
    await mouse(-40, -100); await flagRun(); await sleep(400); await mouse(-150, -10); await sleep(1800);
    await js(`Object.values(vm.runtime.getTargetForStage().variables).find(v => v.name === 'wind').value = 0; return true;`);
    await mouse(-150, -10, true); await until('a parcel', `return ${T('Drone')}.getCostumes()[${T('Drone')}.currentCostume].name === 'carrying'`);
    check('drone: the parcel on the shelf is hidden while it is carried', !(await pos('Parcel')).visible);
    await mouse(-60, 20, true); await sleep(1300); await mouse(-60, 20, false);
    await within('drone: a parcel dropped in the field is broken, and a new one waits', 5000, async () => ((await num('broken')) === 1 && (await num('delivered')) === 0 && (await varOf('parcel')) === 'waiting') || [await num('broken'), await varOf('parcel')]);
    await stop();
  }

  const setHand = (h) => js(`window.__hands = ${h ? `[{ points: { wrist: { x: ${h[0]}, y: ${h[1]} } }, gesture: ${JSON.stringify(h[2])}, side: 'right', fingersUp: 5 }]` : '[]'}; return true;`);
  const openHand = async (file) => { await open('drone-delivery', file, 'blockmlHands'); await js(fakeVision); await js(`const m = await import('/extensions/vision-runtime.js'); m.getVision(vm.runtime).setCamera = () => {}; return true;`); await setHand(null); await flagRun(); };
  const takeOff = async () => { await setHand([-40, -100, 'open']); await sleep(400); await setHand([-40, 0, 'open']); await sleep(1500); };
  if (part('droneai')) {
    await openHand('ai.sb3'); await sleep(700);
    check('drone AI: waits on the ground without a hand', (await pos('Drone')).y === -140 && (await varOf('seen')) === 'no');
    await takeOff();
    check('drone AI: lifting the hand takes off', (await pos('Drone')).y > -30, JSON.stringify(await pos('Drone')));
    await deliver((x, y, d) => setHand([Math.round(x), Math.round(y), d ? 'fist' : 'open']), 55000, 'drone-delivery-ai.png');
    check('drone AI: five parcels delivered with fist and open hand', (await num('delivered')) === 5, `broken ${await num('broken')}`);
    await stop();
  }
  if (part('dronesafe')) {
    for (const [file, bug] of [['ai.sb3', false], ['fix-the-bug.sb3', true]]) {
      await openHand(file); await sleep(500); await takeOff();
      await setHand([-150, -10, 'open']); await sleep(1500); await setHand([-150, -10, 'fist']);
      await until('a parcel', `return ${T('Drone')}.getCostumes()[${T('Drone')}.currentCostume].name === 'carrying'`);
      if (!bug) { await setHand([-150, -10, 'pointing']); await sleep(500); check('drone AI: another hand shape does not drop the parcel', (await varOf('parcel')) === 'carried'); }
      await setHand([150, 60, 'fist']); await sleep(1500);
      const a = await pos('Drone'); await setHand(null); await sleep(200); const b = await pos('Drone'); await sleep(1800); const c = await pos('Drone');
      if (bug) check('drone bug: without a hand it races to the middle', Math.abs(c.x) < 25 && Math.abs(c.y) < 10, JSON.stringify([a, c]));
      else {
        check('drone AI: without a hand it hovers where it is and keeps the parcel', b.x === c.x && b.y === c.y && c.x > 120 && c.costume === 'carrying', JSON.stringify([a, b, c]));
        check('drone AI: and it says so', /Hovering/.test(await bubbleOf('Drone'))); await shot('drone-hover.png');
      }
      await stop();
    }
  }
  if (part('pages')) {
    for (const [slug, title] of [['voice-notebook', 'Voice Notebook'], ['drone-delivery', 'Drone Delivery']]) {
      await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/stage-1b/${slug}/` });
      await until(`${slug} page`, `return document.querySelector('h1') && document.querySelector('h1').textContent === ${JSON.stringify(title)}`);
      await until(`${slug} buttons`, `return [...document.querySelectorAll('a[data-project]')].every(a => a.href)`);
      const got = await js(`return { hrefs: [...document.querySelectorAll('a[data-project]')].map(a => a.href), label: document.querySelector('a[data-project]').textContent }`);
      check(`${slug} page: three projects open in the editor`, got.hrefs.length === 3 && /Basic version/.test(got.label) && got.hrefs.every((h) => h.startsWith(`http://localhost:${PORT}/editor?project_url=`) && h.includes(encodeURIComponent(`/stage-1b/${slug}/`))), got.label);
    }
  }
} catch (err) {
  console.log(logs.slice(-15).join('\n'));
  check('test ran to the end', false, err.message);
  await shot('stage1b-ai-failure.png').catch(() => {});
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
