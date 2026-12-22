// Builds CODE AI Level 4, Stage 4A (Class 11 by default) into ../gui/static/lessons/stage-4a/
// (published at /lessons/stage-4a/): the Raspberry Pi with Python, gpiozero, the Uno as a
// helper board, a web dashboard, and AI on the device with the camera. The lessons are data in
// pi-lessons-4a.mjs; test/pi-lessons.test.js runs every program with pretend hardware.
//
// It also publishes the CODE AI toolkit for the Pi at /pi/ (../gui/static/pi/): the Python
// package (pi/codeai), the AI models (pi/models), practice photos (pi/photos), and setup.sh,
// which downloads them all with SHA-256 checks:
//   curl -sSL https://studio.blockml.codeai.ltd/pi/setup.sh | bash
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { piPage, roboticsIndexPage } from './lesson-pages.mjs';
import { saveAnswers } from './teacher-answers.mjs';
import { MEET_PI, GPIO, TEAM, VISION, CAPSTONE_4A } from './pi-lessons-4a.mjs';

const OUT = path.join('..', 'gui', 'static', 'lessons', 'stage-4a');
const PI_OUT = path.join('..', 'gui', 'static', 'pi');
const FOOTER = 'Part of CODE AI Level 4, Stage 4A, with the CODE AI toolkit for the Raspberry Pi. <a href="../">Stage 4A</a> · <a href="../../">All lessons</a>';
const FILES = { 'set-up-pi': 'hello.py', terminal: 'pi_report.py', 'files-and-logs': 'temp_logger.py', 'power-on': 'device.py', 'teach-the-pi': 'train.py', 'smart-device': 'smart_device.py' };
const fileOf = (slug) => FILES[slug] || `${slug.replace(/-/g, '_')}.py`;

function write(dir, file, content) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, file), content);
}
const bugCode = (l) => {
  const [right, wrong] = l.bug.change;
  if (l.code.split(right).length !== 2) throw new Error(`${l.slug}: the bug's "right" text must appear exactly once`);
  return l.code.replace(right, wrong);
};

// ---- the toolkit at /pi/ ------------------------------------------------------------------------
// Files are written only when they change and old ones removed afterwards, so a rebuild
// (the tests run one) never leaves the folder half-empty for someone downloading from it.
const toolkit = [];
const kept = new Set(['setup.sh', 'get_codeai.py']);
const same = (file, data) => fs.existsSync(file) && fs.readFileSync(file).equals(Buffer.from(data));
const writeIfChanged = (rel, data) => {
  kept.add(rel);
  const file = path.join(PI_OUT, rel);
  if (!same(file, data)) write(path.dirname(file), path.basename(file), data);
};
const publish = (from, to) => {
  const data = fs.readFileSync(from);
  writeIfChanged(to, data);
  toolkit.push([to, crypto.createHash('sha256').update(data).digest('hex')]);
};
const PI_SRC = path.join('pi');
for (const f of fs.readdirSync(path.join(PI_SRC, 'codeai')).filter((f) => f.endsWith('.py')).sort()) publish(path.join(PI_SRC, 'codeai', f), `lib/codeai/${f}`);
for (const dir of ['models', 'photos']) {
  for (const f of fs.readdirSync(path.join(PI_SRC, dir)).sort()) publish(path.join(PI_SRC, dir, f), `${dir}/${f}`);
}
const setup = fs.readFileSync(path.join(PI_SRC, 'setup.sh'), 'utf8');
if (!setup.includes('# FILES (written by build-stage4a.mjs)')) throw new Error('setup.sh lost its FILES marker');
writeIfChanged('setup.sh', setup.replace('# FILES (written by build-stage4a.mjs)', toolkit.map(([f, sum]) => `download ${f} ${sum}`).join('\n')));
// get_codeai.py: the toolkit's Python files on a laptop, for the virtual car (Stage 4B practice at home)
const getter = fs.readFileSync(path.join(PI_SRC, 'get_codeai.py'), 'utf8');
if (!getter.includes('    # FILES (written by build-stage4a.mjs)')) throw new Error('get_codeai.py lost its FILES marker');
writeIfChanged('get_codeai.py', getter.replace('    # FILES (written by build-stage4a.mjs)', toolkit.filter(([f]) => f.startsWith('lib/codeai/')).map(([f, sum]) => `    "${f.slice('lib/codeai/'.length)}": "${sum}",`).join('\n')));
kept.add('get_codeai.py');
for (const f of fs.readdirSync(PI_OUT, { recursive: true })) {
  const rel = f.split(path.sep).join('/');
  if (!kept.has(rel) && fs.statSync(path.join(PI_OUT, f)).isFile()) fs.rmSync(path.join(PI_OUT, f));
}
console.log(`pi: toolkit, ${toolkit.length} files + setup.sh + get_codeai.py`);

