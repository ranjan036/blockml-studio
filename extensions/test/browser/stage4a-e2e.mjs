// Stage 4A robotics lessons in the real editor (headless Chrome), on the virtual board:
// each project loads, the green flag runs, and the panel shows what the lesson promises
// (button → LED, colours, notes, knob → brightness, servos, crossing order, weather dial
// keys). The AI + robot lessons run with the face and hand AI scripted (a fake smile, a
// fake raised hand), so the test checks our blocks, not the camera. Fix-the-bug versions
// that show their bug on the panel are checked too.
// Needs a built editor in gui/build with the extensions and lessons copied in, built with
// STARTER_BASE=http://localhost:8177/extensions/. Run: node test/browser/stage1a-e2e.mjs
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
const profile = fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 's3a-e2e-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9339', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1400,900', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', 'about:blank'], { stdio: 'ignore' });
let ws;
for (let i = 0; i < 50 && !ws; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9339/json')).json();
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
  const url = `http://localhost:${PORT}/lessons/stage-4a/${slug}/${file}`;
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
  await until('Python ready', `return document.body.dataset.state === 'ready'`, 120000);
  await js('window.__lab.run(); return true;');
  for (const a of answers) {
    await until('a question', `return !document.getElementById('ask').hidden`, 30000);
    await js(`document.getElementById('answer').value = ${JSON.stringify(a)}; document.getElementById('ask').requestSubmit(); return true;`);
  }
  await until('the program ends', `return document.body.dataset.state === 'ready'`, 120000);
  return js(`return { out: document.getElementById('output').innerText, charts: document.querySelectorAll('#output img').length }`);
}
const logInfo = `const b = document.querySelector('.bml-ard-log'); return b && b.style.display !== 'none' ? b.innerText.replace(/\\s+/g, ' ') : ''`;
const rows = async () => Number(((await js(logInfo)).match(/(\d+) rows?/) || [])[1] || 0);

