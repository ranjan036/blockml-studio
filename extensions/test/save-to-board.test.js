// "Save to board": blocks → the board's own program (bytecode.js), saved in the EEPROM of
// a simulated Uno running the real firmware, which then runs it after a restart, alone.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
import { SimUno } from './sim/uno.mjs';
import { program } from './sim/blocks.mjs';
import { compile, saveToBoard, clearBoard, MAX_CODE } from '../src/runtime/arduino/bytecode.js';
import { blocksFromSb3 } from '../src/runtime/arduino/cpp.js';

const HEX = fs.readFileSync(new URL('../firmware/codeai-board.hex', import.meta.url), 'utf8');

function sender(uno) {
  let id = 0;
  return async (command, ms = 1000) => {
    id = (id % 9999) + 1;
    const answer = uno.ask(`${id} ${command}`, ms);
    if (answer === null) throw new Error('the board did not answer');
    return answer.replace(/^\d+ /, '');
  };
}

/** Saves the blocks on a fresh board, then switches it off and on: the new board runs alone. */
async function savedBoard(blocks, opts) {
  const out = compile(blocks, opts);
  expect(out.problems).toEqual([]);
  const uno = new SimUno(HEX);
  uno.run(30);
  await saveToBoard(sender(uno), out.image);
  const again = new SimUno(HEX, { eeprom: uno.eeprom });
  again.run(5);
  expect(again.serialOut).toContain('CODEAI running saved program');
  again.serialOut = again.serialOut.replace(/CODEAI[^\n]*\n/g, '');
  return { uno: again, out };
}

const rises = (uno, pin, from = 0) => uno.history[pin].filter((e) => e.high && e.t >= from).length;

