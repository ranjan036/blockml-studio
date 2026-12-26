// End-to-end test of the soil sensor blocks (Dry Soil Alarm starter) in the real editor:
// the virtual board, then a simulated Uno over a fake Web Serial port, then Show C++.
// Needs gui/build like arduino-e2e.mjs, and starters/dry-soil-alarm.sb3 built with
// STARTER_BASE=http://localhost:<port>/extensions/. Run: node test/browser/soil-e2e.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { build } from 'esbuild';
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

const fake = await build({ entryPoints: ['test/sim/fake-serial.mjs'], bundle: true, format: 'iife', write: false, target: 'es2020' });
const fakeSerial = fake.outputFiles[0].text;

// ---- Chrome over the DevTools protocol -----------------------------------------------
const profile = fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 'ard-e2e-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1400,900', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
let ws;
for (let i = 0; i < 50 && !ws; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9333/json')).json();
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

try {
  await cdp('Runtime.enable');
  await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: fakeSerial });
  const text = `return document.querySelector('.bml-ard')?.innerText || ''`;
  const click = (label) => js(`[...document.querySelectorAll('.bml-ard button, .bml-ard-modal button')].find(b => b.textContent === ${JSON.stringify(label)}).click(); return true;`);
  const moisture = () => js(`return Number(vm.runtime.getTargetForStage().lookupVariableByNameAndType('moisture %', '').value)`);
  const url = `http://localhost:${PORT}/starters/dry-soil-alarm.sb3`;
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/editor?project_url=${encodeURIComponent(url)}` });
  await until('project loaded', `return !!window.vm && vm.runtime.targets.some(t => Object.values(t.blocks._blocks).some(b => b.opcode === 'blockmlArduino_soilIs')) && !!vm.runtime._primitives.blockmlArduino_soilIs`, 40000);
  await sleep(1500);
  await js('vm.greenFlag(); return true;');

  // 1. The virtual board: starts wet and quiet; one click makes the soil dry.
  const quiet = await until('wet and quiet', `const t = document.querySelector('.bml-ard')?.innerText || ''; return /soil sensor D0/.test(t) && /quiet/.test(t) && /60 %/.test(t) && t`);
  check('virtual board: starts wet, buzzer quiet, soil moisture card', /wet/.test(quiet));
  await until('moisture variable', `return Number(vm.runtime.getTargetForStage().lookupVariableByNameAndType('moisture %', '').value) === 60`);
  await click('wet');
  check('virtual board: dry soil → buzzer on', !!(await until('buzzing', `return /1000 Hz/.test(document.querySelector('.bml-ard').innerText)`)));
  await js(`const c = [...document.querySelectorAll('.bml-ard-part')].find(e => e.innerText.includes('soil moisture')); const r = c.querySelector('input'); r.value = 8; r.dispatchEvent(new Event('input')); return true;`);
  await sleep(600);
  check('virtual board: the slider sets moisture %', (await moisture()) === 8);
  await shot('soil-dry.png');
  await click('DRY!');
  check('virtual board: wet again → buzzer off', !!(await until('quiet', `return /quiet/.test(document.querySelector('.bml-ard').innerText)`)));

  // 2. A real board (simulated): D0 on pin 7, A0, buzzer pin 8.
  await click('Connect board');
  await until('asks to prepare', `return document.querySelector('.bml-ard').innerText.includes('Prepare board')`);
  await click('Prepare board');
  await until('prepared', `return /board is ready/.test(document.querySelector('.bml-ard-modal')?.innerText || '')`, 60000);
  await click('OK');
  const soil = (dry, raw) => js(`__sim.uno.setInput(7, ${dry}); __sim.uno.setAnalog(14, ${raw}); return true;`);
  const buzz = () => js('const u = __sim.uno, now = u.micros(); return u.history[8].filter(e => e.high && e.t > now - 100000).length');
  await soil(false, 660);
  await js('vm.greenFlag(); return true;');
  await sleep(2000);
  check('board: wet soil → no sound', (await buzz()) === 0);
  check('board: A0 reading 660 → about 50 %', Math.abs((await moisture()) - 50) <= 1, String(await moisture()));
  await soil(true, 1000);
  await sleep(2000);
  const n = await buzz();
  check('board: dry soil (D0 HIGH) → 1000 Hz tone on pin 8', n > 60 && n < 140, `${n} rises in 100 ms`);
  check('board: panel shows % and the raw number', /% \(reads \d+\)/.test(await js(text)));
  await soil(false, 400);
  await sleep(2000);
  check('board: watered → buzzer off', (await buzz()) === 0);

  // 3. The C++.
  await click('C++');
  const cpp = await until('C++ window', `return document.querySelector('.bml-ard-modal pre')?.innerText`);
  check('Show C++: SOIL_D0 and readSoilPercent', /digitalRead\(SOIL_D0\) == HIGH/.test(cpp) && /readSoilPercent\(A0\)/.test(cpp));
  console.log(cpp);
  await click('Close');
  await sleep(300);
  await shot('soil-real.png');
} catch (err) {
  check('test ran to the end', false, err.message);
  await shot('soil-failure.png').catch(() => {});
} finally {
  const errors = logs.filter((l) => /exception|error/i.test(l) && !/favicon|DevTools|sw\.js|serviceWorker/i.test(l));
  if (errors.length) console.log('browser errors:\n  ' + errors.slice(0, 15).join('\n  '));
  ws.close();
  chrome.kill();
  server.close();
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
}
