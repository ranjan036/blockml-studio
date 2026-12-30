// Stage 4B in the real editor (headless Chrome) and the real Python Lab: the Room Logger logs
// labelled rows (keys set the label) and opens them in the Lab; the trained rules run on the
// virtual board (green / yellow / red LED); fix-the-bug versions show their bugs; the index
// has 21 lessons in 30 sessions; machine learning lessons run in the Lab with scikit-learn.
// Needs a built editor in gui/build with the extensions and lessons copied in (built with
// STARTER_BASE=http://localhost:8177/extensions/) and a built BlockML in C:/blockml/dist.
// Run: node test/browser/stage4b-e2e.mjs
import http from 'node:http';
import zlib from 'node:zlib';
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
const profile = fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 's3b-e2e-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9341', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1400,900', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', 'about:blank'], { stdio: 'ignore' });
let ws;
for (let i = 0; i < 50 && !ws; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9341/json')).json();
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
  const url = `http://localhost:${PORT}/lessons/stage-4b/${slug}/${file}`;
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

// ---- the Python Lab, from the built BlockML site (C:/blockml/dist), with its safety headers ----
const LAB_ROOT = process.env.LAB_ROOT || 'C:/blockml/dist';
const LAB_PORT = 4189;
const LAB_TYPES = { ...TYPES, '.mjs': 'text/javascript', '.zip': 'application/zip', '.whl': 'application/zip', '.webmanifest': 'application/manifest+json' };
const lab = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(LAB_ROOT, p === '/' ? 'index.html' : p);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  const headers = { 'Content-Type': LAB_TYPES[path.extname(file)] || 'application/octet-stream' };
  if (p === '/python.html' || /^\/assets\/lab\.worker-/.test(p)) Object.assign(headers, { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' });
  res.writeHead(200, headers);
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => lab.listen(LAB_PORT, r));
const decode = (url) => JSON.parse(zlib.inflateRawSync(Buffer.from(url.split('#lab=')[1], 'base64url')).toString());
// Open a Lab link (made for the live site) on the local Lab, run it, answer input() questions.
async function runInLab(url, answers = []) {
  await cdp('Page.navigate', { url: 'about:blank' });
  await sleep(200);
  await cdp('Page.navigate', { url: `http://localhost:${LAB_PORT}/python.html#lab=${url.split('#lab=')[1]}` });
  await until('Python ready', `return document.body.dataset.state === 'ready'`, 300000);
  await js('window.__lab.run(); return true;');
  for (const a of answers) {
    await until('a question', `return !document.getElementById('ask').hidden`, 30000);
    await js(`document.getElementById('answer').value = ${JSON.stringify(a)}; document.getElementById('ask').requestSubmit(); return true;`);
  }
  await until('the program ends', `return document.body.dataset.state === 'ready'`, 300000);
  return js(`return { out: document.getElementById('output').innerText, charts: document.querySelectorAll('#output img').length }`);
}
const logInfo = `const b = document.querySelector('.bml-ard-log'); return b && b.style.display !== 'none' ? b.innerText.replace(/\\s+/g, ' ') : ''`;
const rows = async () => Number(((await js(logInfo)).match(/(\d+) rows?/) || [])[1] || 0);

const openLog = `window.open = (u) => { window.__opened = u; return null; }; [...document.querySelectorAll('.bml-ard-log button')].find(b => b.textContent === 'Open in Python Lab').click(); return true;`;

try {
  await cdp('Runtime.enable');
  await cdp('Page.enable');

  // Room Logger: nothing is logged until a key gives a label; then labelled rows every 0.5 s.
  await open('room-logger');
  await flagRun();
  await sleep(2800);
  check('room logger: no rows before a label key', (await rows()) === 0, await js(logInfo));
  await js(key('1'));
  await sleep(1600);
  await until('light slider', slider('light sensor', 200));
  await js(key('2'));
  await sleep(1600);
  await until('light slider', slider('light sensor', 600));
  await until('thermistor slider', slider('thermistor', 800));
  await js(key('3'));
  await sleep(1600);
  await js(key('0'));
  await sleep(1200);
  const before = await rows();
  await sleep(1200);
  check('room logger: key 0 pauses the log', (await rows()) === before && before >= 6, `${before} rows`);
  await stop();
  await js(openLog);
  const sent = decode(await until('a Python Lab link', 'return window.__opened'));
  const csv = sent.files['sensor-log.csv'].trim().split('\n');
  const labels = csv.slice(1).map((l) => l.split(',').at(-1));
  check('room logger: columns time_s, light, temp, label', csv[0] === 'time_s,light,temp,label', csv[0]);
  check('room logger: all three labels, with the readings that go with them', csv.some((l) => /,600,450,cosy$/.test(l)) && csv.some((l) => /,200,450,too dark$/.test(l)) && csv.some((l) => /,600,800,too hot$/.test(l)) && labels.every((x) => ['cosy', 'too dark', 'too hot'].includes(x)), csv.slice(0, 12).join(' | '));
  const fromStudio = await runInLab(sent && `x#lab=${(await until('link', 'return window.__opened')).split('#lab=')[1]}`);
  check('room logger: the labelled log opens and runs in the Python Lab', /readings over/.test(fromStudio.out) && fromStudio.charts >= 1, fromStudio.out.slice(0, 160));

  await open('room-logger', 'fix-the-bug.sb3');
  await flagRun();
  await sleep(2400);
  await until('thermistor slider', slider('thermistor', 700));
  await js(key('1'));
  await sleep(1800);
  await stop();
  await js(openLog);
  const bugCsv = decode(await until('a Python Lab link', 'return window.__opened')).files['sensor-log.csv'].trim().split('\n').slice(1);
  check('room logger bug: the temp column copies the light column', bugCsv.length >= 2 && bugCsv.every((l) => { const [, a, b] = l.split(','); return a === b; }), bugCsv.slice(0, 3).join(' | '));

  // Model on the Board: temp > 540 → red; light < 380 → yellow; otherwise green.
  await open('model-on-board');
  await flagRun();
  await expectPanel('board model: start values (light 600, temp 450) → cosy, green LED on', /green LED HIGH[\s\S]*yellow LED LOW[\s\S]*red LED LOW/, 4000);
  await until('light slider', slider('light sensor', 200));
  await expectPanel('board model: dark (light 200) → yellow LED on', /green LED LOW[\s\S]*yellow LED HIGH[\s\S]*red LED LOW/, 4000);
  await until('thermistor slider', slider('thermistor', 700));
  await expectPanel('board model: hot (temp 700) → red LED on, even in the dark', /green LED LOW[\s\S]*yellow LED LOW[\s\S]*red LED HIGH/, 4000);
  await stop();
  await open('model-on-board', 'fix-the-bug.sb3');
  await flagRun();
  await until('light slider', slider('light sensor', 200));
  await expectPanel('board model bug: dark (light 200) shows green "cosy"', /green LED HIGH[\s\S]*yellow LED LOW/, 4000);
  await stop();

  // The Stage 4B plan: 21 lessons in 30 sessions, then 6 optional ones; every page opens; Lab links carry the lesson.
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/stage-4b/` });
  await until('index', `return document.querySelectorAll('main section h2 a').length`);
  const links = await js(`return [...document.querySelectorAll('main section h2 a')].map(a => a.getAttribute('href'))`);
  const kickers = await js(`return [...document.querySelectorAll('main section .kicker')].map(k => k.textContent)`);
  check('index: 21 lessons in 30 sessions, then 6 optional "Go deeper" lessons', links.length === 27 && /Sessions 27–30 /.test(kickers.at(-7)) && kickers.slice(-6).every((k) => /Go deeper \(optional\)/.test(k)), `${links.length}: ${kickers.at(-7)} | ${kickers.at(-1)}`);
  const bad = [];
  const labs = {};
  for (const h of links) {
    const page = await js(`return fetch(new URL(${JSON.stringify(h)}, location.href)).then(r => r.ok ? r.text() : '')`);
    if (!page) { bad.push(h); continue; }
    const m = page.match(/href="(https:\/\/blockml\.codeai\.ltd\/python\.html#lab=[^"]+)"/g);
    if (m) labs[h] = m.map((x) => x.slice(6, -1));
  }
  check('index: every lesson page opens', !bad.length, bad.join(' '));
  check('25 lessons open the Python Lab (24 with a fix-the-bug link too)', Object.keys(labs).length === 25 && Object.values(labs).filter((l) => l.length === 2).length === 24, Object.keys(labs).length);

  const fruit = await runInLab(labs['first-classifier/'][0]);
  check('scikit-learn runs in the Lab: first classifier 80 %, a chart, "orange"', /Accuracy on the test fruit: 80 %/.test(fruit.out) && /probably an orange/.test(fruit.out) && fruit.charts === 1, fruit.out.slice(0, 200));
  const room = await runInLab(labs['train-room-model/'][0]);
  check('train the room model: 89 %, rules temp <= 540.50 and light <= 379.00', /Test accuracy: 89 %/.test(room.out) && /temp <= 540\.50/.test(room.out) && /light <= 379\.00/.test(room.out), room.out.slice(0, 300));
  const leak = await runInLab(labs['train-room-model/'][1]);
  check('its fix-the-bug link shows the leak: 96 % with a time_s rule', /Test accuracy: 96 %/.test(leak.out) && /time_s <= 14\.50/.test(leak.out), leak.out.slice(0, 300));
  const forest = await runInLab(labs['forest-vote/'][0]);
  check('go deeper: the forest (88 %) beats one tree (81.5 %)', /one tree -> 81\.5 %\s+forest -> 88\.0 %/.test(forest.out) && forest.charts === 1, forest.out);
  const reader = await runInLab(labs['digit-reader/'][0]);
  check('go deeper: the network reads real digits', /never saw: 9\d %/.test(reader.out) && reader.charts === 1, reader.out);
  const spam = await runInLab(labs['spam-filter/'][0]);
  check('spam filter runs: the "win a free phone" message is SPAM', /SPAM  Click now to win a free phone/.test(spam.out), spam.out);

  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/` });
  await until('lessons index', `return document.body.innerText.includes('Stage 4B: machine learning, honestly')`);
  check('the lessons page links to Stage 4B', true);
} catch (err) {
  check('test ran to the end', false, err.message);
  await shot('stage3b-failure.png').catch(() => {});
} finally {
  lab.close();
  const errors = logs.filter((l) => /exception|error/i.test(l) && !/favicon|DevTools|sw\.js|serviceWorker|getUserMedia|weather|NotAllowed|NotFound/i.test(l));
  if (errors.length) console.log('browser errors:\n  ' + errors.slice(0, 15).join('\n  '));
  ws.close();
  chrome.kill();
  server.close();
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
}