describe('save to board: the program runs on the board alone', () => {
  it('Robotics 1 Blink on pin 13 keeps blinking after a restart, every 0.5 s', async () => {
    const { uno, out } = await savedBoard(program((b) => [
      b.setup('13', 'LED'),
      b.forever([b.write('13', 'HIGH'), b.wait(0.5), b.write('13', 'LOW'), b.wait(0.5)]),
    ]));
    expect(out.size).toBeLessThan(40);
    uno.run(2100);
    const h = uno.history[13].filter((e) => e.high);
    expect(h.length).toBe(3); // at ~30, 530... no: on at 30, 1030, 2030 ms
    const gap = h[1].t - h[0].t;
    expect(Math.abs(gap - 1000000)).toBeLessThan(5000);
  });

  it('a street light (Robotics 7): LED on when the LDR reads less than 400', async () => {
    const { uno } = await savedBoard(program((b) => [
      b.setup('8', 'LED'), b.setup('A0', 'light sensor (LDR)'),
      b.forever([b.ifElse(b.op('operator_lt', b.aread('A0'), b.num(400)), [b.write('8', 'HIGH')], [b.write('8', 'LOW')])]),
    ]));
    uno.setAnalog(14, 800);
    uno.run(20);
    expect(uno.levels[8]).toBe(false);
    uno.setAnalog(14, 150);
    uno.run(20);
    expect(uno.levels[8]).toBe(true);
    uno.setAnalog(14, 700);
    uno.run(20);
    expect(uno.levels[8]).toBe(false);
  });

  it('a DHT11 fan (firmware 5): the fan runs above 30 °C, and humidity reaches the program', async () => {
    const blocks = program((b) => [
      b.setup('8', 'LED'),
      b.forever([b.ifElse(b.op('operator_gt', b.dht('4'), b.num(30)), [b.write('8', 'HIGH')], [b.write('8', 'LOW')]),
        b.set('h', b.dht('4', 'humidity %')), b.wait(0.2)]),
    ]);
    expect(compile(blocks).firmware).toBe(5);
    const { uno } = await savedBoard(blocks);
    let reading = { temp: 25, hum: 55 };
    uno.addDHT11(4, () => reading);
    uno.run(1500);
    expect(uno.levels[8]).toBe(false);
    reading = { temp: 33, hum: 70 };
    uno.run(1500);
    expect(uno.levels[8]).toBe(true);
    reading = { temp: 29, hum: 60 };
    uno.run(1500);
    expect(uno.levels[8]).toBe(false);
  });

  it('a soil sensor module: buzzer on when D0 says dry, and the moisture % from A0', async () => {
    const blocks = program((b) => [
      b.setup('7', 'soil sensor D0 (dry/wet)'), b.setup('8', 'buzzer'),
      b.forever([
        b.ifElse(b.soilIs('dry', '7'), [b.write('8', 'HIGH')], [b.write('8', 'LOW')]),
        b.ifElse(b.soilIs('wet', '7'), [b.write('9', 'HIGH')], [b.write('9', 'LOW')]),
        b.print(b.soilPercent('A0')), b.wait(0.1)]),
    ]);
    expect(compile(blocks).firmware).toBe(3); // no new firmware needed
    const { uno } = await savedBoard(blocks);
    const at = (dry, raw) => {
      uno.setInput(7, dry); uno.setAnalog(14, raw);
      uno.run(250);
      return [uno.levels[8], uno.levels[9], Number(uno.serialOut.trim().split(/\s+/).pop())];
    };
    expect(at(true, 1023)).toEqual([true, false, 0]);
    const damp = at(false, 660);
    expect(damp.slice(0, 2)).toEqual([false, true]);
    expect(Math.abs(damp[2] - 50)).toBeLessThanOrEqual(1);
    expect(at(false, 200)).toEqual([false, true, 100]); // below "in water": stays 100
    expect(at(true, 1000)[0]).toBe(true);
  });

  it('programs without a DHT11 still need only firmware 3', () => {
    expect(compile(program((b) => [b.write('8', 'HIGH')])).firmware).toBe(3);
  });

  it('a parking barrier (Robotics 6): servo opens when something is closer than 10 cm', async () => {
    const { uno } = await savedBoard(program((b) => [
      b.set('distance', b.num(0)),
      b.forever([
        b.set('distance', b.dist('7', '6')),
        b.ifElse(b.and(b.op('operator_lt', b.variable('distance'), b.num(10)), b.op('operator_gt', b.variable('distance'), b.num(0))),
          [b.servo('9', 90)], [b.servo('9', 0)]),
        b.wait(0.1),
      ]),
    ]));
    let cm = 30;
    uno.addUltrasonic(7, 6, () => cm);
    uno.run(300);
    expect(Math.abs(uno.lastPulse(9) - 544)).toBeLessThan(20);
    cm = 5;
    uno.run(300);
    expect(Math.abs(uno.lastPulse(9) - 1472)).toBeLessThan(20);
    cm = 0; // nothing in front: no echo, the gate stays shut
    uno.run(400);
    expect(Math.abs(uno.lastPulse(9) - 544)).toBeLessThan(20);
  });

  it('Serial print: text, numbers and join', async () => {
    const { uno } = await savedBoard(program((b) => [
      b.set('count', b.num(0)),
      b.repeat(3, [b.change('count', 1), b.print2('count ', b.variable('count'))]),
      b.print2('7 / 2 = ', b.calc('operator_divide', b.num(7), b.num(2))),
      b.print2('-7 mod 3 = ', b.calc('operator_mod', b.num(-7), b.num(3))),
      b.print2('round 2.5 = ', b.round(b.num(2.5))),
      b.print2('map = ', b.map(b.num(512), 0, 1023, 0, 255)),
      b.print2('sqrt = ', b.mathop('sqrt', b.num(2))),
      b.print2('3 > 2 is ', b.op('operator_gt', b.num(3), b.num(2))),
      b.print('the end'),
    ]));
    uno.run(100);
    expect(uno.serialOut.split(/\r?\n/).filter(Boolean)).toEqual([
      'count 1', 'count 2', 'count 3', '7 / 2 = 3.5', '-7 mod 3 = 2', 'round 2.5 = 3', 'map = 127', 'sqrt = 1.4142', '3 > 2 is true', 'the end',
    ]);
  });

  it('My Blocks with an input, and lists', async () => {
    const { uno } = await savedBoard(program((b) => [
      b.setup('8', 'LED'),
      b.call('flash %s times', ['n'], [3]),
      b.listClear('readings'), b.listAdd('readings', b.num(5)), b.listAdd('readings', b.num(7)),
      b.print2('item 2: ', b.listItem('readings', 2)),
      b.print2('last: ', b.listItem('readings', 'last')),
      b.print2('length: ', b.listLength('readings')),
    ], { extra: (b) => b.define('flash %s times', ['n'], [b.repeatBy(b.arg('n'), [b.write('8', 'HIGH'), b.wait(0.05), b.write('8', 'LOW'), b.wait(0.05)])]) }));
    uno.run(500);
    expect(rises(uno, 8)).toBe(3);
    expect(uno.serialOut.split(/\r?\n/).filter(Boolean)).toEqual(['item 2: 7', 'last: 7', 'length: 2']);
  });

  it('motors (L298N): forward at a speed, then stop', async () => {
    const { uno } = await savedBoard(program((b) => [
      b.motorSetup('A', '9', '5', '6'),
      b.motor('A', 'forward', 200), b.wait(0.2), b.motor('A', 'stop', 0),
    ]));
    uno.run(100);
    expect([uno.levels[5], uno.levels[6]]).toEqual([true, false]);
    expect(uno.history[9].length).toBeGreaterThan(10); // PWM on the speed pin
    uno.run(200);
    expect([uno.levels[5], uno.levels[6], uno.levels[9]]).toEqual([false, false, false]);
  });

  it('a variable starts with the value it has in Studio', async () => {
    const blocks = program((b) => [b.setup('8', 'LED'), b.print2('speed ', b.variable('speed'))]);
    const { uno } = await savedBoard(blocks, { variables: { v_speed: { name: 'speed', value: 150 } } });
    uno.run(50);
    expect(uno.serialOut.trim()).toBe('speed 150');
  });
});

