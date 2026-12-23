// The CODE AI toolkit for the Raspberry Pi (pi/codeai): the set-up check, and the Uno's
// friendly errors, with the simulated Uno (real firmware) and the practice photos; the Car and
// its guard (firmware 4); the virtual world (pi/codeai/sim.py).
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
      /\[ {2}ok {2}\] Arduino Uno: socket:\/\/127\.0\.0\.1:\d+, CODE AI firmware 5/, /All set: happy making!/]) expect(r.out).toMatch(re);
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

  it('reads a DHT11 through the Uno (firmware 5): temperature and humidity', async () => {
    const r = await runPiProgram('from codeai import Uno\nuno = Uno()\nprint("DHT11", uno.dht(4))\n', { uno: { dht: { pin: 4, temp: 29, hum: 64 } } });
    expect(r.code, r.err).toBe(0);
    expect(r.out).toMatch(/DHT11 \(29\.0, 64\.0\)/);
  }, 60000);

  it('says what to do when no Uno answers', async () => {
    const r = await runPiProgram('from codeai import Uno\nUno(port="socket://127.0.0.1:9", timeout=0.5)\n');
    expect(r.code).not.toBe(0);
    expect(r.err).toMatch(/UnoError: Could not open socket:\/\/127\.0\.0\.1:9: .*Is another program/);
  }, 60000);

  it('the Car sets the Uno guard: a frozen program stops the motors, car.wait does not', async () => {
    const r = await runPiProgram(`import time
from codeai import Uno, Car
car = Car(Uno(), guard=0.3)
print(car)
car.forward(60)
print(car)
car.wait(0.8)                     # keeps talking to the Uno: no trip
print("after wait:", [m for m in car.uno.messages if "guard" in m])
time.sleep(0.8)                   # a freeze: the guard trips
car.keep_alive()
print("after freeze:", [m for m in car.uno.messages if "guard" in m])
car.drive(150, -150)
print(car)
`, { uno: { ultrasonic: [9, 10] } });
    expect(r.code, r.out + r.err).toBe(0);
    expect(r.out).toMatch(/<Car left \+0% right \+0%>\n<Car left \+60% right \+60%>\n/);
    expect(r.out).toMatch(/after wait: \[\]\n/);
    expect(r.out).toMatch(/after freeze: \['CODEAI guard: no message for 300 ms, all outputs off'\]/);
    expect(r.out).toMatch(/<Car left \+100% right -100%>/);
  }, 60000);

  it('the virtual world: the car drives, bumps, sees through its camera, and faults can be injected', async () => {
    const r = await runPiProgram(`from codeai import Uno, Car, Camera
car = Car(Uno("virtual:room"))
camera = Camera(320, 240)
frame = camera.read()
print("frame", frame.shape, "distance", round(car.distance_cm()))
car.forward(60)
car.wait(12)                      # straight ahead is box 2: a bump
car.stop()
print("dark", camera.read().mean() < 40)
`, { speed: 3, env: { CODEAI_SIM_FAULT: 'camera-dark', CODEAI_SIM_FAULT_AT: '6' } });
    expect(r.code, r.out + r.err).toBe(0);
    expect(r.out).toMatch(/frame \(240, 320, 3\) distance 1[01]\d\n/);
    expect(r.out).toMatch(/VIRTUAL: bump! The car hit box 2 after \d+\.\d s/);
    expect(r.out).toMatch(/dark True/);
    expect(r.out).toMatch(/VIRTUAL: the car drove [01]\.\d\d m in 1\d\.\d s, 1 bump\b/);
  }, 60000);
});
