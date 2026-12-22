// Builds CODE AI Level 4, Stage 4B (Class 12 by default) into ../gui/static/lessons/stage-4b/
// (published at /lessons/stage-4b/): systems design, an autonomous robot car (Raspberry Pi with
// camera + Uno with firmware 4), and safety testing, ending with a competition or ATL-style
// entry. The lessons are data in pi-lessons-4b.mjs; test/pi-lessons-4b.test.js runs every
// program, most of them in the virtual world (pi/codeai/sim.py). The toolkit at /pi/ is
// published by build-stage4a.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { piPage, roboticsIndexPage } from './lesson-pages.mjs';
import { saveAnswers } from './teacher-answers.mjs';
import { DESIGN, CAR, AUTONOMY, SAFETY, CAPSTONE_4B } from './pi-lessons-4b.mjs';

const OUT = path.join('..', 'gui', 'static', 'lessons', 'stage-4b');
const FOOTER = 'Part of CODE AI Level 4, Stage 4B, with the CODE AI toolkit for the Raspberry Pi. <a href="../">Stage 4B</a> · <a href="../../">All lessons</a>';
const FILES = { 'test-many-times': 'test_runner.py', 'autonomous-robot': 'course_robot.py' };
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

const MODULES = [
  ['Systems design', 'From a need to requirements with tests, state machines, loop timing, parts as classes, and a black box that records every run.', DESIGN],
  ['The car and its safety layers', 'The Pi drives the car through the Uno: the firmware guard, a stop button, calibration, stopping distance, a phone remote with a watchdog, and power and heat.', CAR],
  ['Autonomy', 'The camera sees the line; proportional and PD steering, obstacles, colour signs, chasing a ball, stopping for people, and exploring and mapping a room.', AUTONOMY],
  ['Safety testing', 'Hazard analysis, testing many times, breaking it on purpose, and a robot that can explain its decisions.', SAFETY],
  ['Capstone: your autonomous robot', 'A competition course or an ATL-style entry, with requirements, tests and a robot card.', [CAPSTONE_4B]],
];
let n = 0;
const entries = [];
const cards = [];
for (const [i, [name, , lessons]] of MODULES.entries()) {
  for (const l of lessons) {
    const k = l.sessions || 1;
    const first = n + 1;
    n += k;
    const kicker = `Stage 4B · ${k > 1 ? `Sessions ${first}–${n}` : `Session ${first}`} · Module ${i + 1}: ${name}`;
    (l.plan || []).forEach((p, j) => {
      if (!p.title.startsWith(`Session ${first + j}`)) throw new Error(`${l.slug}: heading "${p.title}" should be Session ${first + j}`);
    });
    const file = fileOf(l.slug);
    const dir = path.join(OUT, l.slug);
    const card = { ...l, kicker, footer: FOOTER, file, sessions: l.plan, bugFile: l.bug ? file.replace(/\.py$/, '_bug.py') : null };
    write(dir, file, l.code);
    if (l.bug) write(dir, card.bugFile, bugCode(l));
    for (const p of l.extraPrograms || []) write(dir, p.file, p.code);
    for (const [f, text] of Object.entries(l.files || {})) write(dir, f, text);
    write(dir, 'index.html', piPage(card));
    console.log('stage-4b:', `${l.slug}/ (${file})`);
    cards.push(card);
    entries.push({ href: `${l.slug}/`, kicker, title: l.title, objective: l.objective });
  }
}
if (n !== 30) throw new Error(`Stage 4B plan has ${n} sessions, expected 30 (+2 for catch-up and the Stage 4B check)`);