describe('save to board: Studio and the saved program share the board', () => {
  const blink = () => program((b) => [b.setup('8', 'LED'), b.forever([b.write('8', 'HIGH'), b.wait(0.1), b.write('8', 'LOW'), b.wait(0.1)])]);

  it('any command from Studio stops the saved program and turns its outputs off', async () => {
    const { uno } = await savedBoard(blink());
    uno.run(150);
    expect(rises(uno, 8)).toBeGreaterThan(0);
    expect(uno.ask('1 V')).toBe('1 CODEAI 6');
    expect(uno.levels[8]).toBe(false);
    const t = uno.micros();
    uno.run(500);
    expect(rises(uno, 8, t)).toBe(0);
    expect(uno.ask('2 D 8 1')).toBe('2 ok'); // live blocks work as before
    expect(uno.levels[8]).toBe(true);
  });

  it('Q starts it again; X forgets it, and the board waits for Studio after a restart', async () => {
    const { uno } = await savedBoard(blink());
    const send = sender(uno);
    await send('V');
    expect(await send('Q')).toBe('ok');
    const t = uno.micros();
    uno.run(450);
    expect(rises(uno, 8, t)).toBeGreaterThanOrEqual(2);
    await clearBoard(send);
    expect(await send('K')).toMatch(/^0 /);
    const after = new SimUno(HEX, { eeprom: uno.eeprom });
    after.run(300);
    expect(after.serialOut).toContain('CODEAI 6 ready');
    expect(after.serialOut).not.toContain('running');
    expect(rises(after, 8)).toBe(0);
  });

  it('a damaged program (one wrong byte) does not run', async () => {
    const { uno } = await savedBoard(blink());
    uno.eeprom.memory[12] ^= 0xff;
    const after = new SimUno(HEX, { eeprom: uno.eeprom });
    after.run(300);
    expect(after.serialOut).not.toContain('running');
    expect(rises(after, 8)).toBe(0);
  });

  it('a second save replaces the first', async () => {
    const first = compile(blink());
    const second = compile(program((b) => [b.setup('12', 'LED'), b.write('12', 'HIGH')]));
    const uno = new SimUno(HEX);
    uno.run(30);
    const send = sender(uno);
    await saveToBoard(send, first.image);
    await saveToBoard(send, second.image);
    const after = new SimUno(HEX, { eeprom: uno.eeprom });
    after.run(300);
    expect(after.levels[12]).toBe(true);
    expect(rises(after, 8)).toBe(0);
  });
});

