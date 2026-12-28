// The Stage 1A AI projects (AI Shop, Ticket Gate, Match Day Planner) in the real editor (headless
// Chrome): what the camera sees and the forecast are scripted, so the test checks our blocks; the
// fix-the-bug versions show their bug. Needs gui/build with the lessons built with
// STARTER_BASE=http://localhost:8177/extensions/. Run from extensions/: node test/browser/stage1a-ai-e2e.mjs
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
// ONLY=shop, gate or planner, each with its own DEBUG_PORT, use the site that is already there.
await new Promise((ok, no) => { server.once('error', (e) => (e.code === 'EADDRINUSE' ? ok() : no(e))); server.listen(PORT, ok); });
if (process.env.ONLY === 'serve') await new Promise(() => {});
const ONLY = process.env.ONLY;
const part = (name) => !ONLY || ONLY === name;
const DEBUG_PORT = Number(process.env.DEBUG_PORT || 9336);


// ---- Chrome over the DevTools protocol -----------------------------------------------
const profile = fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 's1ai-e2e-'));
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

async function open(slug, file = 'project.sb3', ext = null) {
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

  const listOf = (name) => js(`const l = Object.values(vm.runtime.getTargetForStage().variables).find(v => v.type === 'list' && v.name === ${JSON.stringify(name)}); return l ? l.value : null`);
  const runtime = (extra) => js(`const m = await import('/extensions/vision-runtime.js'); const v = m.getVision(vm.runtime); v.want = () => {}; v.setCamera = () => {}; ${extra} return true;`);
  const typeAnswer = async (t) => { await js(`vm.runtime.emit('ANSWER', ${JSON.stringify(String(t))}); return true;`); await sleep(500); };
  const pageOK = async (slug, title) => {
    await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/stage-1a/${slug}/` });
    await until(`${slug} page`, `return document.querySelector('h1') && document.querySelector('h1').textContent === ${JSON.stringify(title)}`);
    const r = await js(`return { hrefs: [...document.querySelectorAll('a[data-project]')].map(a => a.href), bug: /Fix the bug/.test(document.querySelector('main').innerText) }`);
    check(`${slug} page: both projects open in the editor`, r.bug && r.hrefs.length === 2 && r.hrefs.every((h) => h.startsWith(`http://localhost:${PORT}/editor?project_url=`) && h.includes(encodeURIComponent(`/stage-1a/${slug}/`))), JSON.stringify(r));
  };

  if (part('shop')) {
    for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
      await open('ai-shop', file, 'blockmlObjects');
      await runtime(`v.runNow = async () => {}; v.objects = () => window.__objects || [];`);
      const see = (...names) => js(`window.__objects = ${JSON.stringify(names.map((name) => ({ name, confidence: 90, x: 0, y: 0, width: 50, height: 50 })))}; return true;`);
      const buy = async (...names) => { await see(...names); await js(key(' ')); await sleep(900); return Number(await varOf('total')); };
      await flagRun(); await sleep(600);
      const first = await buy('cup', 'person', 'banana', 'banana');
      const bill = await listOf('bill');
      check(`shop${bug ? ' bug' : ''}: cup + 2 bananas = 80, the person is not for sale`, first === 80 && bill.join('|') === 'cup ₹60|banana ₹10|banana ₹10' && (await bubble('Shopkeeper')) === 'That is ₹80', JSON.stringify({ first, bill }));
      if (!bug) await shot('ai-shop.png');
      const second = await buy('book');
      check(bug ? 'shop bug: the next customer pays for both (200)' : 'shop: the next bill starts again (120)', second === (bug ? 200 : 120), String(second));
      if (!bug) check('shop: nothing on the counter costs nothing', (await buy()) === 0);
      await stop();
    }
    await pageOK('ai-shop', 'What is AI? AI Shop');
  }

  if (part('gate')) {
    for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
      await open('ticket-gate', file, 'blockmlScan');
      await runtime(`v.codes = () => window.__codes || [];`);
      const showTicket = async (text) => {
        await js(`window.__codes = [{ kind: 'qr', text: ${JSON.stringify(text)}, x: 0, y: 0, width: 100, height: 100, size: 100 }]; return true;`);
        await sleep(500); const said = await bubble('Guard'); await sleep(200); const y = (await pos('Gate')).y; const people = Number(await varOf('people'));
        await js('window.__codes = []; return true;');
        await until('ready for the next ticket', `const t = ${T('Guard')}; const b = t.getCustomState('Scratch.looks'); return b && /Show your ticket|hall is full/.test(b.text)`, 6000);
        return { said, opened: y > 0, people };
      };
      await flagRun();
      const a = await showTicket('SHOW-MANGO-71');
      check(`gate${bug ? ' bug' : ''}: a real ticket opens the gate`, a.opened && a.said === 'Welcome!' && a.people === 1, JSON.stringify(a));
      if (!bug) await shot('ticket-gate.png');
      const b = await showTicket('SHOW-MANGO-71');
      check(bug ? 'gate bug: the same ticket works again' : 'gate: the same ticket is stopped', bug ? b.people === 2 : (/used already/.test(b.said) && !b.opened && b.people === 1), JSON.stringify(b));
      if (!bug) {
        const f = await showTicket('SHOW-MANGO-72');
        check('gate: the fake is stopped', /not a real/.test(f.said) && !f.opened && f.people === 1, JSON.stringify(f));
        for (const t of ['SHOW-TIGER-28', 'SHOW-RIVER-93', 'SHOW-KITE-46', 'SHOW-LOTUS-15']) await showTicket(t);
        check('gate: five people fill the hall', /hall is full/.test(await bubble('Guard')) && (await listOf('used')).length === 5, await bubble('Guard'));
      }
      await stop();
    }
    await pageOK('ticket-gate', 'Ticket Gate');
    await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/stage-1a/ticket-gate/tickets.html` });
    await until('tickets', `return document.querySelectorAll('svg').length === 6`);
    check('gate: the tickets page prints six codes', true);
    await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/stage-1a/` });
    await until('index', `return document.querySelectorAll('main section').length > 5`);
    check('stage 1A index links the three AI projects', await js(`return ['ai-shop/', 'ticket-gate/', 'match-day-planner/'].every(h => document.querySelector('a[href="' + h + '"]'))`));
  }

  if (part('planner')) {
    // Tomorrow's weather, scripted: hour n from now has HOURS[n].
    const forecast = (temps, rains) => js(`const f = window.__realFetch ||= window.fetch; window.fetch = (u, o) => /weather\\?|\\/api\\/weather/.test(String(u && u.url || u))
      ? Promise.resolve(new Response(JSON.stringify({ hours: ${JSON.stringify(temps)}.map((t, i) => ({ time: new Date(Date.now() + i * 3600000).toISOString(), temperature: t, humidity: 50, wind: 2, clouds: 10, rain: ${JSON.stringify(rains)}[i], symbol: 'fair_day' })) }), { headers: { 'Content-Type': 'application/json' } }))
      : f(u, o); return true;`);
    for (const [file, bug] of [['project.sb3', false], ['fix-the-bug.sb3', true]]) {
      await open('match-day-planner', file, 'blockmlWeather');
      await forecast([34, 33, 29, 24, 27, 30], [0, 0, 0, 2, 0, 0]);
      const plan = async (city, n) => { await flagRun(); await typeAnswer(city); await sleep(1200); if (n) { await typeAnswer(n); await sleep(500); } return bubble('Coach'); };
      const said = await plan('Delhi', 5);
      check(bug ? 'planner bug: “No dry hour” on a dry day' : 'planner: the coolest DRY hour wins (4 h, not the wet 3 h)', said === (bug ? 'No dry hour. Play indoors!' : 'Play in 4 hours! It will be 27°C and dry.'), said);
      if (!bug) {
        await shot('match-day-planner.png');
        const l = await listOf('forecast'); check('planner: five hours in the list', l.length === 5 && l[2] === 'in 3 h: 24°C, rain 2', JSON.stringify(l));
        check('planner: fewer hours, another best', (await plan('Delhi', 2)) === 'Play in 2 hours! It will be 29°C and dry.', await bubble('Coach'));
        const p = await plan('Xyzzyqq'); check('planner: an unknown place says so', /don't know a place/.test(p), p);
      }
      await stop();
    }
    await pageOK('match-day-planner', 'Match Day Planner');
  }
} catch (err) {
  check('test ran to the end', false, err.message);
  await shot('stage1a-ai-failure.png').catch(() => {});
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