const PRE = 'background:#0f172a;color:#e2e8f0;border-radius:10px;padding:12px;overflow:auto;font-size:14px';
const intro = `<section><h2>Stage 4B: 32 sessions, one school year</h2>
<p>Stage 4B builds one machine all year: an <b>autonomous robot car</b>. The Raspberry Pi rides on the car with its camera looking at the floor; the Uno drives the motors and reads the distance sensor. Students learn to work like engineers: write <b>requirements</b> with tests, design with <b>state machines</b>, build <b>safety layers</b> (a firmware guard, a stop button, a watchdog, health checks, a people-first rule), make the car follow lines, obey signs, avoid obstacles and map a room, and then <b>prove</b> it is safe with hazard analysis, many-run tests and fault injection. It ends with a competition course or an ATL-style entry.</p>
<ul><li><b>Sessions 1–30:</b> the lessons below, in order.</li><li><b>Plus one catch-up session</b> after Module 3 (finish programs, update the test notebook).</li><li><b>Plus the Stage 4B check</b> before the capstone: given a short requirement, write and test a state machine for the virtual car, and explain one hazard and its measure.</li></ul></section>
<section><h2>Before you start</h2><ul>
<li>Every Pi needs the CODE AI toolkit (Stage 4A, the Set Up lesson). Run the set-up command again to update it: Stage 4B adds <code>Car</code> and the virtual world.</li>
<li>Every Uno needs <b>CODE AI firmware 4</b>, which adds the safety guard (the motors stop if the Pi stops talking). Once per Uno: open BlockML Studio, add the Arduino blocks, Connect, press <b>Prepare board</b>.</li>
<li>Test every new program in the <b>virtual world</b> first, then with the car on a box (wheels in the air), and only then on the floor with a safety officer.</li></ul></section>
<section><h2>The virtual car (in class and at home)</h2>
<p>The toolkit has a virtual world: a floor with tape lines, boxes and coloured cards, and a car with real-world faults (motors that do not start below about 25%, one motor slightly weaker, a camera picture that arrives late, a noisy distance sensor). The same program drives it: write <code>Uno("virtual")</code> instead of <code>Uno()</code>, or a world by name, <code>Uno("virtual:track")</code>. A window shows the car; at the end it prints how far it drove, the bumps and the laps, and saves a map of the drive. Worlds: <b>line</b> (an oval), <b>track</b> (tight corners and a green finish strip), <b>obstacle</b> (a box on the line that moves after the car waits), <b>cards</b> (red, blue and green signs), <b>ball</b> (a rolling red ball), <b>room</b> (three boxes to explore), <b>course</b> (the capstone course).</p>
<p><b>On a laptop at home</b> (Windows, macOS or Linux): install Python 3 from python.org, then in a terminal:</p>
<pre style="${PRE}">pip install opencv-python numpy pyserial</pre>
<p>Download <a href="https://studio.blockml.codeai.ltd/pi/get_codeai.py" download="get_codeai.py">get_codeai.py</a> into the folder where you keep your programs, and run it once (<code>python get_codeai.py</code>): it downloads the toolkit next to it and tries the virtual car. Programs in that folder can then use the virtual car. The real car and the AI models still need the Raspberry Pi.</p></section>
<section><h2>Kit per pair</h2><ul>
<li>The <b>Raspberry Pi</b> kit from Stage 4A (Pi 4 or 5, camera, card), plus a <b>USB-C power bank</b> (5 V, 3 A, 10 000 mAh) to carry on the car, and a short USB cable for the Uno.</li>
<li>The <b>robot car</b> from Levels 1–2: chassis, two TT gear motors, L298N driver, battery pack with a switch for the motors only, HC-SR04 at the front.</li>
<li>A camera mount at the front, tilted down to the floor (cardboard and tape work); a push button for the stop button.</li>
<li>For the class: black insulating tape (19 mm), white chart paper if the floor is dark, red, blue and green card, a few boxes, a red ball.</li></ul>
<p class="small">Two separate batteries on purpose: the motors on their own pack, the Pi on the power bank. Never power the motors from the Pi.</p></section>`;
fs.writeFileSync(path.join(OUT, 'index.html'), roboticsIndexPage(entries, intro, {
  title: 'Stage 4B', kicker: 'CODE AI Level 4 (Pioneer) · Stage 4B (Class 12)', h1: 'Stage 4B: an autonomous robot, designed and tested',
  objective: '“I can design an autonomous robot, make it safe, and prove it with tests.” Systems design, a self-driving car with the Raspberry Pi and the Uno, and safety testing, ending with a competition or ATL-style entry.',
}));
console.log('stage-4b: index.html');

saveAnswers({ id: 'stage-4b', name: 'Stage 4B Autonomous robot (Level 4)', order: 4.2 }, cards, (c) => `/lessons/stage-4b/${c.slug}/`);
