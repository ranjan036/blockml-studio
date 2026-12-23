// The DHT11 lessons run on the simulated Uno with a simulated DHT11 (firmware 5, Save to board).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
import { SimUno } from './sim/uno.mjs';
import { compile, saveToBoard } from '../src/runtime/arduino/bytecode.js';
import { blocksFromSb3 } from '../src/runtime/arduino/cpp.js';

const HEX = fs.readFileSync('firmware/codeai-board.hex', 'utf8');
function sender(uno) { let id = 0; return async (c, ms = 1000) => { id = (id % 9999) + 1; const a = uno.ask(`${id} ${c}`, ms); if (a === null) throw new Error('no answer'); return a.replace(/^\d+ /, ''); }; }
async function savedBoard(file) {
  const project = JSON.parse(strFromU8(unzipSync(new Uint8Array(fs.readFileSync(`../gui/static/lessons/${file}`)))['project.json']));
  const variables = {};
  for (const t of project.targets) for (const [id, [n, v]] of Object.entries(t.variables || {})) variables[id] = { name: n, value: v };
  const sprite = project.targets.find((t) => Object.values(t.blocks).some((b) => b.opcode?.startsWith('blockmlArduino_')));
  const out = compile(blocksFromSb3(sprite.blocks), { variables });
  expect(out.problems).toEqual([]);
  expect(out.firmware).toBe(5);
  const uno = new SimUno(HEX);
  uno.run(30);
  await saveToBoard(sender(uno), out.image);
  const again = new SimUno(HEX, { eeprom: uno.eeprom }); // power on: the saved program runs
  return { uno: again };
}

describe('DHT11 lessons', () => {
  it('Stage 2A Week 13 Smart Home Hub: fan on above 30 °C, stays on at 29, off below 28', async () => {
    const { uno } = await savedBoard('stage-2a/week-13/project.sb3');
    const room = { temp: 25, hum: 55 };
    uno.addDHT11(4, () => room);
    uno.setAnalog(14, 800);
    uno.run(5); // a bright room: the light stays off
    const after = (t) => { room.temp = t; uno.run(2500); return uno.levels[9]; };
    expect(after(25)).toBe(false);
    expect(after(32)).toBe(true);
    expect(after(29)).toBe(true); // the hysteresis gap
    expect(after(27)).toBe(false);
    expect(uno.levels[8]).toBe(false);
    uno.setAnalog(14, 100);
    uno.run(2000);
    expect(uno.levels[8]).toBe(true);
  });

});