describe('save to board: what the board alone cannot do', () => {
  it('refuses blocks that need the computer, with their names', () => {
    const out = compile(program((b) => [b.setup('8', 'LED'), b.forever([b.if(b.keyPressed(), [b.write('8', 'HIGH')])])]));
    expect(out.ok).toBe(false);
    expect(out.problems.join(' ')).toContain('"key pressed?" needs the computer');
  });

  it('refuses text in variables and in sums, but prints text', () => {
    const out = compile(program((b) => [b.set('name', b.txt('robot')), b.write('8', 'HIGH')]));
    expect(out.problems.join(' ')).toContain('"name" is set to the text "robot"');
    expect(compile(program((b) => [b.print('hello'), b.write('8', 'HIGH')])).ok).toBe(true);
  });

  it('needs one green flag script with Arduino blocks', () => {
    expect(compile(program((b) => [b.move()])).problems[0]).toMatch(/when green flag clicked/);
    const two = compile(program((b) => [b.write('8', 'HIGH')], { extra: (b) => b.hat('event_whenflagclicked', [b.write('9', 'HIGH')]) }));
    expect(two.problems[0]).toMatch(/2 "when green flag clicked" scripts/);
  });

  it('skips stage blocks with a note, and says other scripts stay in Studio', () => {
    const out = compile(program((b) => [b.say('hi'), b.write('8', 'HIGH')], { extra: (b) => b.hat('event_whenkeypressed', [b.servo('9', 90)]) }));
    expect(out.ok).toBe(true);
    expect(out.notes.join(' ')).toMatch(/stage/);
    expect(out.notes.join(' ')).toMatch(/"when key pressed" script stays in Studio/);
  });

  it('refuses a program bigger than the EEPROM', () => {
    const out = compile(program((b) => [b.forever(Array.from({ length: 200 }, (_, i) => b.pwm('9', 1000 + i)))]));
    expect(out.size).toBeGreaterThan(MAX_CODE);
    expect(out.problems.join(' ')).toMatch(/too big/);
  });
});

describe('Obstacle Alarm (Robotics 5b): LED pin 5, buzzer pin 6, HC-SR04 Trig 7 / Echo 8', () => {
  const dir = new URL('../../gui/static/lessons/robotics/r5b-obstacle-alarm/', import.meta.url);
  const fromSb3 = (file) => {
    const json = JSON.parse(strFromU8(unzipSync(fs.readFileSync(new URL(file, dir)))['project.json']));
    const variables = {};
    for (const t of json.targets) for (const [id, [vname, value]] of Object.entries(t.variables || {})) variables[id] = { name: vname, value };
    const sprite = json.targets.find((t) => Object.values(t.blocks).some((b) => b.opcode?.startsWith('blockmlArduino_')));
    return { blocks: blocksFromSb3(sprite.blocks), variables };
  };
  // A buzzer playing a tone toggles its pin: count the rises in the last stretch of time.
  const buzzing = (uno, from) => rises(uno, 6, from) > 5 || uno.levels[6];
  const walk = async (file) => {
    const { blocks, variables } = fromSb3(file);
    const { uno } = await savedBoard(blocks, { variables });
    let cm = 50;
    uno.addUltrasonic(7, 8, () => cm);
    const at = (d, ms) => { cm = d; const t = uno.micros(); uno.run(ms); return { led: uno.levels[5], buzz: buzzing(uno, t + 100000) }; };
    return { far: at(50, 400), near: at(10, 400), edge: at(22, 400), away: at(50, 400), nothing: at(0, 400), nearAgain: at(10, 400), gone: at(0, 400) };
  };

  it.skipIf(!fs.existsSync(dir))('project.sb3: on below 20 cm, still on at 22, off above 25 and with no echo', async () => {
    const r = await walk('project.sb3');
    expect(r.far).toEqual({ led: false, buzz: false });
    expect(r.near).toEqual({ led: true, buzz: true });
    expect(r.edge).toEqual({ led: true, buzz: true }); // 20–25 cm: keeps what it was doing
    expect(r.away).toEqual({ led: false, buzz: false });
    expect(r.nothing).toEqual({ led: false, buzz: false });
    expect(r.nearAgain).toEqual({ led: true, buzz: true });
    expect(r.gone).toEqual({ led: false, buzz: false }); // no echo switches it off
  }, 60000);

  it.skipIf(!fs.existsSync(dir))('fix-the-bug.sb3: the LED goes off but the tone keeps playing after digital write LOW', async () => {
    const r = await walk('fix-the-bug.sb3');
    expect(r.near).toEqual({ led: true, buzz: true });
    expect(r.away).toEqual({ led: false, buzz: true });
  }, 60000);

  it('without "distance > 0", no echo (0 cm) switches the alarm on', async () => {
    const { uno } = await savedBoard(program((b) => [
      b.setup('5', 'red LED'), b.setup('6', 'buzzer'),
      b.forever([
        b.set('distance', b.dist('7', '8')),
        b.ifElse(b.op('operator_lt', b.variable('distance'), b.num(20)), [b.write('5', 'HIGH'), b.write('6', 'HIGH')], []),
        b.ifElse(b.op('operator_gt', b.variable('distance'), b.num(25)), [b.write('5', 'LOW'), b.write('6', 'LOW')], []),
        b.wait(0.1),
      ]),
    ]));
    let cm = 50;
    uno.addUltrasonic(7, 8, () => cm);
    uno.run(400);
    expect(uno.levels[6]).toBe(false);
    cm = 0; // nothing in front of the sensor
    uno.run(400);
    expect(uno.levels[6]).toBe(true);
  }, 60000);
});