// ---- the plan ------------------------------------------------------------------------------------
const MODULES = [
  ['Meet the Raspberry Pi', 'Set up the Pi and the CODE AI toolkit, the Linux terminal, and logs that remember.', MEET_PI],
  ['GPIO with gpiozero', 'LEDs, buttons and events, traffic lights, PWM colour, music, a distance sensor (safely, at 3.3 V), a servo gauge and a motion alarm.', GPIO],
  ['The Pi and the Uno as a team', 'The Uno reads analog sensors and drives servos for the Pi; charts on the Pi, a web dashboard, a remote control with a secret code, and a device that starts by itself.', TEAM],
  ['The camera and AI on the device', 'Photos and timelapse, a colour tracker, a motion camera, face and object finders that run on the Pi, and your own image classifier.', VISION],
  ['Capstone: your smart device', 'A device that sees with AI, acts, remembers, starts by itself and respects privacy, tested honestly.', [CAPSTONE_4A]],
];
let n = 0;
const entries = [];
const cards = [];
for (const [i, [name, , lessons]] of MODULES.entries()) {
  for (const l of lessons) {
    const k = l.sessions || 1;
    const first = n + 1;
    n += k;
    const kicker = `Stage 4A · ${k > 1 ? `Sessions ${first}–${n}` : `Session ${first}`} · Module ${i + 1}: ${name}`;
    (l.plan || []).forEach((p, j) => {
      if (!p.title.startsWith(`Session ${first + j}`)) throw new Error(`${l.slug}: heading "${p.title}" should be Session ${first + j}`);
    });
    const file = fileOf(l.slug);
    const dir = path.join(OUT, l.slug);
    const card = { ...l, kicker, footer: FOOTER, file, sessions: l.plan, bugFile: l.bug ? file.replace(/\.py$/, '_bug.py') : null };
    write(dir, file, l.code);
    if (l.bug) write(dir, card.bugFile, bugCode(l));
    for (const p of l.extraPrograms || []) write(dir, p.file, p.code);
    write(dir, 'index.html', piPage(card));
    console.log('stage-4a:', `${l.slug}/ (${file})`);
    cards.push(card);
    entries.push({ href: `${l.slug}/`, kicker, title: l.title, objective: l.objective });
  }
}
if (n !== 30) throw new Error(`Stage 4A plan has ${n} sessions, expected 30 (+2 for catch-up and the Stage 4A check)`);

const intro = `<section><h2>Stage 4A: 32 sessions, one school year</h2>
<p>Level 4 moves to the <b>Raspberry Pi</b>: a whole Linux computer that runs Python, a web server and AI models, with the Arduino Uno from Levels 1–3 as its helper for analog sensors and servos. Students program the Pi's pins with <b>gpiozero</b>, make the two boards work as a team, serve web pages to phones, and run face, object and their own image models <b>on the device</b>, with no internet and nothing leaving the Pi. It ends with a smart device of their own.</p>
<ul><li><b>Sessions 1–30:</b> the lessons below, in order.</li><li><b>Plus one catch-up session</b> after Module 3 (finish programs, portfolio).</li><li><b>Plus the Stage 4A check</b> before the capstone presentations: wire and program a small device from a description, and explain a privacy choice.</li></ul></section>
<section><h2>Before you start: the CODE AI toolkit</h2><p>Each Pi needs Raspberry Pi OS (64-bit) and, once, this command in its Terminal (the Set Up lesson walks through it):</p>
<pre style="background:#0f172a;color:#e2e8f0;border-radius:10px;padding:12px;overflow:auto;font-size:14px">curl -sSL https://studio.blockml.codeai.ltd/pi/setup.sh | bash</pre>
<p class="small">It installs the Python libraries from Raspberry Pi OS, the <code>codeai</code> toolkit (Uno, camera, face, object and image models), and practice photos into <code>~/codeai</code>. Afterwards everything works offline. <code>python3 -m codeai</code> checks the set-up. The toolkit is free and open source (GPL-3.0); the AI models are from the OpenCV Model Zoo (MIT and Apache-2.0 licences) and run with OpenCV.</p></section>
<section><h2>Kit per pair</h2><ul>
<li><b>Raspberry Pi 5 (4 GB)</b>, or a Raspberry Pi 4 (4 GB), with its official power supply (27 W USB-C for a Pi 5, 15 W for a Pi 4), a case with a fan (or the Pi 5 Active Cooler), and a 32 GB microSD card.</li>
<li><b>Raspberry Pi Camera Module 3</b>, or a USB webcam. A Pi 5 needs the Pi 5 camera cable (22-pin to 15-pin); the Pi 4 uses the cable in the camera's box.</li>
<li>A screen with a micro-HDMI cable, keyboard and mouse; or one laptop per pair using Raspberry Pi Connect.</li>
<li>The <b>Arduino Uno</b> kit from Levels 1–3 (with the CODE AI firmware), and its USB cable.</li>
<li>Parts: breadboard, female-to-male jumper wires, LEDs (red, amber, green) and an RGB LED, 220 Ω, 1 kΩ and 2 kΩ resistors, push buttons, an active and a passive buzzer, an HC-SR04 distance sensor, an SG90 servo, an HC-SR501 PIR sensor, an LDR module, a thermistor module, a 10 kΩ potentiometer.</li></ul>
<p class="small">Everything except the Pi, its power supply, card and camera is already in the Level 1–3 kits.</p></section>`;
fs.writeFileSync(path.join(OUT, 'index.html'), roboticsIndexPage(entries, intro, {
  title: 'Stage 4A', kicker: 'CODE AI Level 4 (Pioneer) · Stage 4A (Class 11)', h1: 'Stage 4A: the Raspberry Pi, and AI on the device',
  objective: '“I can build a device that senses, thinks with AI on the device, acts and starts by itself.” Python on a Raspberry Pi, gpiozero, the Uno as a helper, web pages, and the camera with on-device AI.',
}));
console.log('stage-4a: index.html');

saveAnswers({ id: 'stage-4a', name: 'Stage 4A Raspberry Pi (Level 4)', order: 4.1 }, cards, (c) => `/lessons/stage-4a/${c.slug}/`);
