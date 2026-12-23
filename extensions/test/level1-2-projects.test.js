// The Level 1-2 projects added 2026-12-24, played on a simulated Uno running the real firmware
// after Save to board: Digital Dice, Robot Pet, Simon Says, Buzz Wire, Dry/Wet Waste Sorter.
import { it, expect } from 'vitest';
import fs from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
import { SimUno } from './sim/uno.mjs';
import { compile, saveToBoard } from '../src/runtime/arduino/bytecode.js';
import { blocksFromSb3 } from '../src/runtime/arduino/cpp.js';
const HEX = fs.readFileSync(new URL('../firmware/codeai-board.hex', import.meta.url), 'utf8');
function sender(uno) { let id = 0; return async (c, ms = 1000) => { id = (id % 9999) + 1; const a = uno.ask(`${id} ${c}`, ms); if (a === null) throw new Error('no answer'); return a.replace(/^\d+ /, ''); }; }
async function board(file) {
  const json = JSON.parse(strFromU8(unzipSync(fs.readFileSync(new URL(file, import.meta.url)))['project.json']));
  const variables = {};
  for (const t of json.targets) for (const [id, [n, v]] of Object.entries(t.variables || {})) variables[id] = { name: n, value: v };
  const sprite = json.targets.find((t) => Object.values(t.blocks).some((b) => b.opcode?.startsWith('blockmlArduino_')));
  const out = compile(blocksFromSb3(sprite.blocks), { variables });
  expect(out.problems).toEqual([]);
  const uno = new SimUno(HEX); uno.run(30); await saveToBoard(sender(uno), out.image);
  const again = new SimUno(HEX, { eeprom: uno.eeprom }); again.run(5); return again;
}
const rolls = async (file) => {
  const uno = await board(file); uno.setInput(2, true); uno.run(50); const seen = [];
  for (let i = 0; i < 40; i++) {
    uno.setInput(2, false); uno.run(80); uno.setInput(2, true); uno.run(1400);
    const lit = [3, 4, 5, 6, 7, 8].map((p) => uno.levels[p]);
    const n = lit.filter(Boolean).length;
    expect(lit.slice(0, n).every(Boolean)).toBe(true); // a run from LED 1
    seen.push(n);
  }
  return seen;
};
it('digital dice rolls 1-6 on a saved board', async () => {
  const seen = await rolls('../../gui/static/lessons/stage-1a/digital-dice/project.sb3');
  console.log('dice', seen.join(' '));
  expect(Math.min(...seen)).toBeGreaterThanOrEqual(1);
  expect(seen).toContain(6);
}, 120000);
it('the dice bug never shows 6', async () => {
  const seen = await rolls('../../gui/static/lessons/stage-1a/digital-dice/fix-the-bug.sb3');
  expect(seen).not.toContain(6);
}, 120000);
const servoAngle = (uno) => { const w = uno.lastPulse(9); return w ? Math.round((w - 544) * 180 / (2400 - 544)) : null; };
const petRun = async (file) => {
  const uno = await board(file); let cm = 100; uno.addUltrasonic(7, 8, () => cm); uno.setInput(2, true);
  const out = {};
  uno.setAnalog(14, 700); uno.run(1500); out.calm = servoAngle(uno);
  uno.setAnalog(14, 100); uno.run(2500); out.darkEyes = uno.levels[5]; out.darkTail = servoAngle(uno);
  uno.setAnalog(14, 700); uno.setInput(2, false); const t = uno.micros(); uno.run(1500); uno.setInput(2, true);
  out.patWags = uno.history[9].filter((e) => e.high && e.t >= t).length;
  cm = 15; uno.run(1500); out.nearAngle = servoAngle(uno);
  cm = 100; uno.run(22000); out.boredTail = servoAngle(uno);
  return out;
};
it('robot pet moods on a saved board', async () => {
  const good = await petRun('../../gui/static/lessons/stage-1b/robot-pet/project.sb3');
  const bug = await petRun('../../gui/static/lessons/stage-1b/robot-pet/fix-the-bug.sb3');
  console.log('pet', JSON.stringify(good), 'bug', JSON.stringify(bug));
  expect(good.calm).toBeGreaterThan(80); expect(good.calm).toBeLessThan(100);
  expect(good.boredTail).toBeGreaterThan(140);
}, 300000);
const LEDS = [3, 4, 5, 6], BTN = [8, 9, 10, 11];
const watchPattern = (uno, ms) => { const seen = []; let on = null; for (let t = 0; t < ms; t += 10) { uno.run(10); const lit = LEDS.findIndex((p) => uno.levels[p]); if (lit >= 0 && on === null) seen.push(lit + 1); on = lit >= 0 ? lit : null; } return seen; };
const press = (uno, c) => { uno.setInput(BTN[c - 1], false); uno.run(80); uno.setInput(BTN[c - 1], true); uno.run(700); };
const simon = async (file, wrongAfterFirst) => {
  const uno = await board(file); BTN.forEach((p) => uno.setInput(p, true)); uno.run(1000);
  const lengths = [];
  for (let round = 0; round < 4; round++) {
    const pattern = watchPattern(uno, 600 * (round + 1) + 400);
    lengths.push(pattern.length);
    (wrongAfterFirst === 'first only' ? pattern.slice(0, 1) : pattern).forEach((c, i) => press(uno, wrongAfterFirst && i > 0 ? (c % 4) + 1 : c));
    uno.run(300);
  }
  return { lengths, serial: uno.serialOut };
};
it('simon says grows on a saved board, and the bug only checks the first press', async () => {
  const good = await simon('../../gui/static/lessons/stage-2a/simon-says/project.sb3', false);
  console.log('simon', good.lengths, JSON.stringify(good.serial.slice(-120)));
  expect(good.lengths).toEqual([1, 2, 3, 4]);
  const bad = await simon('../../gui/static/lessons/stage-2a/simon-says/project.sb3', true);
  expect(bad.serial).toContain('Game over');
  const bug = await simon('../../gui/static/lessons/stage-2a/simon-says/fix-the-bug.sb3', 'first only');
  expect(bug.serial).not.toContain('Game over');
  expect(bug.lengths).toEqual([1, 2, 3, 4]);
}, 300000);
it('buzz wire counts each touch once', async () => {
  const play = async (file) => {
    const uno = await board(file); [2, 3, 4].forEach((p) => uno.setInput(p, true)); uno.run(200);
    uno.setInput(3, false); uno.run(100); uno.setInput(3, true); uno.run(100);
    for (let i = 0; i < 3; i++) { uno.setInput(2, false); uno.run(400); uno.setInput(2, true); uno.run(300); }
    uno.setInput(4, false); uno.run(600); return uno.serialOut;
  };
  const good = await play('../../gui/static/lessons/stage-2a/buzz-wire/project.sb3');
  console.log('buzz', JSON.stringify(good));
  expect(good).toContain('Touches: 3');
  const bug = await play('../../gui/static/lessons/stage-2a/buzz-wire/fix-the-bug.sb3');
  expect(bug).not.toContain('Touches: 3');
}, 300000);
it('waste sorter tips wet left and dry right', async () => {
  const run = async (file) => {
    const uno = await board(file); let cm = 30; uno.addUltrasonic(9, 10, () => cm);
    uno.setAnalog(14, 100); uno.setAnalog(15, 100); uno.run(500);
    const drop = (moist) => { uno.setAnalog(15, moist); cm = 4; const angles = []; for (let t = 0; t < 2000; t += 100) { uno.run(100); const w = uno.lastPulse(11); if (w) angles.push(Math.round((w - 544) * 180 / (2400 - 544))); } cm = 30; uno.run(800); return Math.min(...angles) < 40 ? 'wet' : Math.max(...angles) > 140 ? 'dry' : 'none'; };
    return [drop(800), drop(100), uno.serialOut];
  };
  const good = await run('../../gui/static/lessons/stage-2b/waste-sorter/project.sb3');
  console.log('sorter', JSON.stringify(good));
  expect(good.slice(0, 2)).toEqual(['wet', 'dry']);
  const bug = await run('../../gui/static/lessons/stage-2b/waste-sorter/fix-the-bug.sb3');
  expect(bug.slice(0, 2)).toEqual(['dry', 'wet']);
}, 300000);
