// Builds CODE AI Level 3, Stage 3B (Class 9 by default) into ../gui/static/lessons/stage-3b/
// (published at /lessons/stage-3b/): systems design, an autonomous robot car (Raspberry Pi with
// camera + Uno with firmware 6), line sensors, encoders and PID, mazes, a robot arm, chassis and soldering, and safety testing, ending with a competition or ATL-style
// entry. The lessons are data in pi-lessons-3b.mjs; test/pi-lessons-3b.test.js runs every
// program, most of them in the virtual world (pi/codeai/sim.py). The toolkit at /pi/ is
// published by build-stage3a.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { roboticsIndexPage } from './lesson-pages.mjs';
import { saveAnswers } from './teacher-answers.mjs';
import { MODULES_3B, buildStage } from './level3-plan.mjs';

const OUT = path.join('..', 'gui', 'static', 'lessons', 'stage-3b');
const FOOTER = 'Part of CODE AI Level 3, Stage 3B, with the CODE AI toolkit for the Raspberry Pi. <a href="../">Stage 3B</a> · <a href="../../">All lessons</a>';
const FILES = { 'test-many-times': 'test_runner.py', 'autonomous-robot': 'course_robot.py' };
const fileOf = (slug) => FILES[slug] || `${slug.replace(/-/g, '_')}.py`;

// ---- the plan: 20 classes of 80 minutes (level3-plan.mjs, PLAN §15.41)
const { entries, cards, classes } = buildStage('3B', MODULES_3B, { out: OUT, footer: FOOTER, fileOf });
if (classes !== 20) throw new Error(`Stage 3B has ${classes} classes, expected 20`);

const PRE = 'background:#0f172a;color:#e2e8f0;border-radius:10px;padding:12px;overflow:auto;font-size:14px';
const intro = `<section><h2>Stage 3B: the second half of the year</h2>
<p>Stage 3B is real robotics in Python, in 20 classes. The Raspberry Pi thinks; the Uno drives the motors and servos and reads the sensors. Students work like engineers: <b>requirements</b> with tests and <b>state machines</b>; <b>line following</b> with five IR sensors and with the camera; <b>wheel encoders</b> and <b>PID</b>, so the car drives straight even when a motor weakens; <b>obstacles</b>, signs and people; a <b>wall maze</b> and a <b>line maze</b> that the car explores, shortens and races; a four-servo <b>robot arm</b> with forward and inverse kinematics and a camera that finds the blocks; a <b>chassis</b> they design themselves and a <b>soldered</b> battery monitor; and <b>safety testing</b>. It ends with Mission Day: a competition course or an ATL-style entry.</p>
<ul><li><b>Classes of 80 minutes</b>, one a week: the lessons below, in order. Two short lessons share a class.</li><li>The Stage 3B check is part of the capstone: a robot that does its job on an unseen course, with its tests.</li></ul></section>
<section><h2>Before you start</h2><ul>
<li>Every Pi needs the CODE AI toolkit (Stage 3A, the Set Up lesson). Run the set-up command again to update it: Stage 3B adds <code>Car</code> and the virtual world.</li>
<li>Every Uno needs <b>CODE AI firmware 6</b>: the safety guard (the motors stop if the Pi stops talking), the line array in one message, and wheel-encoder counting. Once per Uno: open BlockML Studio, add the Arduino blocks, Connect, press <b>Prepare board</b>.</li>
<li>Test every new program in the <b>virtual world</b> first, then with the car on a box (wheels in the air), and only then on the floor with a safety officer.</li></ul></section>
<section><h2>The virtual car (in class and at home)</h2>
<p>The toolkit has a virtual world: a floor with tape lines, boxes and coloured cards, and a car with real-world faults (motors that do not start below about 25%, one motor slightly weaker, a camera picture that arrives late, a noisy distance sensor). The same program drives it: write <code>Uno("virtual")</code> instead of <code>Uno()</code>, or a world by name, <code>Uno("virtual:track")</code>. A window shows the car; at the end it prints how far it drove, the bumps and the laps, and saves a map of the drive. Worlds: <b>line</b> (an oval), <b>track</b> (tight corners and a green finish strip), <b>obstacle</b> (a box on the line that moves after the car waits), <b>cards</b> (red, blue and green signs), <b>ball</b> (a rolling red ball), <b>room</b> (three boxes to explore), <b>course</b> (the capstone course), <b>maze</b> (cardboard walls, 50 cm corridors; the car has a second distance sensor on its right side, pins 12 and 13), <b>line-maze</b> (a tape maze with junctions and dead ends), <b>floor</b> (an empty test floor with a tape mark every 50 cm: at the end it says how far the car went and how far to the side). The virtual car also has the five IR line sensors (A4 left … A0 right) and the wheel encoders (pins 2 and 8).</p>
<p><b>On a laptop at home</b> (Windows, macOS or Linux): install Python 3 from python.org, then in a terminal:</p>
<pre style="${PRE}">pip install opencv-python numpy pyserial</pre>
<p>Download <a href="https://studio.blockml.codeai.ltd/pi/get_codeai.py" download="get_codeai.py">get_codeai.py</a> into the folder where you keep your programs, and run it once (<code>python get_codeai.py</code>): it downloads the toolkit next to it and tries the virtual car. Programs in that folder can then use the virtual car. The real car and the AI models still need the Raspberry Pi.</p></section>
<section><h2>Kit per pair</h2><ul>
<li>The <b>Raspberry Pi</b> kit from Stage 3A (Pi 4 or 5, camera, card), plus a <b>USB-C power bank</b> (5 V, 3 A, 10 000 mAh) to carry on the car, and a short USB cable for the Uno.</li>
<li>The <b>robot car</b> from Levels 1–2: chassis, two TT gear motors, L298N driver, battery pack with a switch for the motors only, HC-SR04 at the front.</li>
<li>A camera mount at the front, tilted down to the floor (cardboard and tape work); a push button for the stop button.</li>
<li>For the class: black insulating tape (19 mm), white chart paper if the floor is dark, red, blue and green card, a few boxes, a red ball.</li></ul>
<p class="small">Two separate batteries on purpose: the motors on their own pack, the Pi on the power bank. Never power the motors from the Pi.</p></section>`;
fs.writeFileSync(path.join(OUT, 'index.html'), roboticsIndexPage(entries, intro, {
  title: 'Stage 3B', kicker: 'CODE AI Level 3 (Engineer) · Stage 3B (Class 9)', h1: 'Stage 3B: an autonomous robot, designed and tested',
  objective: '“I can design an autonomous robot, make it safe, and prove it with tests.” Systems design, a self-driving car with the Raspberry Pi and the Uno, and safety testing, ending with a competition or ATL-style entry.',
}));
console.log('stage-3b: index.html');

saveAnswers({ id: 'stage-3b', name: 'Stage 3B Autonomous robot (Level 3)', order: 3.2 }, cards, (c) => `/lessons/stage-3b/${c.slug}/`);
