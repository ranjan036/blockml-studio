// The Explorer 1A first-circuit projects (starters/stage1a-circuits.mjs), played on a simulated Uno
// running the real firmware after Save to board; each fix-the-bug version shows its symptom.
import { it, expect } from 'vitest';
import fs from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
import { SimUno } from './sim/uno.mjs';
import { compile, saveToBoard } from '../src/runtime/arduino/bytecode.js';
import { blocksFromSb3 } from '../src/runtime/arduino/cpp.js';

const HEX = fs.readFileSync(new URL('../firmware/codeai-board.hex', import.meta.url), 'utf8');
async function board(slug, bug, inputs = []) {
  const file = new URL(`../../gui/static/lessons/stage-1a/${slug}/${bug ? 'fix-the-bug' : 'project'}.sb3`, import.meta.url);
  const json = JSON.parse(strFromU8(unzipSync(fs.readFileSync(file))['project.json']));
  const variables = {};
  for (const t of json.targets) for (const [id, [name, value]] of Object.entries(t.variables || {})) variables[id] = { name, value };
  const out = compile(blocksFromSb3(json.targets.find((t) => t.name === 'Arduino').blocks), { variables });
  expect(out.problems).toEqual([]);
  const uno = new SimUno(HEX); uno.run(30);
  let id = 0;
  await saveToBoard(async (c, ms = 1000) => { const a = uno.ask(`${++id} ${c}`, ms); if (a === null) throw new Error('no answer'); return a.replace(/^\d+ /, ''); }, out.image);
  const again = new SimUno(HEX, { eeprom: uno.eeprom });
  inputs.forEach((p) => again.setInput(p, true)); // the pull-ups hold unpressed buttons high from the start
  again.run(5);
  return again;
}
const press = (uno, pin, ms) => { uno.setInput(pin, false); uno.run(ms); uno.setInput(pin, true); uno.run(50); };
/** The highest and lowest pitch on a pin since time t (µs), from the gaps between its rising edges. */
const pitches = (uno, pin, t) => {
  const up = uno.history[pin].filter((e) => e.high && e.t >= t).map((e) => e.t), hz = [];
  for (let i = 1; i < up.length; i++) if (up[i] - up[i - 1] < 10000) hz.push(1e6 / (up[i] - up[i - 1]));
  hz.sort((a, b) => a - b);
  return { low: Math.round(hz[Math.floor(hz.length * 0.03)] || 0), high: Math.round(hz[Math.floor(hz.length * 0.97)] || 0), n: hz.length };
};

const morse = async (bug) => {
  const uno = await board('sos-lamp', bug); uno.run(9000);
  const h = uno.history[8]; let s = '';
  for (let i = 0; i < h.length - 1; i++) if (h[i].high) { const on = (h[i + 1].t - h[i].t) / 1000; if (on > 50) s += on > 400 ? '-' : '.'; }
  return s.slice(0, 9);
};
it('sos lamp flashes ... --- ..., and the bug flashes nine dots', async () => {
  expect(await morse(false)).toBe('...---...');
  expect(await morse(true)).toBe('.........');
}, 120000);

const watchRoads = async (bug) => {
  const uno = await board('crossroads', bug); uno.run(500);
  let bothGreen = 0, bothRed = 0, dark = 0, greens = new Set();
  for (let t = 0; t < 15000; t += 100) {
    uno.run(100); const on = (p) => uno.levels[p];
    if (on(8) && on(5)) bothGreen++;
    if (on(10) && on(7)) bothRed++;
    if (![8, 9, 10].some(on) || ![5, 6, 7].some(on)) dark++;
    if (on(8)) greens.add('A'); if (on(5)) greens.add('B');
  }
  return { bothGreen, bothRed, dark, greens: [...greens].sort().join('') };
};
it('crossroads: each road gets green, never both, with an all-red moment; the bug has two greens', async () => {
  const good = await watchRoads(false);
  expect(good.greens).toBe('AB'); expect(good.bothGreen).toBe(0); expect(good.dark).toBe(0); expect(good.bothRed).toBeGreaterThan(10);
  expect((await watchRoads(true)).bothGreen).toBeGreaterThan(10);
}, 120000);

const lamps = (uno) => (uno.levels[8] ? 'R' : '') + (uno.levels[9] ? 'B' : '');
it('quiz buzzer: the first press wins until reset; in the bug blue steals the win', async () => {
  const uno = await board('quiz-buzzer', false, [2, 3, 4]); uno.run(300);
  expect(lamps(uno)).toBe('');
  press(uno, 2, 500); expect(lamps(uno)).toBe('R');
  press(uno, 3, 500); expect(lamps(uno)).toBe('R');
  press(uno, 4, 200); expect(lamps(uno)).toBe('');
  press(uno, 3, 500); expect(lamps(uno)).toBe('B');
  press(uno, 2, 500); expect(lamps(uno)).toBe('B');
  const bug = await board('quiz-buzzer', true, [2, 3, 4]); bug.run(300);
  press(bug, 2, 500); expect(lamps(bug)).toBe('R');
  press(bug, 3, 500); expect(lamps(bug)).toBe('B');
}, 120000);

it('siren machine: slides up and down, the button changes the sound; the bug climbs and climbs', async () => {
  const uno = await board('siren-machine', false, [2]); uno.run(3000);
  const wail = pitches(uno, 8, 1e6);
  expect(wail.low).toBeGreaterThan(350); expect(wail.low).toBeLessThan(550); expect(wail.high).toBeGreaterThan(850); expect(wail.high).toBeLessThan(1100);
  press(uno, 2, 1100); let t = uno.micros() + 5e5; uno.run(2500);
  const horn = pitches(uno, 8, t);
  expect(Math.abs(horn.low - 600)).toBeLessThan(30); expect(Math.abs(horn.high - 800)).toBeLessThan(30);
  const bug = await board('siren-machine', true, [2]); bug.run(3000);
  expect(pitches(bug, 8, 2e6).high).toBeGreaterThan(1500);
}, 120000);

it('treasure alarm: rings after the box is closed, until the button; the bug forgets', async () => {
  const ringing = (uno) => { const t = uno.micros(); uno.run(700); return pitches(uno, 8, t).n > 50; };
  const go = async (bug) => {
    const uno = await board('treasure-alarm', bug, [2]); const seen = [];
    uno.setAnalog(14, 60); uno.run(500); seen.push(ringing(uno));       // closed
    uno.setAnalog(14, 800); uno.run(300); seen.push(ringing(uno));      // opened
    uno.setAnalog(14, 60); uno.run(500); seen.push(ringing(uno));       // closed again
    press(uno, 2, 500); uno.run(300); seen.push(ringing(uno));          // the secret button
    return seen;
  };
  expect(await go(false)).toEqual([false, true, true, false]);
  expect(await go(true)).toEqual([false, true, false, false]);
}, 120000);
