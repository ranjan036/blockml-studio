// Blocks → Arduino C++: the code students see for the robotics programs.
import { describe, it, expect } from 'vitest';
import { generate as generateCode, pinNumber } from '../src/runtime/arduino/cpp.js';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { program } from './sim/blocks.mjs';

// With ARDUINO_CLI set, every generated program is also compiled for the Uno: it must be real C++.
let sketches = 0;
function generate(blocks, opts) {
  const out = generateCode(blocks, opts);
  if (process.env.ARDUINO_CLI) {
    const name = `check${++sketches}`;
    const dir = `firmware/build/cpp-check/${name}`;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(`${dir}/${name}.ino`, out.code);
    try {
      execFileSync(process.env.ARDUINO_CLI, ['compile', '-b', 'arduino:avr:uno', dir], { stdio: 'pipe' });
    } catch (e) {
      throw new Error(`does not compile:
${out.code}
${e.stderr}`);
    }
  }
  return out;
}


const squash = (code) => code.replace(/\s+/g, ' ');

describe('blocks to Arduino C++', () => {
  it('pin names: A0 is 14', () => {
    expect(pinNumber('A0')).toBe(14);
    expect(pinNumber('a5')).toBe(19);
    expect(pinNumber('8')).toBe(8);
  });

  it('Robotics 1 Blink: set up before forever is setup(), forever is loop()', () => {
    const { code, unsupported } = generate(program((b) => [
      b.setup('8', 'LED'),
      b.forever([b.write('8', 'HIGH'), b.wait(1), b.write('8', 'LOW'), b.wait(1)]),
    ]));
    expect(unsupported).toEqual([]);
    expect(code).toContain('const int LED = 8;  // LED');
    expect(squash(code)).toContain('void setup() { pinMode(LED, OUTPUT); }');
    expect(squash(code)).toContain('void loop() { digitalWrite(LED, HIGH); delay(1000); digitalWrite(LED, LOW); delay(1000); }');
  });

  it('Robotics 2 traffic light: three named LEDs, and a pin with no set up gets pinMode added', () => {
    const { code } = generate(program((b) => [
      b.setup('10', 'red LED'), b.setup('9', 'yellow LED'), b.setup('8', 'green LED'),
      b.forever([b.write('8', 'HIGH'), b.wait(5), b.write('8', 'LOW'), b.write('9', 'HIGH'), b.wait(1.5), b.write('9', 'LOW'), b.write('12', 'HIGH')]),
    ]));
    expect(code).toContain('const int RED_LED = 10;');
    expect(code).toContain('const int GREEN_LED = 8;');
    expect(code).toContain('delay(1500);');
    expect(code).toContain('digitalWrite(YELLOW_LED, HIGH);');
    expect(code).toContain('pinMode(12, OUTPUT);  // added');
  });

  it('Robotics 3 fire alarm: digitalRead in if/else', () => {
    const { code } = generate(program((b) => [
      b.setup('2', 'flame sensor'), b.setup('8', 'buzzer'),
      b.forever([b.ifElse(b.op('operator_equals', b.dread('2'), b.num(0)), [b.write('8', 'HIGH')], [b.write('8', 'LOW')])]),
    ]));
    expect(code).toContain('pinMode(FLAME, INPUT);');
    expect(squash(code)).toContain('if (digitalRead(FLAME) == 0) { digitalWrite(BUZZER, HIGH); } else { digitalWrite(BUZZER, LOW); }');
  });

  it('Robotics 4 servo sweep: Servo library, attach, a for loop with a variable', () => {
    const { code } = generate(program((b) => [
      b.set('angle', b.num(0)),
      b.forever([b.repeat(180, [b.servo('9', b.variable('angle')), b.change('angle', 1), b.wait(0.015)]), b.set('angle', b.num(0))]),
    ]));
    expect(code).toContain('#include <Servo.h>');
    expect(code).toContain('Servo servo9;');
    expect(code).toContain('int angle = 0;');
    expect(squash(code)).toContain('servo9.attach(9);');
    expect(squash(code)).toContain('for (int i = 0; i < 180; i++) { servo9.write(angle); angle++; delay(15); }');
  });

  it('Robotics 5 distance on the Serial Monitor: a float, the HC-SR04 helper, Serial.begin', () => {
    const { code } = generate(program((b) => [
      b.forever([b.set('cm', b.dist('7', '6')), b.print(b.variable('cm')), b.wait(0.3)]),
    ]));
    expect(code).toContain('float cm = 0;');
    expect(code).toContain('float readDistanceCm(int trig, int echo)');
    expect(code).toContain('cm = readDistanceCm(7, 6);');
    expect(code).toContain('Serial.begin(9600);');
    expect(code).toContain('Serial.println(cm);');
  });

  it('DHT11: the readDHT11 helper, temperature and humidity as floats; the C++ reads a (simulated) sensor', async () => {
    const { code } = generate(program((b) => [
      b.forever([b.set('t', b.dht('4')), b.set('h', b.dht('4', 'humidity %')),
        b.print2('T ', b.variable('t')), b.print2('H ', b.variable('h')), b.wait(1.2)]),
    ]));
    expect(code).toContain('float readDHT11(int pin, int what)');
    expect(code).toContain('t = readDHT11(4, TEMPERATURE);');
    expect(code).toContain('h = readDHT11(4, HUMIDITY);');
    if (!process.env.ARDUINO_CLI) return;
    // Compile it and run the real C++ on the simulated Uno with a DHT11 on pin 4.
    const dir = 'firmware/build/cpp-check/dht-run';
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(`${dir}/dht-run.ino`, code);
    execFileSync(process.env.ARDUINO_CLI, ['compile', '-b', 'arduino:avr:uno', '--output-dir', `${dir}/out`, dir], { stdio: 'pipe' });
    const { SimUno } = await import('./sim/uno.mjs');
    const uno = new SimUno(fs.readFileSync(`${dir}/out/dht-run.ino.hex`, 'utf8'));
    uno.addDHT11(4, () => ({ temp: 31, hum: 72 }));
    uno.run(1500);
    expect(uno.serialOut).toContain('T 31.00');
    expect(uno.serialOut).toContain('H 72.00');
  }, 120000);

  it('soil sensor module: D0 is HIGH when dry, and a readSoilPercent helper for A0', () => {
    const { code, unsupported } = generate(program((b) => [
      b.setup('7', 'soil sensor D0 (dry/wet)'), b.setup('8', 'buzzer'),
      b.forever([b.set('m', b.soilPercent('A0')),
        b.ifElse(b.soilIs('dry', '7'), [b.tone('8', 1000)], [b.noTone('8')]),
        b.if(b.soilIs('wet', '7'), [b.wait(1)])]),
    ]));
    expect(unsupported).toEqual([]);
    expect(code).toContain('pinMode(SOIL_D0, INPUT);');
    expect(code).toContain('m = readSoilPercent(A0);');
    expect(squash(code)).toContain('if (digitalRead(SOIL_D0) == HIGH) { tone(BUZZER, 1000); } else { noTone(BUZZER); }');
    expect(squash(code)).toContain('if (digitalRead(SOIL_D0) == LOW) {');
  });

  it('Robotics 6 parking barrier: and, comparisons, servo', () => {
    const { code } = generate(program((b) => [
      b.servo('9', 0),
      b.forever([b.set('d', b.dist('7', '6')), b.ifElse(b.and(b.op('operator_gt', b.variable('d'), b.num(0)), b.op('operator_lt', b.variable('d'), b.num(15))), [b.servo('9', 90), b.wait(3)], [b.servo('9', 0)])]),
    ]));
    expect(squash(code)).toContain('if ((d > 0) && (d < 15)) { servo9.write(90); delay(3000); } else { servo9.write(0); }');
    expect(squash(code)).toContain('void setup() { servo9.attach(9); servo9.write(0); }');
  });

  it('Robotics 7 street light: analogRead on A0 with a threshold', () => {
    const { code } = generate(program((b) => [
      b.setup('A0', 'light sensor (LDR)'), b.setup('8', 'LED'),
      b.forever([b.set('light', b.aread('A0')), b.if(b.op('operator_lt', b.variable('light'), b.num(400)), [b.write('8', 'HIGH')])]),
    ]));
    expect(code).toContain('const int LDR = A0;');
    expect(code).toContain('light = analogRead(LDR);');
    expect(code).toContain('int light = 0;');
    expect(code).toContain('// LDR: light sensor (LDR), an analog sensor (no pinMode needed)');
  });

  it('PWM fade, a run-once program, and blocks with no Arduino version', () => {
    const { code, unsupported } = generate(program((b) => [b.pwm('9', 64), b.move()]));
    expect(code).toContain('analogWrite(9, 64);');
    expect(code).toContain('pinMode(9, OUTPUT);  // added');
    expect(code).toContain('nothing here: your blocks have no "forever"');
    expect(unsupported).toEqual(['motion_movesteps']);
  });
});

