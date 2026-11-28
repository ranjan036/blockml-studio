// End-to-end test of the Arduino blocks in the real editor (headless Chrome):
//  1. the parking barrier lesson on the virtual board (sliders → gate, lights);
//  2. "Connect board" with a blank board → "Prepare board" installs the firmware over a
//     fake Web Serial port into a simulated Uno (test/sim/fake-serial.mjs);
//  3. the same project on that "real" board: the simulated servo pulses and LED pins;
//  3c. "Save to board": the board runs the program alone, also after a restart; the green
//     flag takes the board back; "Forget it" removes the saved program;
//  4. "Show Arduino C++". (ONLY=save runs parts 0-4 only.)
// Needs a built editor in gui/build with the extensions and lessons copied in, built with
// STARTER_BASE=http://localhost:<port>/extensions/. Run: node test/browser/arduino-e2e.mjs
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
  // ONLY=rover runs just the Mars Rover part (the whole test takes over 10 minutes).
  // The panel helpers shared by several parts.
  const slider = (title, value) => `const c = [...document.querySelectorAll('.bml-ard-part')].find(e => e.innerText.includes(${JSON.stringify(title)}));
    if (!c) return false; const r = c.querySelector('input[type=range]'); if (!r) return false; r.value = ${value}; r.dispatchEvent(new Event('input')); return true;`;
  // Waits until the card is on the panel, then moves its slider.
  const setSlider = (title, value) => until(`the ${title} slider`, slider(title, value), 8000);
  const SAVE_ONLY = process.env.ONLY === 'save';
  if (!process.env.ONLY || process.env.ONLY === 'phase2' || SAVE_ONLY) {
  if (!process.env.ONLY || SAVE_ONLY) {
  // 0. A new project: the Arduino sprite is in the sprite library, and adding the Arduino
  //    extension adds it; pin 13 lights its "L".
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/editor` });
  await until('editor ready', `return window.vm && vm.runtime.targets.length >= 2 && !!document.querySelector('[aria-label="Choose a Sprite"]')`, 40000);
  await sleep(1000);
  const sprites = `return vm.runtime.targets.filter(t => t.isOriginal && !t.isStage).map(t => t.getName()).join(',')`;
  const clickText = (sel, text) => `const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find(x => x.innerText.trim() === ${JSON.stringify(text)}); if (!e) return false; e.click(); return true;`;
  await js(`document.querySelector('[aria-label="Choose a Sprite"]').click(); return true;`);
  await until('sprite library shows Arduino Uno', clickText('[class*="library-item_library-item_"]', 'Arduino Uno'), 15000);
  await until('Arduino sprite added from the library', `return ${sprites.replace('return ', '')}.split(',').includes('Arduino')`);
  const costumes = await js(`return vm.runtime.targets.find(t => t.getName() === 'Arduino').getCostumes().map(c => c.name).join(',')`);
  check('sprite library: "Arduino Uno" adds the Arduino sprite (costumes uno, uno L on)', costumes === 'uno,uno L on', costumes);
  await shot('arduino-sprite-library.png');
  // Delete it again and select the cat, then add the extension.
  await js(`const t = vm.runtime.targets.find(t => t.getName() === 'Arduino'); vm.deleteSprite(t.id); vm.setEditingTarget(vm.runtime.targets.find(t => !t.isStage).id); return true;`);
  await sleep(500);
  await js(`document.querySelector('[title="Add Extension"]').click(); return true;`);
  await until('extension library shows Arduino', `const e = [...document.querySelectorAll('[class*="library-item_library-item_"]')].find(x => x.innerText.includes('Robotics: LEDs')); if (!e) return false; e.click(); return true;`, 15000);
  await until('Arduino sprite added with the extension', `return vm.extensionManager.isExtensionLoaded('blockmlArduino') && ${sprites.replace('return ', '')}.split(',').includes('Arduino')`);
  const all = await js(sprites);
  check('adding the Arduino extension adds the Arduino sprite once', all === 'Sprite1,Arduino', all);
  check('the student keeps editing their own sprite', (await js('return vm.editingTarget.getName()')) === 'Sprite1');
  await js(`vm.runtime._primitives.blockmlArduino_digitalWrite({PIN: '13', LEVEL: 'HIGH'}); return true;`);
  await sleep(400);
  const lit = await js(`const t = vm.runtime.targets.find(t => t.getName() === 'Arduino'); return t.getCostumes()[t.currentCostume].name`);
  check('pin 13 HIGH lights the sprite L LED', lit === 'uno L on', lit);
  await shot('arduino-sprite-added.png');
  // Click the real toolbox button (a Blockly flyout button) with the mouse.
  const btn = await until('the Add virtual car button', `const b = [...document.querySelectorAll('.blocklyFlyoutButton')].find(e => e.textContent.includes('Add virtual car'));
    if (!b) return false; b.scrollIntoView && b.scrollIntoView(); const r = b.getBoundingClientRect(); return r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : false;`, 10000);
  for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: btn.x, y: btn.y, button: 'left', clickCount: 1 });
  await until('Car and Wall added', `const n = vm.runtime.targets.filter(t => t.isOriginal).map(t => t.getName()); return n.includes('Car') && n.includes('Wall')`, 10000);
  check('"Add virtual car" adds the Car and Wall sprites; the student keeps their sprite', (await js('return vm.editingTarget.getName()')) === 'Sprite1');
  await js(`vm.runtime._primitives.blockmlArduino_digitalWrite({PIN: '13', LEVEL: 'LOW'}); return true;`);
  await sleep(300);
  check('pin 13 LOW turns it off', (await js(`const t = vm.runtime.targets.find(t => t.getName() === 'Arduino'); return t.getCostumes()[t.currentCostume].name`)) === 'uno');

  const project = `http://localhost:${PORT}/lessons/robotics/r6-parking-barrier/project.sb3`;
  await cdp('Page.navigate', { url: `http://localhost:${PORT}/editor?project_url=${encodeURIComponent(project)}` });
  await until('project loaded with the Arduino extension', `return window.vm && vm.extensionManager.isExtensionLoaded('blockmlArduino') && vm.runtime.targets.some(t => t.sprite && t.sprite.name === 'Arduino')`, 40000);
  await sleep(1500);

  // Panel helpers (the real DOM the student uses).
  const panelText = `return document.querySelector('.bml-ard') ? document.querySelector('.bml-ard').innerText : ''`;
  const card = (title) => `return [...document.querySelectorAll('.bml-ard-part')].map(e => e.innerText.replace(/\\n/g, ' | ')).find(t => t.includes(${JSON.stringify(title)})) || ''`;
  const setSlider = (title, value) => `const c = [...document.querySelectorAll('.bml-ard-part')].find(e => e.innerText.includes(${JSON.stringify(title)}));
    const r = c.querySelector('input[type=range]'); r.value = ${value}; r.dispatchEvent(new Event('input')); return true;`;

  // 1. Virtual board.
  await js('vm.greenFlag(); return true;');
  await until('panel shows the virtual board', `${panelText.replace('return ', 'const t = ')}; return /virtual arduino uno/i.test(t) && t.includes('distance')`);
  await until('far away: gate closed, red on', `const s=[...document.querySelectorAll('.bml-ard-part')].map(e=>e.innerText); return s.some(t=>t.includes('servo')&&t.includes('0°')) && s.some(t=>t.includes('red LED')&&t.includes('HIGH'))`);
  check('virtual: nothing near → gate at 0°, red LED HIGH', true);
  await js(setSlider('distance', 8));
  await until('car near → gate opens', `const s=[...document.querySelectorAll('.bml-ard-part')].map(e=>e.innerText); return s.some(t=>t.includes('servo')&&t.includes('90°')) && s.some(t=>t.includes('green LED')&&t.includes('HIGH'))`);
  check('virtual: car at 8 cm → gate at 90°, green LED HIGH', true);
  await shot('arduino-virtual.png');
  await js(setSlider('distance', 100));
  await until('car gone → gate closes', `const s=[...document.querySelectorAll('.bml-ard-part')].map(e=>e.innerText); return s.some(t=>t.includes('servo')&&t.includes('0°'))`, 8000);
  check('virtual: car gone → gate back to 0° after 3 s', true);
  await js('vm.stopAll(); return true;');

  // 2. Connect a blank board, prepare it.
  await js(`[...document.querySelectorAll('.bml-ard button')].find(b => b.textContent === 'Connect board').click(); return true;`);
  await until('blank board → asks to prepare', `${panelText.replace('return ', 'const t = ')}; return t.includes('Prepare board')`, 15000);
  check('blank board: Studio asks to "Prepare board"', true);
  await js(`[...document.querySelectorAll('.bml-ard button')].find(b => b.textContent === 'Prepare board').click(); return true;`);
  const prepared = await until('firmware installed and connected', `const m = document.querySelector('.bml-ard-modal'); return m && /ready|did not answer|failed|not/i.test(m.innerText) && m.innerText`, 60000);
  check('Prepare board installs the firmware and connects', /board is ready/.test(prepared), prepared.replace(/\s+/g, ' ').slice(0, 120));
  check('the simulated board was programmed once', (await js('return __sim.flashes')) === 1);
  await shot('arduino-prepared.png');
  await js(`document.querySelectorAll('.bml-ard-modal').forEach(m => m.remove()); return true;`);
  check('panel says the Uno is connected', /arduino uno \(usb\)/i.test(await js(panelText)));

  // 3. The project on the (simulated) real board.
  await js('__sim.cm = 100; vm.greenFlag(); return true;');
  await sleep(1500);
  const pulse = () => js('return __sim.uno.lastPulse(9)');
  const lv = (pin) => js(`return __sim.uno.levels[${pin}]`);
  let p0 = await pulse();
  check('board: nothing near → servo pulse ≈ 544 µs (0°)', Math.abs(p0 - 544) < 25, `${p0?.toFixed(0)} µs`);
  check('board: red LED pin 10 HIGH, green pin 11 LOW', (await lv(10)) === true && (await lv(11)) === false);
  await js('__sim.cm = 9; return true;');
  await sleep(1200);
  const p90 = await pulse();
  check('board: car at 9 cm → servo pulse ≈ 1472 µs (90°)', Math.abs(p90 - 1472) < 25, `${p90?.toFixed(0)} µs`);
  check('board: green LED pin 11 HIGH, red pin 10 LOW', (await lv(11)) === true && (await lv(10)) === false);
  const reading = await js(card('distance'));
  check('panel shows the real reading', /\d+(\.\d)? cm/.test(reading), reading);
  await shot('arduino-real.png');
  await js('__sim.cm = 0; return true;'); // nothing in front: no echo
  await sleep(4500);
  const pNone = await pulse();
  check('board: no echo (0) does not open the gate', Math.abs(pNone - 544) < 25, `${pNone?.toFixed(0)} µs`);
  await js('vm.stopAll(); return true;');
  await sleep(500);
  check('stop: every output LOW on the board', !(await lv(8)) && !(await lv(10)) && !(await lv(11)));

  // 3b. Tones and a motor driver on the (simulated) real board, through the blocks' own functions.
  const prim = (op, args) => js(`return Promise.resolve(vm.runtime._primitives.blockmlArduino_${op}(${JSON.stringify(args)})).then(() => true)`);
  await prim('playTone', { HZ: 1000, PIN: '8' });
  await sleep(600);
  const toneEdges = await js(`const h = __sim.uno.history[8]; const t = h[h.length - 1].t; return h.filter(e => e.high && e.t > t - 100000).length`);
  check('board: play tone 1000 Hz on pin 8 → ~1000 rising edges a second', toneEdges > 85 && toneEdges < 115, `${toneEdges} in 100 ms`);
  await prim('stopTone', { PIN: '8' });
  await prim('setupMotor', { MOTOR: 'A', EN: '9', IN1: '5', IN2: '6' });
  await prim('runMotor', { MOTOR: 'A', DIR: 'forward', SPEED: 200 });
  await sleep(500);
  const duty = await js(`const h = __sim.uno.history[9].slice(-41); let hi = 0, tot = 0; for (let i = 1; i < h.length; i++) { const d = h[i].t - h[i - 1].t; tot += d; if (h[i - 1].high) hi += d; } return hi / tot`);
  check('board: motor A forward 200 → IN1 HIGH, IN2 LOW, EN PWM ≈ 78%', (await lv(5)) === true && (await lv(6)) === false && Math.abs(duty - 200 / 255) < 0.04, `duty ${(duty * 100).toFixed(0)}%`);
  check('panel shows motor A forward 200', /motor A.*forward 200/.test((await js(card('motor A'))).replace(/\s+/g, ' ')), await js(card('motor A')));
  await prim('runMotor', { MOTOR: 'A', DIR: 'backward', SPEED: 120 });
  await sleep(300);
  check('board: motor A backward → IN1 LOW, IN2 HIGH', (await lv(5)) === false && (await lv(6)) === true);
  await js('vm.stopAll(); return true;');
  await sleep(300);

  // 3c. Save to board.
  const statusButton = (text) => `const b = [...document.querySelectorAll('.bml-ard-status button')].find(b => b.textContent === ${JSON.stringify(text)}); if (!b) return false; b.click(); return true;`;
  await until('the Save to board button', statusButton('Save to board'), 8000);
  const saved = await until('saved', `const m = document.querySelector('.bml-ard-modal'); return m && /Saved|did not save|can't|Update/i.test(m.innerText) && m.querySelector('button') && m.innerText`, 30000);
  check('Save to board: saved and running', /Saved \(\d+ of 1014 bytes\)/.test(saved), saved.replace(/\s+/g, ' ').slice(0, 160));
  check('Save to board: says the stage blocks are skipped', /stage/.test(saved));
  await shot('arduino-saved.png');
  await js(`document.querySelectorAll('.bml-ard-modal').forEach(m => m.remove()); return true;`);
  check('panel: the board runs its saved program', /running the program saved on it/.test(await js(panelText)));
  check('no Studio scripts running', (await js('return vm.runtime.threads.length')) === 0);
  await js('__sim.cm = 9; return true;');
  await sleep(1500);
  let ps = await pulse();
  check('saved program: car at 9 cm → gate opens (Studio does nothing)', Math.abs(ps - 1472) < 25, `${ps?.toFixed(0)} µs`);
  // Reset the board (as when it gets power from a battery): it starts the program by itself.
  await js('__sim.cm = 100; __sim.port.restart(); return true;');
  await sleep(2500);
  ps = await pulse();
  check('after a restart: the saved program runs again (gate shut, red LED on)', Math.abs(ps - 544) < 25 && (await lv(10)) === true, `${ps?.toFixed(0)} µs`);
  await js('__sim.cm = 9; return true;');
  await sleep(1500);
  ps = await pulse();
  check('after a restart: car at 9 cm → gate opens', Math.abs(ps - 1472) < 25, `${ps?.toFixed(0)} µs`);
  await until('panel says so after the restart', `return /running the program saved on it/.test(document.querySelector('.bml-ard').innerText)`, 5000);
  check('panel: "running the program saved on it" after the restart', true);
  // The green flag takes the board back.
  await js('__sim.cm = 100; vm.greenFlag(); return true;');
  await sleep(1500);
  check('green flag: Studio drives the board again', !/running the program saved on it/.test(await js(panelText)) && (await lv(10)) === true);
  await js('vm.stopAll(); return true;');
  await sleep(300);
  // Save again, then forget it: after a restart the board waits for Studio.
  await until('the Save to board button', statusButton('Save to board'), 8000);
  await until('saved again', `const m = document.querySelector('.bml-ard-modal'); return m && /Saved/.test(m.innerText) && m.querySelector('button')`, 30000);
  await js(`document.querySelectorAll('.bml-ard-modal').forEach(m => m.remove()); return true;`);
  await until('the Forget it button', statusButton('Forget it'), 5000);
  await until('forgotten', `return document.querySelector('.bml-ard-serial pre').innerText.includes('saved program is gone')`, 8000);
  await js('__sim.cm = 9; __sim.port.restart(); return true;');
  await sleep(2500);
  check('Forget it: after a restart nothing runs (gate not driven)', (await lv(10)) === false && (await js('return __sim.uno.history[9].length')) === 0);

  // 4. Show Arduino C++.
  await js(`[...document.querySelectorAll('.bml-ard-head button')].find(b => b.textContent === 'C++').click(); return true;`);
  const code = await until('C++ window', `const m = document.querySelector('.bml-ard-modal pre'); return m && m.innerText`);
  check('Show Arduino C++: setup() and loop() with the servo and sensor', code.includes('servo9.write(90);') && code.includes('readDistanceCm(7, 6)') && code.includes('void loop()'));
  await shot('arduino-cpp.png');

  if (!SAVE_ONLY) {
  // 5. Every robotics lesson project on the virtual board (a fresh page: no board).
  const parts = `return [...document.querySelectorAll('.bml-ard-part')].map(e => e.innerText.replace(/\\s+/g, ' ')).join(' / ')`;
  const lessons = [
    ['r1-led-blink', 'Blink: pin 8 LED goes HIGH', [], '', /pin 8 · LED HIGH/],
    ['r2-traffic-light', 'Traffic light: green on first, red and yellow off', [], '', /pin 8 · green LED HIGH.*pin 9 · yellow LED LOW.*pin 10 · red LED LOW/],
    ['r3-fire-alarm', 'Fire alarm: clicking "no flame" → FLAME! sounds the buzzer', [`[...document.querySelectorAll('.bml-ard-switch')].find(b => b.textContent === 'no flame').click(); return true;`], '', /FLAME!.*BEEP.*red LED HIGH/],
    ['r4-servo', 'Servo: the angle sweeps', [], '', /servo [1-9]\d*°/],
    ['r5-ultrasonic', 'Ultrasonic: distance on the Serial Monitor', [], '', /Distance: 50 cm/],
    ['r7-street-light', 'Street light: dark (slider 100) → lamp HIGH', [`const r = [...document.querySelectorAll('.bml-ard-part')].find(e => e.innerText.includes('light sensor')).querySelector('input'); r.value = 100; r.dispatchEvent(new Event('input')); return true;`], '', /pin 8 · LED HIGH/],
    ['s51-showcase', 'Showcase dustbin: hand at 10 cm opens the lid to 100°', [`const r = [...document.querySelectorAll('.bml-ard-part')].find(e => e.innerText.includes('distance')).querySelector('input'); r.value = 10; r.dispatchEvent(new Event('input')); return true;`], '', /servo 100°/],
  ];
  for (const [slug, name, actions, , want] of lessons) {
    const url = `http://localhost:${PORT}/lessons/robotics/${slug}/project.sb3`;
    await cdp('Page.navigate', { url: `http://localhost:${PORT}/editor?project_url=${encodeURIComponent(url)}` });
    await until(`${slug} loaded`, `return window.vm && vm.extensionManager.isExtensionLoaded('blockmlArduino') && vm.runtime.targets.some(t => t.sprite && t.sprite.name === 'Arduino')`, 40000);
    await sleep(800);
    await js('vm.greenFlag(); return true;');
    await until(`${slug} panel`, `return document.querySelectorAll('.bml-ard-part').length > 0`);
    await sleep(400);
    for (const a of actions) await js(a);
    let seen = '';
    const end = Date.now() + 8000;
    while (Date.now() < end) {
      seen = (await js(parts)) + ' / ' + (await js(`return document.querySelector('.bml-ard-serial pre').innerText`));
      if (want.test(seen)) break;
      await sleep(150);
    }
    check(`lesson ${name}`, want.test(seen), want.test(seen) ? '' : seen.slice(0, 200));
    await js('vm.stopAll(); return true;');
  }

  // 6. Intermediate Robotics starters on the virtual board.
  const advanced = [
    ['bridge-3', 'Bridge 3 barrier: hand at 10 cm → servo 90°, buzzer', [slider('distance', 10)], /servo 90°/, 6000],
    ['week-02', 'Week 2 My Blocks traffic light: green first', [], /green LED HIGH/, 6000],
    ['week-05', 'Week 5 potentiometer: raw and mapped on the Serial Monitor', [slider('potentiometer', 1023)], /raw 1023 {3}mapped 100/, 6000],
    ['week-07', 'Week 7 AgriBot: dry soil (100) → pump on', [slider('soil moisture', 100)], /pump \/ relay PUMPING/, 6000],
    ['week-09', 'Week 9 reminder (millis): after 10 s the reminder LED lights', [], /pin 9 · LED HIGH/, 14000],
    ['week-13', 'Week 13 Smart Home Hub: hot (600) → fan on', [slider('thermistor', 600)], /pin 9 · LED HIGH/, 6000],
  ];
  for (const [slug, name, actions, want, ms] of advanced) {
    const url = `http://localhost:${PORT}/lessons/advanced/${slug}/project.sb3`;
    await cdp('Page.navigate', { url: `http://localhost:${PORT}/editor?project_url=${encodeURIComponent(url)}` });
    await until(`${slug} loaded`, `return window.vm && vm.extensionManager.isExtensionLoaded('blockmlArduino') && vm.runtime.targets.some(t => t.sprite && t.sprite.name === 'Arduino')`, 40000);
    await sleep(800);
    await js('vm.greenFlag(); return true;');
    await until(`${slug} panel`, `return document.querySelectorAll('.bml-ard-part').length > 0`);
    await sleep(400);
    for (const a of actions) await js(a);
    let seen = '';
    const end = Date.now() + ms;
    while (Date.now() < end) {
      seen = (await js(parts)) + ' / ' + (await js(`return document.querySelector('.bml-ard-serial pre').innerText`));
      if (want.test(seen)) break;
      await sleep(200);
    }
    check(`advanced: ${name}`, want.test(seen), want.test(seen) ? '' : seen.slice(0, 220));
    if (slug === 'week-13') {
      // Hysteresis: 520 keeps the fan on; 480 turns it off.
      await js(slider('thermistor', 520));
      await sleep(1500);
      const still = /pin 9 · LED HIGH/.test(await js(parts));
      await js(slider('thermistor', 480));
      await sleep(1500);
      const off = /pin 9 · LED LOW/.test(await js(parts));
      check('advanced: Week 13 hysteresis — 520 keeps the fan on, 480 turns it off', still && off);
    }
    if (slug === 'week-02') {
      await js(`[...document.querySelectorAll('.bml-ard-head button')].find(b => b.textContent === 'C++').click(); return true;`);
      const code = await until('C++ window', `const m = document.querySelector('.bml-ard-modal pre'); return m && m.innerText`);
      check('advanced: Week 2 C++ has the My Blocks as functions', code.includes('void greenLight() {') && code.includes('redLightWithCountdown();'));
      await js(`document.querySelectorAll('.bml-ard-modal').forEach(m => m.remove()); return true;`);
    }
    await js('vm.stopAll(); return true;');
  }
  } // !SAVE_ONLY

  }

  if (!SAVE_ONLY) {
  // 7. Phase 2: the virtual car (Park Assist) and Projects 6–7.
  const open = async (slug) => {
    const url = `http://localhost:${PORT}/lessons/advanced/${slug}/project.sb3`;
    await cdp('Page.navigate', { url: `http://localhost:${PORT}/editor?project_url=${encodeURIComponent(url)}` });
    await until(`${slug} loaded`, `return window.vm && vm.extensionManager.isExtensionLoaded('blockmlArduino') && vm.runtime.targets.some(t => t.sprite && t.sprite.name === 'Arduino')`, 40000);
    await sleep(800);
    await js('vm.greenFlag(); return true;');
    await until(`${slug} panel`, `return document.querySelectorAll('.bml-ard-part').length > 0`);
  };
  const carX = () => js(`return vm.runtime.targets.find(t => t.getName() === 'Car').x`);
  const serialText = () => js(`return document.querySelector('.bml-ard-serial pre').innerText`);

  await open('week-17');
  await sleep(1500);
  const x1 = await carX();
  await until('car stops at the wall', `const c = vm.runtime.targets.find(t => t.getName() === 'Car'); const t = document.querySelector('.bml-ard-serial pre').innerText.trim().split('\\n').pop(); return c.x > 100 && /left 0 · right 0/.test(document.querySelector('.bml-ard').innerText)`, 15000);
  const x2 = await carX();
  const gap = 188 - (x2 + 15); // the wall's face is at x = 188; the sensor (front edge) is 15 px ahead of the half-size car's centre
  await shot('arduino-car.png');
  check('Park Assist: the virtual car drives toward the wall', x2 - x1 > 150, `x ${x1.toFixed(0)} → ${x2.toFixed(0)}`);
  check('Park Assist: it brakes before the wall (gap 0–15 cm), no crash', gap > 0 && gap <= 15 && !/CRASH/.test(await serialText()), `gap ${gap.toFixed(1)} cm`);
  // With no braking distance (it never brakes) it crashes, and the panel says so.
  await js('vm.stopAll(); return true;');
  await js(`vm.greenFlag(); setTimeout(() => { const v = vm.runtime.getTargetForStage().lookupVariableByNameAndType('brakeDistance', ''); v.value = -1; }, 300); return true;`);
  await until('crash reported', `return /CRASH! The car hit Wall/.test(document.querySelector('.bml-ard-serial pre').innerText)`, 15000);
  const x3 = await carX();
  check('Park Assist: without braking it crashes into the Wall and stops there', x3 + 16 <= 190 && x3 > 150, `x ${x3.toFixed(0)}`);
  await js('vm.stopAll(); return true;');

  // Sentinel: press the button (arm), then motion → buzzer.
  await open('week-19');
  await sleep(400);
  const clickSwitch = (label) => js(`const b = [...document.querySelectorAll('.bml-ard-switch')].find(x => x.textContent === ${JSON.stringify(label)}); if (!b) return false; b.click(); return true;`);
  await clickSwitch('not pressed');
  await sleep(500);
  await clickSwitch('pressed');
  await until('armed', `return /armed = 1/.test(document.querySelector('.bml-ard-serial pre').innerText)`, 5000);
  await clickSwitch('no motion');
  await until('alarm', `return /pin 8 · buzzer.*BEEP/.test([...document.querySelectorAll('.bml-ard-part')].map(e => e.innerText.replace(/\\s+/g, ' ')).join(' / '))`, 5000);
  check('Sentinel (Week 19): button arms it, motion sounds the buzzer', true);
  await js('vm.stopAll(); return true;');

  // Clean City: a hand opens the lid; fumes light the gas LED.
  await open('week-23');
  await setSlider('distance', 10);
  await setSlider('gas sensor', 650);
  await until('lid open and gas alert', `const t = [...document.querySelectorAll('.bml-ard-part')].map(e => e.innerText.replace(/\\s+/g, ' ')).join(' / '); return /servo 90°/.test(t) && /pin 8 · LED HIGH/.test(t)`, 6000);
  check('Clean City (Week 23): hand at 10 cm opens the lid, gas 650 lights the alert', true);
  await setSlider('distance', 100);
  await until('lid closes after 3 s', `return /servo 0°/.test([...document.querySelectorAll('.bml-ard-part')].map(e => e.innerText.replace(/\\s+/g, ' ')).join(' / '))`, 6000);
  check('Clean City: the lid closes again after 3 s while the air monitor keeps running', true);
  await js('vm.stopAll(); return true;');
  } // !SAVE_ONLY
  }

  // 8. Phase 3: the Mars Rover's line sensors read the track on the stage. (SKIP_ROVER=1 skips it.)
  if (!process.env.SKIP_ROVER) {
    const openRover = async (slug) => {
      const url = `http://localhost:${PORT}/lessons/advanced/${slug}/project.sb3`;
      await cdp('Page.navigate', { url: `http://localhost:${PORT}/editor?project_url=${encodeURIComponent(url)}` });
      await until(`${slug} loaded`, `return window.vm && vm.extensionManager.isExtensionLoaded('blockmlArduino') && vm.runtime.targets.some(t => t.sprite && t.sprite.name === 'Car')`, 40000);
      await sleep(1200);
      await js('vm.greenFlag(); return true;');
      await until(`${slug} panel`, `return document.querySelectorAll('.bml-ard-part').length > 0`);
    };
    const lineCards = `return [...document.querySelectorAll('.bml-ard-part')].map(e => e.innerText.replace(/\\s+/g, ' ')).filter(t => t.includes('line sensor')).join(' / ')`;
    const reading = (pin) => js(`const c = [...document.querySelectorAll('.bml-ard-part')].find(e => e.innerText.includes('A${pin} · line sensor')); return c ? Number(c.querySelector('.val').innerText) : -1`);
    const carPose = () => js(`const c = vm.runtime.targets.find(t => t.getName() === 'Car'); return { x: c.x, y: c.y, dir: c.direction }`);

    await openRover('week-30');
    await sleep(1500);
    const cards = await js(lineCards);
    const r = [];
    for (const n of [0, 1, 2, 3, 4]) r.push(await reading(n));
    check('Week 30: five line sensors on the virtual car read the track', /on the virtual car/.test(cards) && r[2] > 500 && r[0] < 500 && r[4] < 500, `A0-A4 = ${r.join(', ')}`);
    // Drag the car off the line: every sensor reads the white floor.
    await js(`const c = vm.runtime.targets.find(t => t.getName() === 'Car'); c.setXY(0, 0); return true;`);
    await sleep(800);
    const off = [];
    for (const n of [0, 1, 2, 3, 4]) off.push(await reading(n));
    check('Week 30: off the line every sensor reads the white floor (low)', off.every((x) => x >= 0 && x < 200), off.join(', '));
    await shot('arduino-rover-table.png');
    await js('vm.stopAll(); return true;');

    // Week 32: proportional steering follows the oval.
    await openRover('week-32');
    if (process.env.KP) await sleep(1500);
    if (process.env.KP) await js(`vm.runtime.getTargetForStage().lookupVariableByNameAndType('Kp', '').value = ${Number(process.env.KP)}; return true;`);
    const start = await carPose();
    let turned = 0, last = start.dir, path = 0, prev = start, onLine = 0, samples = 0;
    for (let t = 0; t < 40; t++) {
      await sleep(500);
      const pose = await carPose();
      path += Math.hypot(pose.x - prev.x, pose.y - prev.y);
      turned += Math.abs(((pose.dir - last + 540) % 360) - 180);
      last = pose.dir; prev = pose;
      samples++;
      if ((await reading(2)) > 500 || (await reading(1)) > 500 || (await reading(3)) > 500) onLine++;
      if (process.env.DEBUG_ROVER) console.log(t, pose.x.toFixed(0), pose.y.toFixed(0), pose.dir.toFixed(0), [0, 1, 2, 3, 4].map((n) => 0).join(''), await js(`return ['error','correction','Kp'].map(n => n + '=' + vm.runtime.getTargetForStage().lookupVariableByNameAndType(n, '').value).join(' ')`), (await js(lineCards)).replace(/line sensor \(on the virtual car\)/g, ''));
    }
    await shot('arduino-rover-lap.png');
    check('Week 32: the rover drives along the track (over 600 cm in 20 s) and turns the corners (over 180°)', path > 600 && turned > 180, `path ${path.toFixed(0)} cm, turned ${turned.toFixed(0)}°`);
    check('Week 32: it stays on the line (a middle sensor sees it at least 90% of the time)', onLine / samples >= 0.9, `${onLine}/${samples}`);
    check('Week 32: no crash', !/CRASH/.test(await js(`return document.querySelector('.bml-ard-serial pre').innerText`)));
    await js('vm.stopAll(); return true;');

    // Week 31: following the line, the rover meets the crater and turns away before touching it.
    await openRover('week-31');
    let nearest = 999;
    for (let t = 0; t < 60; t++) {
      await sleep(500);
      const d = await js(`const c = vm.runtime.targets.find(t => t.getName() === 'Car'), o = vm.runtime.targets.find(t => t.getName() === 'Obstacle'); return Math.hypot(c.x - o.x, c.y - o.y)`);
      nearest = Math.min(nearest, d);
    }
    const serial = await js(`return document.querySelector('.bml-ard-serial pre').innerText`);
    // (After turning away it has no "rejoin the line" logic yet: that is the students' Week 31 challenge.)
    check('Week 31: the rover reaches the crater and turns away without touching it', nearest < 90 && !/hit Obstacle/.test(serial), `closest ${nearest.toFixed(0)} px`);
    await shot('arduino-rover-crater.png');
    await js('vm.stopAll(); return true;');

    // Week 33: Mission Day on the unseen track (bends, and a crater on it).
    await openRover('week-33');
    // Until it reaches the crater it must follow the bends on the line; then avoid the crater
    // without touching it. (Rejoining the line after a detour is the students' Week 31 challenge.)
    const craterDist = () => js(`const c = vm.runtime.targets.find(t => t.getName() === 'Car'), o = vm.runtime.targets.find(t => t.getName() === 'Obstacle'); return Math.hypot(c.x - o.x, c.y - o.y)`);
    let mPath = 0, mPrev = await carPose(), mOn = 0, mN = 0, mNearest = 999;
    for (let t = 0; t < 30; t++) {
      await sleep(500);
      const pose = await carPose();
      const d = await craterDist();
      mNearest = Math.min(mNearest, d);
      if (mNearest > 70) { // still on the way to the crater
        mPath += Math.hypot(pose.x - mPrev.x, pose.y - mPrev.y);
        mN++;
        if ((await reading(2)) > 500 || (await reading(1)) > 500 || (await reading(3)) > 500) mOn++;
      }
      mPrev = pose;
    }
    const mSerial = await js(`return document.querySelector('.bml-ard-serial pre').innerText`);
    await shot('arduino-rover-mission.png');
    check('Week 33 Mission Day: the rover follows the unseen track\'s bends to the crater (on the line ≥ 90%)', mN > 0 && mOn / mN >= 0.9 && mPath > 150 && mNearest < 70, `path ${mPath.toFixed(0)} cm, on the line ${mOn}/${mN}, closest to the crater ${mNearest.toFixed(0)} px`);
    check('Week 33 Mission Day: it turns away before touching the crater', !/hit Obstacle/.test(mSerial));
    await js('vm.stopAll(); return true;');
  }
} catch (err) {
  check('test ran to the end', false, err.message);
  await shot('arduino-failure.png').catch(() => {});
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
