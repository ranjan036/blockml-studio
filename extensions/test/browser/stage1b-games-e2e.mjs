// The Stage 1B games (Apple Factory, Ski Slalom) in the real editor (headless Chrome). A scripted
// player plays them; the trained AI and the body points are scripted, so the test checks our blocks.
// Needs gui/build with the lessons built with STARTER_BASE=http://localhost:8177/extensions/.
// Run from extensions/: node test/browser/stage1b-games-e2e.mjs (parts: factory, factoryai, slalom, slide, lean, pages)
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
const profile = fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 's1bg-e2e-'));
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
  const CL = (n) => `const cs = vm.runtime.targets.filter(t => !t.isOriginal && t.sprite.name === ${JSON.stringify(n)}); const own = (t, n) => { const x = Object.values(t.variables).find(v => v.name === n); return x && Number(x.value); };`;
  const setVar = (name, value) => js(`Object.values(vm.runtime.getTargetForStage().variables).find(v => v.name === ${JSON.stringify(name)}).value = ${JSON.stringify(value)}; return true;`);
  const num = async (name) => Number(await varOf(name));

  if (part('factory')) {
    await open('apple-factory');
    await flagRun();
    // Play it perfectly: push only when a bad apple is over the plate.
    let shotDone = false;
    const end = Date.now() + 70000;
    while (Date.now() < end && (await num('checked')) < 20) {
      const bad = await js(`${CL('Apple')} return cs.some(t => own(t, 'kind') === 3 && own(t, 'pushed') === 0 && t.x > 40 && t.x < 72)`);
      if (bad) { await js(key(' ')); if (!shotDone) { await shot('apple-factory.png'); shotDone = true; } }
      await sleep(40);
    }
    await sleep(500);
    const [checked, missed, wasted, acc] = [await num('checked'), await num('missed'), await num('wasted'), await num('accuracy')];
    check('factory: 20 apples pass and a careful player is at least 85% right', checked === 20 && missed + wasted <= 3, JSON.stringify({ checked, missed, wasted, acc }));
    check('factory: accuracy = right out of 20', acc === (20 - missed - wasted) * 5 && (await bubble('Inspector')) === `You were right ${acc}% of the time!`, `${acc} / ${await bubble('Inspector')}`);
    await stop();
    for (const [file, bug] of [['basic.sb3', false], ['fix-the-bug.sb3', true]]) {
      await open('apple-factory', file);
      await flagRun();
      await until('two apples away from the plate', `${CL('Apple')} return cs.length >= 2 && cs.every(t => t.x < 10)`, 20000);
      const before = await js(`${CL('Apple')} return cs.length`);
      await js(key(' '));
      const pushed = await js(`${CL('Apple')} return cs.filter(t => own(t, 'pushed') === 1).length`);
      check(bug ? 'factory bug: one push takes every apple on the belt' : 'factory: a push misses apples that are not over the plate', bug ? pushed >= before : pushed === 0, `${pushed} of ${before}`);
      await stop();
    }
  }

  if (part('factoryai')) {
    await open('apple-factory', 'ai.sb3', 'blockmlImage');
    // The trained classifier, scripted: the test sets what it is sure of.
    await js(`const p = vm.runtime._primitives; window.__conf = {}; window.__opened = 0; window.__trained = false;
      p.blockmlImage_isTrained = () => window.__trained; p.blockmlImage_openTrainer = () => { window.__opened++; }; p.blockmlImage_setCamera = () => {}; p.blockmlImage_classify = () => {};
      p.blockmlImage_confidenceOf = ({ CLASS }) => window.__conf[CLASS] || 0; return true;`);
    await flagRun(); await sleep(500);
    check('factory AI: asks to be trained first', (await js('return window.__opened')) === 1 && /Train me first/.test(await bubble('Inspector')), await bubble('Inspector'));
    await js('window.__trained = true; return true;');
    // [good %, bad %, really], and what should be counted
    const rounds = [[92, 5, 'g', 'right'], [3, 95, 'b', 'right'], [88, 10, 'b', 'missed'], [20, 75, 'g', 'wasted'], [50, 45, 'g', 'asked'], [0, 4, 'b', 'asked'], [99, 0, 'g', 'right'], [0, 99, 'b', 'right'], [71, 20, 'g', 'right'], [70, 30, 'g', 'asked']];
    const want = { right: 0, missed: 0, wasted: 0, asked: 0 };
    let ok = true; const seen = [];
    for (const [i, [g, b, k, what]] of rounds.entries()) {
      await until(`round ${i + 1}`, `const t = ${T('Inspector')}; const s = t.getCustomState('Scratch.looks'); return s && /Show me a card/.test(s.text)`, 8000);
      await js(`window.__conf = { 'Good apple': ${g}, 'Bad apple': ${b} }; return true;`);
      if (i % 2) await js(key(k)); else await js(`vm.runtime.startHats('event_whenthisspriteclicked', null, ${T(k === 'g' ? 'Good button' : 'Bad button')}); return true;`);
      want[what]++;
      await sleep(600);
      const got = Object.fromEntries(await Promise.all(Object.keys(want).map(async (n) => [n, await num(n)])));
      if (JSON.stringify(got) !== JSON.stringify(want)) { ok = false; seen.push({ i, got, want: { ...want } }); }
      if (i === 1) await shot('apple-factory-ai.png');
    }
    check('factory AI: right, missed, wasted and asked are counted correctly for ten cards', ok, JSON.stringify(seen));
    await within('factory AI: reports right out of ten', 5000, async () => { const b = await bubble('Inspector'); return b === 'I was right 5 times out of 10' || b; });
    await stop();
    await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/stage-1b/apple-factory/cards.html` });
    await until('cards', `return document.querySelectorAll('svg').length === 16`);
    check('factory: 6 training cards and 10 test cards to print', true);
    await shot('apple-cards.png');
  }

  // Steer towards the next gate, the way a player would.
  const ski = async (steer, ms) => {
    const end = Date.now() + ms;
    while (Date.now() < end && (await num('gates')) + (await num('missed')) < 15) {
      const d = await js(`${CL('Gate')} const s = ${T('Skier')}; const g = cs.sort((a, b) => b.y - a.y)[0]; const slide = Number(Object.values(vm.runtime.getTargetForStage().variables).find(v => v.name === 'slide').value); return g ? g.x - (s.x + slide * 8) : 0`);
      await steer(d);
      await sleep(30);
    }
  };
  if (part('slalom')) {
    await open('ski-slalom');
    await flagRun(); await sleep(1200);
    let shotDone = false; const ys = new Set();
    await ski(async (d) => {
      await hold('ArrowRight', d > 12); await hold('ArrowLeft', d < -12); await hold('ArrowUp', Math.abs(d) > 90);
      ys.add((await pos('Skier')).y);
      if (!shotDone && (await num('gates')) >= 2) { await shot('ski-slalom.png'); shotDone = true; }
    }, 60000);
    const [g, m] = [await num('gates'), await num('missed')];
    check('slalom: all 15 gates counted, most of them passed', g + m === 15 && g >= 10, JSON.stringify({ g, m }));
    check('slalom: the skier stays at y = 100; the world moves', ys.size === 1 && ys.has(100) && (await num('distance')) > 4000, `${[...ys]} / ${await num('distance')}`);
    await sleep(300);
    check('slalom: the time is said, with 3 s for each miss', /^\d+ seconds!$/.test(await bubble('Skier')) && (await num('time')) > 15 + 3 * m, await bubble('Skier'));
    await stop(); for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowUp']) await hold(k, false);
  }
  if (part('slide')) {
    for (const [file, bug] of [['basic.sb3', false], ['fix-the-bug.sb3', true]]) {
      await open('ski-slalom', file);
      await flagRun(); await sleep(1300);
      await hold('ArrowRight', true); await sleep(200); await hold('ArrowRight', false); await sleep(100);
      const a = await num('slide'); await sleep(2500); const b = await num('slide');
      check(bug ? 'slalom bug: the slide never fades' : 'slalom: the slide fades after you let go', a > 0.5 && (bug ? Math.abs(b) > 0.4 : Math.abs(b) < 0.1), `${a} → ${b}`);
      if (!bug) {
        const t = await js(`const cs = vm.runtime.targets.filter(t => !t.isOriginal && t.sprite.name === 'Tree' && t.x < 0); const d = Number(Object.values(vm.runtime.getTargetForStage().variables).find(v => v.name === 'distance').value); return { n: cs.length, places: new Set(cs.map(c => Math.round(((Number(Object.values(c.variables)[0].value) + d) % 432) / 72 * 100) % 100)).size, bottom: Math.min(...cs.map(c => c.y)), top: Math.max(...cs.map(c => c.y)) }`);
        check('slalom: 6 trees on each side, always evenly spaced', t.n === 6 && t.places === 1 && t.top - t.bottom > 300, JSON.stringify(t));
        await setVar('speed', 8);
        await until('a rock', `${CL('Rock')} return cs.length > 0`, 15000);
        await js(`${CL('Rock')} ${T('Skier')}.setXY(cs[0].x, 100); return true;`);
        let hit = false; for (let i = 0; i < 60 && !hit; i++) { await js(`${CL('Rock')} if (cs[0]) ${T('Skier')}.setXY(cs[0].x, 100); return true;`); hit = (await bubble('Skier')) === 'Ouch!'; await sleep(50); }
        check('slalom: a rock makes you tumble and slows you down', hit && (await num('speed')) < 4, String(await num('speed')));
      }
      await stop();
    }
  }
  if (part('lean')) {
    await open('ski-slalom', 'ai.sb3', 'blockmlHands');
    await js(`const m = await import('/extensions/vision-runtime.js'); const v = m.getVision(vm.runtime); v.want = () => {}; v.setCamera = () => {}; window.__pose = null; v.pose = () => window.__pose; return true;`);
    const lean = (n) => js(`window.__pose = { visible: true, points: { 'left shoulder': { x: 60, y: ${n / 2} }, 'right shoulder': { x: -60, y: ${-n / 2} } } }; return true;`);
    await flagRun(); await sleep(800);
    check('slalom AI: waits until it sees a body', /both shoulders/.test(await bubble('Skier')) && (await num('distance')) === 0, await bubble('Skier'));
    await lean(6); await sleep(2500);
    check('slalom AI: a lean of 6 is inside the dead zone', (await pos('Skier')).x === 0 && (await num('lean')) === 6, JSON.stringify(await pos('Skier')));
    await lean(-20); await sleep(700);
    { const q = await pos('Skier'); check('slalom AI: leaning left (left shoulder lower) skis left', q.x < -15 && q.costume === 'left', JSON.stringify(q)); }
    let shotDone = false;
    await ski(async (d) => { await lean(Math.max(-30, Math.min(30, Math.round(d / 3)))); if (!shotDone && (await num('gates')) >= 2) { await shot('ski-slalom-ai.png'); shotDone = true; } }, 60000);
    check('slalom AI: a leaning player finishes and passes most gates', (await num('gates')) >= 9 && (await num('gates')) + (await num('missed')) === 15, `${await num('gates')} gates`);
    await stop();
  }
  if (part('pages')) {
    for (const [slug, title] of [['apple-factory', 'Apple Factory'], ['ski-slalom', 'Ski Slalom']]) {
      await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/stage-1b/${slug}/` });
      await until(`${slug} page`, `return document.querySelector('h1') && document.querySelector('h1').textContent === ${JSON.stringify(title)}`);
      await until(`${slug} buttons`, `return [...document.querySelectorAll('a[data-project]')].every(a => a.href)`);
      const hrefs = await js(`return [...document.querySelectorAll('a[data-project]')].map(a => a.href)`);
      check(`${slug} page: three projects open in the editor`, hrefs.length === 3 && hrefs.every((h) => h.startsWith(`http://localhost:${PORT}/editor?project_url=`) && h.includes(encodeURIComponent(`/stage-1b/${slug}/`))), hrefs.join(' '));
    }
  }
} catch (err) {
  console.log(logs.slice(-15).join('\n'));
  check('test ran to the end', false, err.message);
  await shot('stage1b-games-failure.png').catch(() => {});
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