try {
  await cdp('Runtime.enable');
  await cdp('Page.enable');

  // Sensor Data Logger: one row a second (light + lamp), dusk on the slider, then into Python.
  await open('data-logger');
  await flagRun();
  await until('the log appears', logInfo);
  await sleep(2500);
  await until('light slider', slider('light sensor', 200));
  await sleep(2600);
  await stop();
  const n = await rows();
  check('data logger: about one row a second, with time_s, light and lamp columns', n >= 4 && n <= 7 && /time_s, light, lamp/.test(await js(logInfo)), await js(logInfo));
  await js(`window.open = (u) => { window.__opened = u; return null; }; [...document.querySelectorAll('.bml-ard-log button')].find(b => b.textContent === 'Open in Python Lab').click(); return true;`);
  const link = await until('a Python Lab link', 'return window.__opened');
  const sent = decode(link);
  const csv = sent.files['sensor-log.csv'].trim().split('\n');
  const times = csv.slice(1).map((l) => Number(l.split(',')[0]));
  check('the link carries the log: rows a second apart; dark rows have the lamp on', csv[0] === 'time_s,light,lamp' && csv.length - 1 === n && times.every((t, i) => i === 0 || Math.abs(t - times[i - 1] - 1) < 0.3) && csv.some((l) => /,200,1$/.test(l)) && csv.some((l) => /,600,0$/.test(l)), csv.join(' | '));
  const fromStudio = await runInLab(link);
  check('the log opens in the Python Lab and its program draws it', new RegExp(`${n} readings over`).test(fromStudio.out) && fromStudio.charts === 1, fromStudio.out.slice(0, 160));

  await open('data-logger', 'fix-the-bug.sb3');
  await flagRun();
  await until('the log fills', `${logInfo.replace("return b &&", "const ok = b &&")}; return ok && /60 rows/.test(b.innerText)`, 10000).catch(() => {});
  await js(`window.open = (u) => { window.__opened = u; return null; }; [...document.querySelectorAll('.bml-ard-log button')].find(b => b.textContent === 'Open in Python Lab').click(); return true;`);
  const bugCsv = decode(await until('a Python Lab link', 'return window.__opened')).files['sensor-log.csv'].trim().split('\n');
  const lastT = Number(bugCsv.at(-1).split(',')[0]);
  check('data logger bug: 60 rows in a few seconds instead of a minute (no wait)', bugCsv.length - 1 === 60 && lastT < 12, `${bugCsv.length - 1} rows, last at ${lastT} s`);
  await stop();

  // Soil & rain station (the Studio half of the lesson): water above 600 → buzzer and alarm.
  await open('soil-rain-station', 'station.sb3');
  await flagRun();
  await until('water slider', slider('water level', 800));
  await expectPanel('station: water above the line → the buzzer sounds', /pin 6 · buzzer ♪ 1000 Hz/, 5000);
  await until('water slider', slider('water level', 100));
  await expectPanel('station: water down → quiet', /pin 6 · buzzer quiet/, 5000);
  await sleep(2500);
  check('station: soil and water are logged every 2 seconds', /time_s, soil, water/.test(await js(logInfo)) && (await rows()) >= 2, await js(logInfo));
  await stop();

  // The Stage 4A plan: 23 lessons in 30 sessions, then 5 optional ones; every page opens; Lab links carry the lesson.
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/stage-4a/` });
  await until('index', `return document.querySelectorAll('main section h2 a').length`);
  const links = await js(`return [...document.querySelectorAll('main section h2 a')].map(a => a.getAttribute('href'))`);
  const kickers = await js(`return [...document.querySelectorAll('main section .kicker')].map(k => k.textContent)`);
  check('index: 23 lessons in 30 sessions, then 5 optional "Go deeper" lessons', links.length === 28 && /Sessions 28–30 /.test(kickers.at(-6)) && kickers.slice(-5).every((k) => /Go deeper \(optional\)/.test(k)), `${links.length}: ${kickers.at(-6)} | ${kickers.at(-1)}`);
  const bad = [];
  const labs = {};
  for (const h of links) {
    const page = await js(`return fetch(new URL(${JSON.stringify(h)}, location.href)).then(r => r.ok ? r.text() : '')`);
    if (!page) { bad.push(h); continue; }
    const m = page.match(/href="(https:\/\/blockml\.codeai\.ltd\/python\.html#lab=[^"]+)"/g);
    if (m) labs[h] = m.map((x) => x.slice(6, -1));
  }
  check('index: every lesson page opens', !bad.length, bad.join(' '));
  check('27 lessons open the Python Lab (26 with a fix-the-bug link too)', Object.keys(labs).length === 27 && Object.values(labs).filter((l) => l.length === 2).length === 26, Object.keys(labs).length);

  const river = await runInLab(labs['river-watch/'][0], ['8.5']);
  check('a lesson link runs in the Lab: River Watch, 8.5 m → DANGER', /River level today \(metres\): 8\.5\nDANGER/.test(river.out), river.out);
  const marks = await runInLab(labs['class-marks/'][1]);
  check('its fix-the-bug link runs the bug: Class Marks average 87.8', /average is 87\.8/.test(marks.out), marks.out.slice(0, 200));
  const mark = await runInLab(labs['unbreakable-input/'][0], ['72', 'eighty', '80', '105', '95']);
  check('go deeper: a wrong answer does not stop the program', /Please type a whole number[\s\S]*from 0 to 100[\s\S]*Average: 82\.3/.test(mark.out), mark.out);
  const join = await runInLab(labs['joining-tables/'][0]);
  check('go deeper: two tables are joined', /in the register: \[51\]/.test(join.out) && /Never borrowed: \['Jyoti'/.test(join.out), join.out);
  const rain = await runInLab(labs['will-it-rain/'][0]);
  check('a data lesson runs with its CSV: Will It Rain (93 % training, 85 % test)', /training days: 93 %\nRight on the test days: 85 %/.test(rain.out), rain.out.slice(-120));

  await cdp('Page.navigate', { url: `http://localhost:${PORT}/lessons/` });
  await until('lessons index', `return document.body.innerText.includes('Stage 4A: Python and data')`);
  check('the lessons page links to Stage 4A', true);
} catch (err) {
  check('test ran to the end', false, err.message);
  await shot('stage3a-failure.png').catch(() => {});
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