describe('advanced curriculum blocks to C++', () => {
  it('My Blocks become functions with parameters (Week 2: custom void functions)', () => {
    const { code, unsupported } = generate(program((b) => {
      b.define('blink pin %s times %s', ['pin', 'times'], [b.repeat(3, [b.write('13', 'HIGH'), b.wait(0.2), b.write('13', 'LOW'), b.wait(0.2)])]);
      return [b.setup('8', 'LED'), b.forever([b.call('blink pin %s times %s', ['pin', 'times'], [8, 3]), b.wait(1)])];
    }));
    expect(unsupported).toEqual([]);
    expect(code).toContain('void blinkPinTimes(int pin, int times) {');
    expect(code).toContain('blinkPinTimes(8, 3);');
  });

  it('a My Block input used inside the block', () => {
    const { code } = generate(program((b) => {
      b.define('flash %s', ['led'], [b.write('8', 'HIGH'), b.wait(0.5), b.write('8', 'LOW')]);
      return [b.forever([b.call('flash %s', ['led'], [8]), b.wait(1)])];
    }));
    expect(code).toContain('void flash(int led) {');
  });

  it('a My Block input given a decimal is a float, so "forward for 0.5 seconds" is not 0 s (Stage 1B dance)', () => {
    const { code } = generate(program((b) => {
      b.define('forward for %s seconds', ['seconds'], [b.write('8', 'HIGH')]);
      b.define('blink %s times', ['times'], [b.write('8', 'HIGH')]);
      return [b.forever([b.call('forward for %s seconds', ['seconds'], [0.5]), b.call('blink %s times', ['times'], [3])])];
    }));
    expect(code).toContain('void forwardForSeconds(float seconds) {');
    expect(code).toContain('forwardForSeconds(0.5);');
    expect(code).toContain('void blinkTimes(int times) {');
  });

  it('tones, millis timing (unsigned long), map and random with randomSeed (Week 4 reaction game)', () => {
    const { code, unsupported } = generate(program((b) => [
      b.setup('2', 'button'), b.setup('8', 'LED'),
      b.forever([
        b.set('waitTime', b.random(2000, 6000)),
        b.set('start', b.millis()),
        b.repeatUntil(b.op('operator_gt', b.sub(b.millis(), b.variable('start')), b.variable('waitTime')), []),
        b.write('8', 'HIGH'), b.tone('9', 880),
        b.set('start', b.millis()),
        b.repeatUntil(b.op('operator_equals', b.dread('2'), b.num(1)), []),
        b.noTone('9'),
        b.set('reaction', b.sub(b.millis(), b.variable('start'))),
        b.set('level', b.map(b.aread('A0'), 0, 1023, 0, 255)),
        b.print(b.variable('reaction')), b.write('8', 'LOW'), b.wait(1.5),
      ]),
    ]));
    expect(unsupported).toEqual([]);
    expect(code).toContain('unsigned long start = 0;');
    expect(code).toContain('unsigned long reaction = 0;');
    expect(code).toContain('waitTime = random(2000, 6001);');
    expect(code).toMatch(/randomSeed\(analogRead\(A\d\)\);/);
    expect(code).not.toContain('randomSeed(analogRead(A0))'); // A0 is in use
    expect(code).toContain('tone(9, 880);');
    expect(code).toContain('noTone(9);');
    expect(code).toContain('level = map(analogRead(A0), 0, 1023, 0, 255);');
    expect(code).toContain('while (!((millis() - start) > waitTime)) {');
  });

  it('motors through an L298N driver (Week 15): named pins, forward / backward / stop', () => {
    const { code, unsupported } = generate(program((b) => [
      b.motorSetup('A', '9', '5', '6'),
      b.forever([b.motor('A', 'forward', 200), b.wait(2), b.motor('A', 'stop', 0), b.wait(1), b.motor('A', 'backward', 150), b.wait(2)]),
    ]));
    expect(unsupported).toEqual([]);
    expect(code).toContain('const int MOTOR_A_IN1 = 5;');
    expect(code).toContain('const int MOTOR_A_EN = 9;');
    expect(squash(code)).toContain('digitalWrite(MOTOR_A_IN1, HIGH); // motor A forward digitalWrite(MOTOR_A_IN2, LOW); analogWrite(MOTOR_A_EN, 200);');
    expect(squash(code)).toContain('analogWrite(MOTOR_A_EN, 0);');
    expect(code).toContain('pinMode(MOTOR_A_EN, OUTPUT);');
  });

  it('"stop this script" leaves loop() early; new sensor parts get names', () => {
    const { code } = generate(program((b) => [
      b.setup('2', 'PIR motion sensor'), b.setup('A1', 'thermistor'), b.setup('7', 'pump / relay'),
      b.forever([b.if(b.op('operator_equals', b.dread('2'), b.num(0)), [b.stop('this script')]), b.write('7', 'HIGH')]),
    ]));
    expect(code).toContain('const int PIR = 2;');
    expect(code).toContain('const int THERMISTOR = A1;');
    expect(code).toContain('const int PUMP = 7;');
    expect(code).toContain('return;');
    expect(code).toContain('// THERMISTOR: thermistor, an analog sensor (no pinMode needed)');
  });
});

