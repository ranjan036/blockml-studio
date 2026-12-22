// The CODE AI toolkit for the Raspberry Pi (pi/codeai): the set-up check, and the Uno's
// friendly errors, with the simulated Uno (real firmware) and the practice photos.
import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { runPiProgram, PI_PYTHON } from './pi-run.mjs';

const ready = spawnSync(PI_PYTHON, ['-c', 'import gpiozero, serial, flask, cv2, sklearn'], { encoding: 'utf8' }).status === 0;

describe.skipIf(!ready)('CODE AI toolkit', () => {
  it('python -m codeai checks the libraries, models, camera and Uno', async () => {
    const r = await runPiProgram('import runpy\nrunpy.run_module("codeai", run_name="__main__")\n', { uno: true, camera: ['astronauts.jpg'] });
    expect(r.code, r.out + r.err).toBe(0);
    for (const re of [/\[ {2}ok {2}\] cv2 4\.\d+/, /\[ {2}ok {2}\] face model: loads and runs/, /\[ {2}ok {2}\] object model: loads and runs/,
      /\[ {2}ok {2}\] image features model: loads and runs/, /\[ {2}ok {2}\] camera: practice photos, 640x480/,
      /\[ {2}ok {2}\] Arduino Uno: socket:\/\/127\.0\.0\.1:\d+, CODE AI firmware 3/, /All set: happy making!/]) expect(r.out).toMatch(re);
  }, 60000);

  it('the Uno explains wrong pins in words a student can act on', async () => {
    const r = await runPiProgram(`from codeai import Uno, UnoError
uno = Uno()
for call in (lambda: uno.digital_write(1, 1), lambda: uno.analog_read(7), lambda: uno.servo("B2", 90), lambda: uno.digital_write(20, 1)):
    try:
        call()
    except UnoError as e:
        print("UnoError:", e)
print("A5 reads", uno.analog_read("a5"))
`, { uno: { analog: { 19: 777 } } });
    expect(r.code, r.err).toBe(0);
    expect(r.out).toMatch(/UnoError: Pins 0 and 1 carry the USB messages: use pins 2-13 or A0-A5\n/);
    expect(r.out).toMatch(/UnoError: analog_read needs an analog pin: 'A0'-'A5'\n/);
    expect(r.out).toMatch(/UnoError: Unknown pin 'B2': use 2-13 or 'A0'-'A5'\n/);
    expect(r.out).toMatch(/UnoError: There is no pin 20 on the Uno/);
    expect(r.out).toMatch(/A5 reads 777\n/);
  }, 60000);

  it('says what to do when no Uno answers', async () => {
    const r = await runPiProgram('from codeai import Uno\nUno(port="socket://127.0.0.1:9", timeout=0.5)\n');
    expect(r.code).not.toBe(0);
    expect(r.err).toMatch(/UnoError: Could not open socket:\/\/127\.0\.0\.1:9: .*Is another program/);
  }, 60000);
});
