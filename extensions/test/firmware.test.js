// The CODE AI board firmware, running in a simulated Uno (avr8js) with software parts.
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import { SimUno } from './sim/uno.mjs';

const HEX = fs.readFileSync(new URL('../firmware/codeai-board.hex', import.meta.url), 'utf8');

function boot() {
  const uno = new SimUno(HEX);
  uno.run(30);
  return uno;
}

describe('CODE AI board firmware', () => {
  let uno;
  beforeAll(() => { uno = boot(); });

  it('says hello when it starts, and which firmware it is', () => {
    expect(uno.serialOut).toContain('CODEAI 6 ready');
    uno.serialOut = '';
    expect(uno.ask('1 V')).toBe('1 CODEAI 6');
  });

  it('turns an LED on and off (Robotics 1: Blink)', () => {
    expect(uno.ask('2 P 8 1')).toBe('2 ok');
    expect(uno.ask('3 D 8 1')).toBe('3 ok');
    expect(uno.levels[8]).toBe(true);
    expect(uno.ask('4 D 8 0')).toBe('4 ok');
    expect(uno.levels[8]).toBe(false);
  });

  it('runs a traffic light on three pins (Robotics 2)', () => {
    for (const [id, pin] of [[5, 10], [6, 9], [7, 8]]) uno.ask(`${id} D ${pin} 0`);
    uno.ask('8 D 8 1');
    expect([uno.levels[10], uno.levels[9], uno.levels[8]]).toEqual([false, false, true]);
    uno.ask('9 D 8 0');
    uno.ask('10 D 9 1');
    expect([uno.levels[10], uno.levels[9], uno.levels[8]]).toEqual([false, true, false]);
    uno.ask('11 D 9 0');
  });

  it('fades with PWM: the duty cycle follows the value (analogWrite)', () => {
    expect(uno.ask('12 W 9 64')).toBe('12 ok');
    const start = uno.history[9].length;
    uno.run(20);
    const h = uno.history[9].slice(start);
    let high = 0, total = 0;
    for (let i = 1; i < h.length; i++) {
      const d = h[i].t - h[i - 1].t;
      total += d;
      if (h[i - 1].high) high += d;
    }
    expect(high / total).toBeGreaterThan(0.2);
    expect(high / total).toBeLessThan(0.3);
    uno.ask('13 W 9 0');
  });

  it('reads a flame sensor with digitalRead (Robotics 3)', () => {
    uno.setInput(2, true);
    expect(uno.ask('14 R 2')).toBe('14 1');
    uno.setInput(2, false); // most flame modules: LOW = flame seen
    expect(uno.ask('15 R 2')).toBe('15 0');
  });

  it('moves a servo to 0, 90 and 180 degrees (Robotics 4)', () => {
    for (const [angle, us] of [[0, 544], [90, 1472], [180, 2400]]) {
      uno.history[9] = [];
      expect(uno.ask(`16 S 9 ${angle}`)).toBe('16 ok');
      uno.run(70); // the first pulse comes ~50 ms after the servo is attached
      expect(Math.abs(uno.lastPulse(9) - us)).toBeLessThan(20);
    }
  });

  it('PWM works again on pin 9 after a servo used it (a motor speed pin after a servo)', () => {
    expect(uno.ask('40 W 9 200')).toBe('40 ok'); // the servo test left a servo on pin 9
    uno.history[9] = [];
    uno.run(60);
    const h = uno.history[9].slice(-41);
    let high = 0, total = 0;
    for (let i = 1; i < h.length; i++) { const d = h[i].t - h[i - 1].t; total += d; if (h[i - 1].high) high += d; }
    expect(Math.abs(high / total - 200 / 255)).toBeLessThan(0.03);
    uno.ask('41 W 9 0');
  });

  it('measures distance with an HC-SR04 (Robotics 5)', () => {
    let cm = 25;
    uno.addUltrasonic(7, 6, () => cm);
    const d = Number(uno.ask('17 U 7 6').split(' ')[1]);
    expect(Math.abs(d - 25)).toBeLessThan(0.5);
    cm = 8;
    expect(Math.abs(Number(uno.ask('18 U 7 6').split(' ')[1]) - 8)).toBeLessThan(0.5);
    cm = 0; // nothing in front
    expect(uno.ask('19 U 7 6', 300)).toBe('19 0.0');
  });

  it('reads an LDR on A0 with analogRead (Robotics 7)', () => {
    uno.setAnalog(14, 300);
    expect(Math.abs(Number(uno.ask('20 A 14').split(' ')[1]) - 300)).toBeLessThanOrEqual(2);
    uno.setAnalog(14, 900);
    expect(Math.abs(Number(uno.ask('21 A 14').split(' ')[1]) - 900)).toBeLessThanOrEqual(2);
  });

  it('plays a tone on a buzzer and stops it (tone / noTone)', () => {
    expect(uno.ask('30 T 8 1000')).toBe('30 ok');
    const start = uno.history[8].length;
    uno.run(50);
    const h = uno.history[8].slice(start);
    const rises = h.filter((e) => e.high).length;
    expect(rises).toBeGreaterThan(45); // 1000 Hz for 50 ms ≈ 50 cycles
    expect(rises).toBeLessThan(55);
    expect(uno.ask('31 T 8 0')).toBe('31 ok');
    const after = uno.history[8].length;
    uno.run(20);
    expect(uno.history[8].length - after).toBeLessThanOrEqual(1);
  });

  it('turns every output off when the project stops', () => {
    uno.ask('22 D 8 1');
    uno.ask('23 D 10 1');
    expect(uno.ask('24 Z')).toBe('24 ok');
    expect(uno.levels[8] || uno.levels[10]).toBe(false);
  });

  it('refuses the USB pins and unknown commands', () => {
    expect(uno.ask('25 D 1 1')).toBe('25 err pin');
    expect(uno.ask('26 A 3')).toBe('26 err pin');
    expect(uno.ask('27 J 3')).toBe('27 err command');
  });

  it('the guard switches every output off when messages stop (firmware 4, Stage 4B robots)', () => {
    const u = boot();
    u.serialOut = '';
    u.ask('1 W 11 200');
    u.ask('2 D 6 1');
    expect(u.levels[6]).toBe(true);
    expect(u.ask('3 G 300')).toBe('3 ok');
    u.run(200);
    u.ask('4 D 6 1'); // any message keeps it going
    u.run(200);
    expect(u.levels[6]).toBe(true);
    expect(u.serialOut).not.toContain('guard');
    u.run(250); // 450 ms since the last message
    expect(u.levels[6]).toBe(false);
    expect(u.serialOut).toContain('CODEAI guard: no message for 300 ms, all outputs off');
    u.serialOut = '';
    u.run(1000);
    expect(u.serialOut).toBe(''); // it says so once
    expect(u.ask('5 D 6 1')).toBe('5 ok'); // the next message works again
    expect(u.ask('6 G 0')).toBe('6 ok');
    u.run(1000);
    expect(u.levels[6]).toBe(true); // guard off
  });

  it('reads a DHT11 (firmware 5): temperature and humidity from one reading, kept for 1 s', () => {
    const u = boot();
    let reading = { temp: 27, hum: 61 };
    const dht = u.addDHT11(4, () => reading);
    expect(u.ask('1 H 4 0', 300)).toBe('1 27.0');
    expect(u.ask('2 H 4 1', 300)).toBe('2 61.0');
    expect(dht.reads).toBe(1); // the second answer came from the same reading
    reading = { temp: 34, hum: 80 };
    expect(u.ask('3 H 4 0', 300)).toBe('3 27.0'); // less than 1 s later: still the last reading
    u.run(1000);
    expect(u.ask('4 H 4 0', 300)).toBe('4 34.0');
    expect(u.ask('5 H 4 1', 300)).toBe('5 80.0');
    reading = { temp: -5, hum: 30 };
    u.run(1000);
    expect(u.ask('6 H 4 0', 300)).toBe('6 -5.0');
  });

  it('answers 0 when no DHT11 is wired to the pin, and keeps working', () => {
    const u = boot();
    u.setInput(5, true);
    expect(u.ask('1 H 5 0', 300)).toBe('1 0.0');
    expect(u.ask('2 H 5 1', 300)).toBe('2 0.0');
    expect(u.ask('3 D 8 1')).toBe('3 ok');
    expect(u.levels[8]).toBe(true);
  });

  it('counts wheel-encoder pulses on any pin (firmware 6), while it is busy too', () => {
    const u = boot();
    const pulses = (pin, n) => { for (let i = 0; i < n; i++) { u.setInput(pin, true); u.run(1); u.setInput(pin, false); u.run(1); } };
    expect(u.ask('1 C 2 0')).toBe('1 0');
    expect(u.ask('2 C 8 0')).toBe('2 0');
    expect(u.ask('3 C 16 0')).toBe('3 0');
    pulses(2, 7);
    pulses(8, 3);
    pulses(16, 5);
    expect(u.ask('4 C 2 0')).toBe('4 7');
    expect(u.ask('5 C 8 1')).toBe('5 3');   // 1: answer, then start again from 0
    expect(u.ask('6 C 8 0')).toBe('6 0');
    expect(u.ask('7 C 16 0')).toBe('7 5');
    // pulses that come while the board waits for an HC-SR04 echo still count
    u.write('8 U 9 10\n');
    pulses(2, 10);
    u.run(40);
    expect(u.ask('9 C 2 0')).toBe('9 17');
    expect(u.ask('10 C 12 0')).toBe('10 0');
    expect(u.ask('11 C 13 0')).toMatch(/err counters/); // four pins at most
  });

  it('reads all six analog pins in one message (firmware 6): a line-sensor array', () => {
    const u = boot();
    [100, 200, 900, 300, 50, 1023].forEach((v, i) => u.setAnalog(14 + i, v));
    const values = u.ask('1 L').split(' ').slice(1).map(Number);
    expect(values).toHaveLength(6);
    [100, 200, 900, 300, 50, 1023].forEach((v, i) => expect(Math.abs(values[i] - v)).toBeLessThanOrEqual(1));
  });
});
