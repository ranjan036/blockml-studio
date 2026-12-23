// The simulated Uno (real CODE AI firmware in avr8js) on a TCP port, so Python programs can
// talk to it with pyserial (CODEAI_UNO=socket://127.0.0.1:<port>), as they would to a real
// board on USB. Node only (the Raspberry Pi lesson tests).
//
// A second port takes control lines, one JSON object per line, and answers each with the
// board's state: {"analog":[14,600]} (A0 reads 600), {"input":[2,0]}, {"cm":25} (the HC-SR04
// on `ultrasonic` pins), {} (just the state). State = {levels:[20 booleans], pulses:{pin:µs}}.
import net from 'node:net';
import fs from 'node:fs';
import { SimUno } from './uno.mjs';

const HEX = fs.readFileSync(new URL('../../firmware/codeai-board.hex', import.meta.url), 'utf8');

export async function startUnoServer({ ultrasonic = [7, 8], analog = {}, dht = null } = {}) {
  const parts = { cm: 50, analog: { ...analog }, inputs: {} };
  let uno = null;
  let client = null;
  let timer = null;
  let eeprom = null;

  function boot() {
    uno = new SimUno(HEX, { eeprom });
    eeprom = uno.eeprom;
    for (const [pin, v] of Object.entries(parts.analog)) uno.setAnalog(Number(pin), v);
    for (const [pin, high] of Object.entries(parts.inputs)) uno.setInput(Number(pin), high);
    uno.addUltrasonic(ultrasonic[0], ultrasonic[1], () => parts.cm);
    if (dht) uno.addDHT11(dht.pin, () => dht); // {pin, temp, hum}: a DHT11
  }

  // Run the board about as fast as real time and pass its serial output on.
  function start() {
    let last = Date.now();
    timer = setInterval(() => {
      const now = Date.now();
      uno.run(Math.min(50, Math.max(1, now - last)));
      last = now;
      if (uno.serialOut && client) {
        client.write(uno.serialOut, 'latin1');
        uno.serialOut = '';
      }
    }, 2);
  }

  const serial = net.createServer((socket) => {
    if (client) client.destroy();
    client = socket;
    clearInterval(timer);
    boot(); // opening the port restarts an Uno
    start();
    socket.on('data', (d) => uno.write(d.toString('latin1')));
    socket.on('close', () => { if (client === socket) client = null; });
    socket.on('error', () => {});
  });

  const state = () => {
    const pulses = {};
    for (let pin = 2; pin < 20; pin++) {
      const p = uno ? uno.lastPulse(pin) : null;
      if (p !== null && p > 400 && p < 2600) pulses[pin] = Math.round(p); // a servo pulse
    }
    return { levels: uno ? uno.levels.slice() : [], pulses };
  };

  const control = net.createServer((socket) => {
    let buf = '';
    socket.on('data', (d) => {
      buf += d.toString();
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl);
        buf = buf.slice(nl + 1);
        const msg = line.trim() ? JSON.parse(line) : {};
        if (msg.analog) { parts.analog[msg.analog[0]] = msg.analog[1]; uno?.setAnalog(msg.analog[0], msg.analog[1]); }
        if (msg.input) { parts.inputs[msg.input[0]] = !!msg.input[1]; uno?.setInput(msg.input[0], !!msg.input[1]); }
        if (msg.cm !== undefined) parts.cm = msg.cm;
        socket.write(JSON.stringify(state()) + '\n');
      }
    });
    socket.on('error', () => {});
  });

  const listen = (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
  const port = await listen(serial);
  const controlPort = await listen(control);
  return {
    port, controlPort, parts, state,
    get uno() { return uno; },
    close() {
      clearInterval(timer);
      client?.destroy();
      serial.close();
      control.close();
    },
  };
}
