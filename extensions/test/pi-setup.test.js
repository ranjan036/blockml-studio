// The Raspberry Pi set-up script (gui/static/pi/setup.sh, made by build-stage3a.mjs from
// pi/setup.sh), run in bash with pretend system commands (sudo, apt-get, dpkg, python3) and a
// local copy of the site: it downloads every toolkit file, checks its SHA-256, makes
// "import codeai" work, skips files it already has, and refuses a damaged download or an old OS.
// Also get_codeai.py, the toolkit on a laptop for the virtual car.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { PI_PYTHON } from './pi-run.mjs';

const SITE = path.resolve('..', 'gui', 'static', 'pi');
const hasBash = spawnSync('bash', ['-c', 'command -v curl && command -v sha256sum'], { encoding: 'utf8' }).status === 0;

let server;
let port;
let damaged = null; // a file the server sends wrongly
const stubs = fs.mkdtempSync(path.join(os.tmpdir(), 'codeai-stubs-'));
const stub = (name, body) => fs.writeFileSync(path.join(stubs, name), `#!/bin/bash\n${body}\n`, { mode: 0o755 });
const slash = (p) => p.split(path.sep).join('/');

function osRelease(version) {
  const f = path.join(stubs, `os-release-${version}`);
  fs.writeFileSync(f, `PRETTY_NAME="Debian GNU/Linux ${version}"\nVERSION_ID="${version}"\n`);
  return slash(f);
}

function runSetup(home, { version = 13 } = {}) {
  return new Promise((resolve) => {
    const env = {
      ...process.env, HOME: slash(home), CODEAI_SITE: `http://127.0.0.1:${port}`, CODEAI_OS_RELEASE: osRelease(version),
      PATH: `${stubs}${path.delimiter}${process.env.PATH}`, USER_SITE: slash(path.join(home, 'site')),
    };
    const child = spawn('bash', [slash(path.join(SITE, 'setup.sh'))], { env });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('close', (code) => resolve({ code, out }));
  });
}

