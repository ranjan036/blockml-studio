// CODE AI Level 3 (Classes 8–9 by default): Python taught through the robot, on the Raspberry Pi
// with the Uno (decision 2026-12-24, PLAN §15.41). A level is 40 classes of 80 minutes, 20 per
// stage. A lesson's `sessions` counts 40-minute halves of a class: two make one class, so a
// 1-session lesson shares its class with the next one. The lessons are data in
// pi-lessons-3a.mjs and pi-lessons-3b.mjs; this file chooses and orders them.
import fs from 'node:fs';
import path from 'node:path';
import { piPage } from './lesson-pages.mjs';
import * as A from './pi-lessons-3a.mjs';
import * as B from './pi-lessons-3b.mjs';
import * as R from './pi-lessons-3b-robotics.mjs';

const bySlug = new Map([...A.ALL_PI_3A, ...B.ALL_PI_3B, ...R.ALL_ROBOTICS_3B].map((l) => [l.slug, l]));
const pick = (...slugs) => slugs.map((s) => {
  if (!bySlug.has(s)) throw new Error(`Level 3 plan: no lesson ${s}`);
  return bySlug.get(s);
});

export const MODULES_3A = [
  ['From blocks to Python on the Pi', 'The blocks you know become Python: print and input, loops, if-else and events, your own functions and lists, with LEDs, buttons, a buzzer and Morse code.',
    pick('set-up-pi', 'blink', 'button', 'morse-messenger', 'pwm-colour', 'buzzer-music')],
  ['Sensors, files and the Uno', 'A distance sensor (safely, at 3.3 V), a servo gauge and a motion alarm; the Linux terminal and log files; the Uno as the Pi\'s helper, and charts of what it senses.',
    pick('distance-sensor', 'servo-gauge', 'motion-alarm', 'terminal', 'files-and-logs', 'uno-friend', 'two-boards', 'sensor-chart')],
  ['Camera, AI and the web', 'Photos and a motion camera, a colour tracker, face and object finders that run on the Pi, your own image classifier, a web dashboard and a phone remote, and a device that starts by itself.',
    pick('camera', 'motion-camera', 'colour-tracker', 'face-finder', 'object-finder', 'teach-the-pi', 'web-dashboard', 'remote-control', 'power-on')],
  ['The first robot car', 'The Pi drives the car through the Uno: the firmware guard and a stop button, calibration, stopping distance, and a phone remote with a watchdog.',
    pick('meet-the-car', 'guard-and-stop', 'calibrate', 'stopping-distance', 'remote-car')],
  ['Capstone: your smart device', 'A device that senses, thinks with AI on the Pi, acts and starts by itself, tested honestly. The Stage 3A check is part of the presentations.', [A.CAPSTONE_3A]],
];

// Modules marked { extra: true } are for clubs and fast teams: on the page, not in the 20 classes.
export const MODULES_3B = [
  ['Systems design', 'From a need to requirements with tests, state machines, loop timing, parts as classes, a black box that records every run, and power and heat.',
    pick('requirements', 'state-machine', 'loop-timing', 'parts-as-classes', 'black-box', 'power-and-heat')],
  ['Line following', 'Five IR sensors through the Uno, then the camera; proportional steering; wheel encoders that measure distance and speed; and PID, so the car drives straight even when a motor weakens.',
    pick('ir-line-sensors', 'see-the-line', 'follow-the-line', 'smooth-and-fast', 'wheel-encoders', 'pid-speed')],
  ['Obstacles and mazes', 'An obstacle on the line, colour signs, chasing a ball and stopping for people; then a wall maze with the right-hand rule, and a line maze that the car explores, shortens and races.',
    pick('obstacle-on-the-line', 'colour-signs', 'chase-the-ball', 'people-first', 'wall-maze', 'line-maze')],
  ['The robot arm', 'Four servos: joints, safe limits and forward kinematics; inverse kinematics to pick and stack blocks; and a camera that finds a block so the arm can pick it up anywhere.',
    pick('arm-joints', 'pick-and-place', 'camera-pick')],
  ['Make it real', 'Design your own chassis around its centre of mass, then solder (or screw together) a voltage divider so the robot knows its battery.',
    pick('chassis-design', 'solder-and-power')],
  ['Safety testing', 'Hazard analysis, and breaking the robot on purpose to see that it fails safely.',
    pick('hazards', 'break-it')],
  ['Mission Day: your autonomous robot', 'A competition course or an ATL-style entry, with requirements, tests and a robot card.', [B.CAPSTONE_3B]],
  ['Extra lessons', 'For clubs and teams that finish early: exploring and mapping a room, testing many times, and a robot that explains its decisions.',
    pick('explore-and-map', 'test-many-times', 'explain-decisions'), { extra: true }],
];

export const lessonsOf = (modules) => modules.flatMap(([, , lessons]) => lessons);
export const classLessonsOf = (modules) => modules.filter(([, , , o = {}]) => !o.extra).flatMap(([, , lessons]) => lessons);

/** "Class 3" or "Classes 3–4": a lesson filling 40-minute halves first..last. */
export const classLabel = (first, last) => {
  const a = Math.ceil(first / 2), b = Math.ceil(last / 2);
  return a === b ? `Class ${a}` : `Classes ${a}–${b}`;
};

const bugCode = (l) => {
  const [right, wrong] = l.bug.change;
  if (l.code.split(right).length !== 2) throw new Error(`${l.slug}: the bug's "right" text must appear exactly once`);
  return l.code.replace(right, wrong);
};
function write(dir, file, content) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, file), content);
}

/** Writes every lesson page of a stage; → { entries (for the index), cards, classes }. */
export function buildStage(stage, modules, { out, footer, fileOf }) {
  let n = 0;
  const entries = [];
  const cards = [];
  for (const [i, [name, , lessons, opts = {}]] of modules.entries()) {
    for (const l of lessons) {
      const k = l.sessions || 1;
      const first = n + 1;
      if (!opts.extra) n += k;
      const kicker = opts.extra ? `Stage ${stage} · Extra lesson (not in the 20 classes)` : `Stage ${stage} · ${classLabel(first, n)} · Module ${i + 1}: ${name}`;
      (l.plan || []).forEach((p, j) => {
        const want = l.plan.length === 1 ? 'Steps' : `Part ${j + 1}`;
        if (!p.title.startsWith(want)) throw new Error(`${l.slug}: heading "${p.title}" should start "${want}"`);
      });
      const file = fileOf(l.slug);
      const dir = path.join(out, l.slug);
      const card = { ...l, kicker, footer, file, sessions: l.plan, bugFile: l.bug ? file.replace(/\.py$/, '_bug.py') : null };
      write(dir, file, l.code);
      if (l.bug) write(dir, card.bugFile, bugCode(l));
      for (const p of l.extraPrograms || []) write(dir, p.file, p.code);
      for (const [f, text] of Object.entries(l.files || {})) write(dir, f, text);
      write(dir, 'index.html', piPage(card));
      cards.push(card);
      entries.push({ href: `${l.slug}/`, kicker, title: l.title, objective: l.objective });
    }
  }
  if (n % 2) throw new Error(`Stage ${stage}: ${n} halves do not make whole classes`);
  console.log(`stage-${stage.toLowerCase()}: ${cards.length} lessons in ${n / 2} classes`);
  return { entries, cards, classes: n / 2 };
}
