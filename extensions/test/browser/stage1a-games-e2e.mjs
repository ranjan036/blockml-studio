// The Stage 1A games (Robot Waiter, Ocean Clean-Up) in the real editor (headless Chrome): played
// with keys, clicks, a scripted voice and a scripted face; the fix-the-bug versions show their
// bug. Needs gui/build with the lessons built with STARTER_BASE=http://localhost:8177/extensions/.
// Run from extensions/: node test/browser/stage1a-games-e2e.mjs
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
// Several runs can go side by side (ONLY=waiter, ocean or pages): each serves the site on its own port,
// and the projects load the extensions from 8177, so one of them (waiter) must use the usual port.
await new Promise((r) => server.listen(PORT, r));
const ONLY = process.env.ONLY;
const part = (name) => !ONLY || ONLY === name;
const DEBUG_PORT = Number(process.env.DEBUG_PORT || 9336);


// ---- Chrome over the DevTools protocol -----------------------------------------------
const profile = fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 's1g-e2e-'));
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

const hold = (k, down) => js(`vm.postIOData('keyboard', { key: ${JSON.stringify(k)}, isDown: ${down} }); return true;`);
// The face / hand AI, scripted: the extension's own vision runtime reports what we set.
const fakeVision = `const m = await import('/extensions/vision-runtime.js'); const v = m.getVision(vm.runtime);
  v.want = () => {}; v.faces = () => window.__faces || []; v.hands = () => window.__hands || []; return true;`;
const T = (name) => `vm.runtime.targets.find(t => t.isOriginal && t.sprite.name === ${JSON.stringify(name)})`;
const pos = (name) => js(`const t = ${T(name)}; return { x: Math.round(t.x), y: Math.round(t.y), costume: t.getCostumes()[t.currentCostume].name, visible: t.visible, size: Math.round(t.size) }`);
const bubble = (name) => js(`const t = ${T(name)}; const b = t.getCustomState('Scratch.looks'); return b && b.text || ''`);
const varOf = (name) => js(`const s = vm.runtime.getTargetForStage(); const v = Object.values(s.variables).find(v => v.name === ${JSON.stringify(name)}); return v ? v.value : null`);

