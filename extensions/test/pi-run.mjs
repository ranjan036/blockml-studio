// Runs a Raspberry Pi lesson program in real CPython with pretend hardware (test/pi/run_program.py):
// gpiozero mock pins, the simulated Uno on TCP (real firmware), practice photos for the camera,
// the real OpenCV models. Python comes from PI_PYTHON, else extensions/.venv-pi (made with
// pi/requirements-test.txt), else "python".
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startUnoServer } from './sim/uno-tcp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VENV = path.join(ROOT, '.venv-pi', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
export const PI_PYTHON = process.env.PI_PYTHON || (fs.existsSync(VENV) ? VENV : 'python');
export const PHOTOS = path.join(ROOT, 'pi', 'photos');

const freePort = () => new Promise((resolve) => {
  const s = net.createServer();
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});

/**
 * → { out, err, code }. Options: files {name: text}, setup, driver (python code, see
 * run_program.py), speed, uno (true or startUnoServer options), camera [photo names in
 * pi/photos], cameraLimit, web (true: a free port for Flask), inputs (answers to input()),
 * timeout (ms), photos {path: practice photo name} (copied next to the program), sim (a virtual
 * world name: CODEAI_SIM), env {extra environment variables}.
 * File contents may be text or Buffers.
 */
export async function runPiProgram(code, { files = {}, photos = {}, setup = '', driver = '', inputs = [], speed = 1, uno = false, camera = null, cameraLimit = 0, web = false, sim = null, env: extraEnv = {}, timeout = 30000 } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codeai-pi-'));
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), text);
  }
  for (const [name, photo] of Object.entries(photos)) { // {"dataset/fruit/001.jpg": "fruit-bowl.jpg"}
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.copyFileSync(path.join(PHOTOS, photo), path.join(dir, name));
  }
  fs.writeFileSync(path.join(dir, 'main.py'), code);
  fs.writeFileSync(path.join(dir, 'spec.json'), JSON.stringify({ setup, driver, speed, inputs }));
  const env = {
    ...process.env, PYTHONPATH: path.join(ROOT, 'pi'), CODEAI_MODELS: path.join(ROOT, 'pi', 'models'),
    CODEAI_NO_WINDOW: '1', CODEAI_HOME: dir, MPLBACKEND: 'Agg', PYTHONIOENCODING: 'utf-8', PYTHONUNBUFFERED: '1',
  };
  let board = null;
  if (uno) {
    board = await startUnoServer(uno === true ? {} : uno);
    env.CODEAI_UNO = `socket://127.0.0.1:${board.port}`;
    env.CODEAI_UNO_CONTROL = String(board.controlPort);
    // The simulated board runs slower when many tests share the CPU, and a sped-up clock shrinks
    // the real wait too: give it 15 real seconds to start (5 for each answer).
    env.CODEAI_UNO_TIMEOUT = String(15 * speed);
  }
  if (camera) {
    env.CODEAI_CAMERA_FILES = camera.map((p) => path.join(PHOTOS, p)).join(path.delimiter);
    env.CODEAI_CAMERA_LIMIT = String(cameraLimit);
  }
  if (web) env.CODEAI_WEB_PORT = String(await freePort());
  if (sim) env.CODEAI_SIM = sim; // the virtual world (pi/codeai/sim.py): Uno() and Camera() use it
  Object.assign(env, extraEnv);
  try {
    return await new Promise((resolve) => {
      const child = spawn(PI_PYTHON, [path.join(ROOT, 'test', 'pi', 'run_program.py'), 'main.py', 'spec.json'], { cwd: dir, env });
      let out = '';
      let err = '';
      child.stdout.on('data', (d) => { out += d; });
      child.stderr.on('data', (d) => { err += d; });
      const timer = setTimeout(() => { err += `\n[timed out after ${timeout} ms]`; child.kill(); }, timeout);
      child.on('close', (c) => {
        clearTimeout(timer);
        resolve({ out: out.replace(/\r\n/g, '\n'), err: err.replace(/\r\n/g, '\n'), code: c, dir });
      });
    });
  } finally {
    board?.close();
  }
}

/** A lesson's 🐞 version: its code with bug.change applied (the "right" text must appear once). */
export function bugCode(lesson) {
  const [right, wrong] = lesson.bug.change;
  if (lesson.code.split(right).length !== 2) throw new Error(`${lesson.slug}: the bug's "right" text must appear exactly once`);
  return lesson.code.replace(right, wrong);
}