// The robotics lesson projects (built by starters/build-robotics.mjs): their C++ is
// generated from the saved project, and with ARDUINO_CLI set it must compile.
describe('robotics lesson projects', async () => {
  const { unzipSync, strFromU8 } = await import('fflate');
  const { blocksFromSb3 } = await import('../src/runtime/arduino/cpp.js');
  // Fundamental Robotics (sessions 42–51) and Intermediate Robotics (the 36-week course).
  // Stage 1A: the lessons that run on the board alone (the AI and weather ones need the laptop).
  for (const [course, pattern, count] of [['robotics', /^(r\d|s51)/, 9], ['advanced', /^(bridge|week)-/, 39],
    ['stage-1a', /^(push-button|colour-mixer|buzzer-piano|knob-dimmer|waving-robot|animatronic-face|railway-crossing)$/, 7],
    ['stage-1b', /^(plant-alarm|smart-dustbin|motor-driver|robot-car|robot-dance|line-follower|obstacle-car)$/, 7]]) {
    const dir = new URL(`../../gui/static/lessons/${course}/`, import.meta.url);
    const slugs = fs.existsSync(dir) ? fs.readdirSync(dir).filter((d) => pattern.test(d)) : [];
    it(`${course}: all lesson pages are built`, () => expect(slugs.length).toBe(count));
    for (const slug of slugs) {
      for (const file of ['project.sb3', 'fix-the-bug.sb3']) {
        const url = new URL(`${slug}/${file}`, dir);
        if (!fs.existsSync(url)) continue;
        it(`${course}/${slug}/${file} becomes Arduino C++ with no Studio-only blocks`, () => {
          const json = JSON.parse(strFromU8(unzipSync(fs.readFileSync(url))['project.json']));
          const sprite = json.targets.find((t) => !t.isStage);
          const { code, unsupported } = generate(blocksFromSb3(sprite.blocks));
          expect(unsupported).toEqual([]);
          expect(code).toContain('void setup()');
          expect(code).toMatch(/void loop\(\) \{\n  \S/); // the loop has code
        });
      }
    }
  }
});