beforeAll(async () => {
  if (!fs.existsSync(path.join(SITE, 'setup.sh'))) spawnSync('node', ['starters/build-stage3a.mjs'], { stdio: 'inherit' });
  stub('sudo', 'exec "$@"');
  stub('apt-get', 'echo "apt-get $*"');
  stub('dpkg', 'echo arm64');
  stub('getent', 'exit 0');
  stub('id', 'if [ "$1" = "-un" ]; then echo pi; else echo "pi adm dialout video"; fi'); // not yet in gpio
  stub('usermod', 'echo "usermod $*"');
  stub('python3', 'if [ "$1" = "-c" ]; then echo "$USER_SITE"; else echo "CHECK RAN: $*"; fi');
  server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const file = path.join(SITE, rel);
    if (!file.startsWith(SITE) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    let data = fs.readFileSync(file);
    if (rel === damaged) data = Buffer.concat([data, Buffer.from('x')]);
    res.writeHead(200);
    res.end(data);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  port = server.address().port;
});
afterAll(() => server?.close());

describe.skipIf(!hasBash)('Raspberry Pi set-up script', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'codeai-home-'));
  const files = fs.readFileSync(path.join(SITE, 'setup.sh'), 'utf8').match(/^download \S+ [0-9a-f]{64}$/gm) || [];

  it('lists every toolkit file with its checksum', () => {
    const names = files.map((l) => l.split(' ')[1]);
    expect(names).toEqual(expect.arrayContaining(['lib/codeai/__init__.py', 'lib/codeai/uno.py', 'lib/codeai/vision.py',
      'models/face_detection_yunet_2023mar.onnx', 'models/object_detection_nanodet_2022nov.onnx', 'models/mobilenetv2-features.onnx',
      'models/imagenet-labels.txt', 'photos/astronauts.jpg']));
  });

  it('installs the toolkit, models and photos, and makes "import codeai" work', async () => {
    const r = await runSetup(home);
    expect(r.code, r.out).toBe(0);
    expect(r.out).toMatch(/apt-get install -y python3-opencv python3-picamera2 python3-gpiozero/);
    expect(r.out).toMatch(/usermod -aG gpio pi\nAdded pi to gpio/);
    expect(r.out).not.toMatch(/usermod -aG dialout/);
    for (const line of files) {
      const [, name] = line.split(' ');
      expect(fs.readFileSync(path.join(home, 'codeai', name)), name).toEqual(fs.readFileSync(path.join(SITE, name)));
    }
    // (Git Bash on Windows writes $HOME as /tmp/...; on the Pi it is /home/<user>)
    expect(fs.readFileSync(path.join(home, 'site', 'codeai.pth'), 'utf8').trim()).toMatch(new RegExp(`${path.basename(home)}/codeai/lib$`));
    expect(fs.existsSync(path.join(home, 'codeai', 'projects'))).toBe(true);
    expect(r.out).toMatch(/CHECK RAN: -m codeai/);
  }, 60000);

  it('skips files it already has when run again', async () => {
    const r = await runSetup(home);
    expect(r.code, r.out).toBe(0);
    expect(r.out).not.toMatch(/^ {2}lib\/codeai\//m);
  }, 60000);

  it('stops when a download is damaged, and keeps no broken file', async () => {
    const fresh = fs.mkdtempSync(path.join(os.tmpdir(), 'codeai-home-'));
    damaged = 'lib/codeai/uno.py';
    try {
      const r = await runSetup(fresh);
      expect(r.code).not.toBe(0);
      expect(r.out).toMatch(/STOP: lib\/codeai\/uno\.py did not download correctly/);
      expect(fs.existsSync(path.join(fresh, 'codeai', 'lib', 'codeai', 'uno.py'))).toBe(false);
    } finally {
      damaged = null;
    }
  }, 60000);

  it('refuses an older Raspberry Pi OS (Bookworm)', async () => {
    const r = await runSetup(fs.mkdtempSync(path.join(os.tmpdir(), 'codeai-home-')), { version: 12 });
    expect(r.code).not.toBe(0);
    expect(r.out).toMatch(/STOP: This card has Debian GNU\/Linux 12\. CODE AI needs Raspberry Pi OS \(64-bit\) based on Debian 13/);
    expect(r.out).not.toMatch(/apt-get/);
  }, 60000);
});

const hasCv = spawnSync(PI_PYTHON, ['-c', 'import cv2, numpy'], { encoding: 'utf8' }).status === 0;

describe.skipIf(!hasCv)('get_codeai.py (the toolkit on a laptop, for the virtual car)', () => {
  const getter = (dir) => new Promise((resolve) => {
    fs.copyFileSync(path.join(SITE, 'get_codeai.py'), path.join(dir, 'get_codeai.py'));
    const env = { ...process.env, CODEAI_SITE: `http://127.0.0.1:${port}`, CODEAI_HOME: dir, PYTHONIOENCODING: 'utf-8' };
    const child = spawn(PI_PYTHON, ['get_codeai.py'], { cwd: dir, env });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('close', (code) => resolve({ code, out }));
  });

  it('downloads every toolkit Python file, checked, and the virtual car runs', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codeai-laptop-'));
    const r = await getter(dir);
    r.out = r.out.replace(/\r\n/g, '\n');
    expect(r.code, r.out).toBe(0);
    for (const f of fs.readdirSync(path.join(SITE, 'lib', 'codeai'))) {
      expect(fs.readFileSync(path.join(dir, 'codeai', f)), f).toEqual(fs.readFileSync(path.join(SITE, 'lib', 'codeai', f)));
    }
    expect(r.out).toMatch(/got car\.py\n/);
    expect(r.out).toMatch(/The virtual car is ready: <Car left \+0% right \+0%> - distance ahead \d+ cm/);
  }, 60000);

  it('stops on a damaged download', async () => {
    damaged = 'lib/codeai/sim.py';
    try {
      const r = await getter(fs.mkdtempSync(path.join(os.tmpdir(), 'codeai-laptop-')));
      expect(r.code).not.toBe(0);
      expect(r.out).toMatch(/sim\.py did not download correctly/);
    } finally {
      damaged = null;
    }
  }, 60000);
});
