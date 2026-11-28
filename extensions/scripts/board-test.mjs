// Checks a real Arduino Uno on a serial port with nothing wired to it:
// installs the CODE AI firmware with Studio's own uploader (src/runtime/arduino/stk500.js),
// then talks to the firmware: version, the on-board LED (pin 13), a pull-up input, A0;
// then "Save to board": a saved program (blink pin 13, print ticks) runs after a restart,
// Studio's first command stops it, and X forgets it (the board is left with no program).
// Run: node scripts/board-test.mjs COM5
import fs from 'node:fs';
import { SerialPort } from 'serialport';
import { parseHex, upload } from '../src/runtime/arduino/stk500.js';
import { compile, saveToBoard } from '../src/runtime/arduino/bytecode.js';
import { program } from '../test/sim/blocks.mjs';

const path = process.argv[2];
if (!path) { console.error('usage: node scripts/board-test.mjs COM5'); process.exit(1); }

function nodeLink() {
  let port = null;
  let buf = [];
  let waiter = null;
  const wake = () => { if (waiter) { const w = waiter; waiter = null; w(); } };
  return {
    async open(baudRate) {
      port = new SerialPort({ path, baudRate, autoOpen: false });
      await new Promise((ok, no) => port.open((e) => (e ? no(e) : ok())));
      buf = [];
      port.on('data', (d) => { if (process.env.DEBUG) console.log('rx', Date.now() % 100000, [...d].map((b) => b.toString(16)).join(' ')); buf.push(...d); wake(); });
    },
    async close() {
      if (!port) return;
      await new Promise((ok) => port.close(() => ok()));
      port = null;
    },
    async write(bytes) {
      if (process.env.DEBUG) console.log('tx', Date.now() % 100000, [...bytes].slice(0, 4).map((b) => b.toString(16)).join(' '));
      await new Promise((ok, no) => port.write(Buffer.from(bytes), (e) => (e ? no(e) : port.drain(() => ok()))));
    },
    async read(n, ms) {
      const end = Date.now() + ms;
      while (buf.length < n && Date.now() < end) {
        await new Promise((r) => { waiter = r; setTimeout(wake, Math.max(1, end - Date.now())); });
      }
      return Uint8Array.from(buf.splice(0, n));
    },
    async drain() {
      await new Promise((r) => setTimeout(r, 20));
      buf = [];
    },
    async setSignals(on) {
      await new Promise((ok, no) => port.set({ dtr: on, rts: on }, (e) => (e ? no(e) : ok())));
    },
    text() { return Buffer.from(buf).toString('latin1'); },
    clear() { buf = []; },
  };
}

const hex = fs.readFileSync(new URL('../firmware/codeai-board.hex', import.meta.url), 'utf8');
const link = nodeLink();
let t = Date.now();
await upload(link, parseHex(hex), (f, words) => process.stdout.write(`\r${words} ${Math.round(f * 100)}%   `));
console.log(`\ninstalled and checked in ${((Date.now() - t) / 1000).toFixed(1)} s`);

await link.open(115200); // opening restarts the board
const waitFor = async (re, ms = 4000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const m = link.text().match(re);
    if (m) { link.clear(); return m; }
    await link.read(0, 50);
    await new Promise((r) => setTimeout(r, 30));
  }
  throw new Error(`timed out waiting for ${re}; got ${JSON.stringify(link.text())}`);
};
const ask = async (id, cmd) => {
  link.clear();
  t = performance.now();
  await link.write(new TextEncoder().encode(`${id} ${cmd}\n`));
  const m = await waitFor(new RegExp(`${id} ([^\\r\\n]*)\\r?\\n`), 1000);
  return [m[1], performance.now() - t];
};
await waitFor(/CODEAI [0-9]+ ready/);
console.log('firmware started');
const results = [];
results.push(['version', ...(await ask(1, 'V')), 'CODEAI 3']);
results.push(['LED 13 on', ...(await ask(2, 'D 13 1')), 'ok']);
await new Promise((r) => setTimeout(r, 1500));
results.push(['LED 13 off', ...(await ask(3, 'D 13 0')), 'ok']);
results.push(['pin 2 pull-up', ...(await ask(4, 'P 2 2')), 'ok']);
results.push(['read pin 2 (nothing wired: pull-up = 1)', ...(await ask(5, 'R 2')), '1']);
results.push(['read A0 (nothing wired: any number)', ...(await ask(6, 'A 14')), null]);
results.push(['distance, nothing wired (no echo = 0)', ...(await ask(7, 'U 7 6')), '0.0']);
results.push(['all off', ...(await ask(8, 'Z')), 'ok']);

// Save to board.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const restart = async () => { await link.close(); await sleep(300); link.clear(); await link.open(115200); };
const check = (name, pass, detail = '') => results.push([name, pass ? 'yes' : `no ${detail}`, 0, 'yes']);
const out = compile(program((b) => [
  b.setup('13', 'LED'), b.set('n', b.num(0)),
  b.forever([b.write('13', 'HIGH'), b.wait(0.25), b.write('13', 'LOW'), b.wait(0.25), b.change('n', 1), b.print2('tick ', b.variable('n'))]),
]));
let id = 20;
const saveStart = Date.now();
await saveToBoard(async (cmd) => (await ask(id++, cmd))[0], out.image);
const saveMs = Date.now() - saveStart;
check(`save ${out.size} bytes (${saveMs} ms) and it runs`, !!(await waitFor(/tick 2\r?\n/, 3000)));
await restart();
check('after a restart: "running saved program"', !!(await waitFor(/CODEAI running saved program/, 4000)));
check('after a restart: it prints ticks by itself (LED 13 blinks)', !!(await waitFor(/tick 3\r?\n/, 4000)));
results.push(['Studio takes over (V)', ...(await ask(40, 'V')), 'CODEAI 3']);
link.clear();
await sleep(1200);
check('then the saved program is stopped (no ticks for 1.2 s)', !/tick/.test(link.text()), JSON.stringify(link.text()));
results.push(['forget it (X)', ...(await ask(41, 'X')), 'ok']);
await restart();
await waitFor(/CODEAI 3 ready/);
await sleep(1500);
check('after X and a restart: nothing runs', !/running|tick/.test(link.text()), JSON.stringify(link.text()));

let failed = 0;
for (const [name, got, ms, want] of results) {
  const pass = want === null ? /^\d+$/.test(got) : got === want;
  if (!pass) failed++;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}: ${got}${ms ? `  (${ms.toFixed(1)} ms)` : ''}`);
}
await link.close();
process.exit(failed ? 1 : 0);