describe('save to board: the lesson projects', () => {
  const dirs = ['../../gui/static/lessons/robotics/', '../../gui/static/lessons/stage-1a/', '../../gui/static/lessons/stage-1b/', '../../gui/static/lessons/stage-2a/', '../../gui/static/lessons/stage-2b/', '../../gui/static/lessons/stage-4a/', '../../gui/static/lessons/stage-4b/', '../../gui/static/lessons/advanced/'];
  const files = [];
  for (const d of dirs) {
    const root = new URL(d, import.meta.url);
    if (!fs.existsSync(root)) continue;
    for (const lesson of fs.readdirSync(root)) {
      for (const f of ['project.sb3', 'fix-the-bug.sb3']) {
        const url = new URL(`${lesson}/${f}`, root);
        if (fs.existsSync(url)) files.push({ name: `${d.split('/').at(-2)}/${lesson}/${f}`, url });
      }
    }
  }
  const report = [];
  it('finds the lesson projects', () => { expect(files.length).toBeGreaterThan(40); });
  for (const { name, url } of files) {
    it(`${name} fits on the board (or says why not)`, async () => {
      const json = JSON.parse(strFromU8(unzipSync(fs.readFileSync(url))['project.json']));
      const stage = json.targets.find((t) => t.isStage);
      for (const sprite of json.targets) {
        const blocks = blocksFromSb3(sprite.blocks);
        if (!Object.values(blocks).some((b) => b.opcode?.startsWith('blockmlArduino_'))) continue;
        const variables = {};
        for (const t of [stage, sprite]) {
          for (const [id, [vname, value]] of Object.entries(t.variables || {})) variables[id] = { name: vname, value };
          for (const [id, [vname, value]] of Object.entries(t.lists || {})) variables[id] = { name: vname, value };
        }
        const out = compile(blocks, { variables });
        report.push(`${name} [${sprite.name}]: ${out.ok ? `${out.size} bytes` : 'NO: ' + out.problems.join(' | ')}${out.notes.length ? '  (' + out.notes.join(' | ') + ')' : ''}`);
        expect(out.size).toBeLessThanOrEqual(MAX_CODE);
        if (!out.ok) continue;
        // And it runs on the board alone without a program error.
        const uno = new SimUno(HEX);
        uno.run(5);
        await saveToBoard(sender(uno), out.image);
        const after = new SimUno(HEX, { eeprom: uno.eeprom });
        for (const p of [14, 15, 16, 17, 18]) after.setAnalog(p, 500);
        after.run(300);
        expect(after.serialOut).toContain('running saved program');
        expect(after.serialOut).not.toContain('program error');
      }
    }, 60000);
  }
  it('writes a report', () => {
    fs.mkdirSync(new URL('../firmware/build/', import.meta.url), { recursive: true });
    fs.writeFileSync(new URL('../firmware/build/save-report.txt', import.meta.url), report.join('\n') + '\n');
  });
});