async function open(slug, file = 'basic.sb3', ext = null) {
  const url = `http://localhost:${PORT}/lessons/stage-1a/${slug}/${file}`;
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
  const put = (name, x, y) => js(`${T(name)}.setXY(${x}, ${y}); return true;`);

  if (part('waiter')) {
  // ---- Robot Waiter: the state (carrying) and the walls ----
  await open('robot-waiter');
  await flagRun();
  { const c = await pos('Customer'); const t = Number(await varOf('table')); check('waiter: the customer sits at the table that ordered', [1, 2, 3].includes(t) && c.x === t * 125 - 195 && (await bubble('Customer')) === `Table ${t}`, JSON.stringify({ c, t })); }
  await shot('robot-waiter.png');
  await hold('ArrowUp', true); await sleep(1500); await hold('ArrowUp', false);
  { const p = await pos('Robot'); check('waiter: the wooden wall stops the robot', p.y > -60 && p.y < -15, JSON.stringify(p)); }
  { const c = await pos('Customer'); await put('Robot', c.x, 25); await sleep(500); check('waiter: no plate, no point', Number(await varOf('served')) === 0, String(await varOf('served'))); }
  // Really drive: along the aisle to the kitchen, up, and back to the customer.
  const drive = async (axis, to) => {
    for (let i = 0; i < 200; i++) {
      const p = await pos('Robot'); const d = to - p[axis];
      if (Math.abs(d) <= 8) break;
      const k = axis === 'x' ? (d > 0 ? 'ArrowRight' : 'ArrowLeft') : (d > 0 ? 'ArrowUp' : 'ArrowDown');
      await hold(k, true); await sleep(40); await hold(k, false); await sleep(20);
    }
  };
  await put('Robot', -8, -60);
  await drive('x', -190); await drive('y', 25);
  { const p = await pos('Robot'); check('waiter: at the kitchen it takes a plate', Number(await varOf('carrying')) === 1 && p.costume === 'with plate', JSON.stringify(p)); }
  { const c = await pos('Customer'); await drive('y', -60); await drive('x', c.x); await drive('y', 25); await sleep(300); check('waiter: with a plate the meal is served', Number(await varOf('served')) === 1 && Number(await varOf('carrying')) === 0, JSON.stringify({ c, r: await pos('Robot') })); }
  for (let i = 0; i < 4; i++) { await put('Robot', -190, 25); await sleep(350); const c = await pos('Customer'); await put('Robot', c.x, 25); await sleep(350); }
  check('waiter: five meals end the game with the time', /^5 meals in \d+ seconds!$/.test(await bubble('Robot')), await bubble('Robot'));
  await stop();

  await open('robot-waiter', 'fix-the-bug.sb3');
  await flagRun();
  { const c = await pos('Customer'); await put('Robot', c.x, 25); await sleep(300); check('waiter bug: a point without a plate', Number(await varOf('served')) >= 1, String(await varOf('served'))); }
  await stop();

  // The voice AI, scripted: words arrive the way the recogniser would send them.
  await open('robot-waiter', 'ai.sb3', 'blockmlVoice');
  await flagRun();
  await js(`window.__blockmlVoice.status = 'ready'; return true;`);
  const hear = (w) => js(`window.__blockmlVoice.heard = ${JSON.stringify(w)}; window.__blockmlVoice.heardAt = performance.now(); return true;`);
  await sleep(3000);
  for (const [w, x] of [['kitchen', -190], ['two', 55], ['one', -70], ['three', 180]]) {
    await hear(w);
    await within(`waiter AI: "${w}" drives to x ${x}`, 6000, async () => { const p = await pos('Robot'); return (p.x === x && p.y === 25) || p; });
    if (w === 'kitchen') check('waiter AI: and takes a plate there', (await pos('Robot')).costume === 'with plate');
  }
  await stop();

  }

  if (part('ocean')) {
  // ---- Ocean Clean-Up: each clone keeps its own kind ----
  const CLONES = `const cs = vm.runtime.targets.filter(t => !t.isOriginal && t.sprite.name === 'Thing');`;
  const click = (rubbish) => js(`${CLONES} const c = cs.find(t => t.effects.ghost === 0 && t.x > -150 && (t.currentCostume < 3) === ${rubbish}); if (!c) return null;
    const before = Object.values(vm.runtime.getTargetForStage().variables).find(v => v.name === 'score').value; vm.runtime.startHats('event_whenthisspriteclicked', null, c); await new Promise(r => setTimeout(r, 500));
    return Object.values(vm.runtime.getTargetForStage().variables).find(v => v.name === 'score').value - before;`);
  await open('ocean-clean-up');
  await flagRun();
  await until('some rubbish and some animals', `${CLONES} return cs.some(t => t.currentCostume < 3 && t.x > 0) && cs.some(t => t.currentCostume > 2 && t.x > 0)`, 20000);
  await shot('ocean-clean-up.png');
  const seen = [await click(true), await click(false)];
  check('ocean: rubbish +1, sea animal −3', seen[0] === 1 && seen[1] === -3, JSON.stringify(seen));
  await within('ocean: rubbish that drifts away is counted as missed', 15000, async () => { const m = Number(await varOf('missed')); return m > 0 || m; });
  await js(`Object.values(vm.runtime.getTargetForStage().variables).find(v => v.name === 'score').value = 20; return true;`);
  await within('ocean: at 40 s the board shows and the sea is clear', 40000, async () => { const b = await bubble('Board'); const n = await js(`${CLONES} return cs.length`); return (/turtles say thank you! Score: \d+/.test(b) && n === 0) || { b, n }; });
  await stop();

  // The bug: one shared kind, so the picture and the points disagree sooner or later.
  await open('ocean-clean-up', 'fix-the-bug.sb3');
  await flagRun();
  { let wrong = 0, n = 0; const end = Date.now() + 25000;
    while (Date.now() < end && !wrong) { const r = n % 2 ? await click(false) : await click(true); if (r !== null && r !== (n % 2 ? -3 : 1)) wrong++; n++; await sleep(200); }
    check('ocean bug: points do not match the picture', wrong > 0, `${n} clicks`); }
  await stop();

  await open('ocean-clean-up', 'ai.sb3', 'blockmlFace');
  await js(fakeVision);
  await flagRun();
  const aim = (smile) => js(`${CLONES} const c = cs.find(t => t.effects.ghost === 0 && t.currentCostume < 3 && t.x > -100 && t.x < 180); if (!c) return null; window.__faces = [{ features: { smile: ${smile} }, points: { 'nose tip': { x: c.x - 15, y: c.y } } }]; return c.id;`);
  const alive = (cid) => js(`return vm.runtime.targets.some(t => t.id === ${JSON.stringify(cid)})`);
  let cid = null;
  for (let i = 0; i < 80 && !cid; i++) { cid = await aim(10); await sleep(150); }
  await sleep(200);
  check('ocean AI: the net follows the nose; no smile, no scoop', !!cid && (await alive(cid)) && (await pos('Net')).visible, JSON.stringify(await pos('Net')));
  await shot('ocean-clean-up-ai.png');
  const s0 = Number(await varOf('score'));
  cid = null; for (let i = 0; i < 80 && !cid; i++) { cid = await aim(90); await sleep(150); }
  await within('ocean AI: a smile scoops', 4000, async () => !(await alive(cid)));
  check('ocean AI: the score changed', Number(await varOf('score')) !== s0, `${s0} → ${await varOf('score')}`);
  await stop();

  }

  if (part('pages')) {
  // The lesson pages open their projects in the editor.
  for (const slug of ['robot-waiter', 'ocean-clean-up']) {
    await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/stage-1a/${slug}/` });
    await until(`${slug} page`, `return document.querySelector('a[data-project="basic.sb3"]')`);
    const href = await js(`return document.querySelector('a[data-project="basic.sb3"]').href`);
    check(`${slug} page: opens in the editor`, href.startsWith(`http://localhost:${PORT}/editor?project_url=`) && href.endsWith(encodeURIComponent(`/lessons/stage-1a/${slug}/basic.sb3`)), href);
  }
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/stage-1a/` });
  await until('index', `return document.querySelectorAll('main section').length > 5`);
  check('stage 1A index links both games', await js(`return ['robot-waiter/', 'ocean-clean-up/'].every(h => document.querySelector('a[href="' + h + '"]'))`));
  }
} catch (err) {
  check('test ran to the end', false, err.message);
  await shot('stage1a-games-failure.png').catch(() => {});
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
