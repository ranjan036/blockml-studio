// Builds CODE AI Level 4, Stage 4A (Class 10 by default) into ../gui/static/lessons/stage-4a/
// (published at /lessons/stage-4a/): Python basics, data and the AI project cycle, and
// sensor data into Python. 22 Python lessons open in the BlockML Python Lab (the program
// and its data travel in the link, see python-lab.mjs); two Studio projects log Arduino
// sensors with the data logger blocks. The lessons themselves are data in
// python-lessons.mjs, and test/python-lessons.test.js runs every program in real Python.
//
// Extension URLs point at the production site by default; set STARTER_BASE to test locally,
// and LAB_URL to point the Python Lab links somewhere else.
import fs from 'node:fs';
import path from 'node:path';
import { roboticsPage, roboticsIndexPage, pythonPage } from './lesson-pages.mjs';
import { saveAnswers } from './teacher-answers.mjs';
import { flag, forever, ifElse, set, say, wait, lt, gt } from './blocks.mjs';
import { ard, repeat, arduinoProject } from './arduino-blocks.mjs';
import { v } from './sb3.mjs';
import { labLink } from './python-lab.mjs';
import { BASICS, DATA_LESSONS, SENSOR_LESSONS, CAPSTONE } from './python-lessons.mjs';
import { DEEPER_4A } from './python-lessons-deeper.mjs';

const BASE = process.env.STARTER_BASE || 'https://studio.blockml.codeai.ltd/extensions/';
const OUT = path.join('..', 'gui', 'static', 'lessons', 'stage-4a');
const FOOTER = 'Part of CODE AI Level 4, Stage 4A, built with BlockML Studio and the BlockML Python Lab. <a href="../">Stage 4A</a> · <a href="../../">All lessons</a>';

function write(slug, file, content) {
  const dir = path.join(OUT, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, file), typeof content === 'string' ? content : content.toSb3('BlockML Studio Stage 4A builder'));
  console.log('stage-4a:', `${slug}/${file}`);
}
const bugCode = (l) => {
  const [right, wrong] = l.bug.change;
  if (l.code.split(right).length !== 2) throw new Error(`${l.slug}: the bug's "right" text must appear exactly once`);
  return l.code.replace(right, wrong);
};

// ---- Studio projects: the data logger and the soil & rain station ---------------------
const loggerCard = {
  slug: 'data-logger', title: 'Sensor Data Logger', sessions: 1,
  objective: 'I can make the Arduino record sensor readings into a table, and open that table in Python.',
  about: 'Until now the Arduino reacted to a sensor and forgot the reading. A data logger keeps every reading: the <b>log … as …</b> block adds it to a table (with the time), and the board panel can <b>Download CSV</b> or <b>Open in Python Lab</b>. This program logs a light sensor once a second for a minute, and the night lamp it controls.',
  learn: ['The data logger blocks: <b>clear the data log</b>, <b>log (value) as [name]</b>', 'One row per moment: <code>time_s</code> and one column per name', 'Choosing how often to log (the wait)', 'Moving the data from Studio to Python'],
  applied: 'Weather stations, fitness trackers, factory machines and space probes all log sensor data for later study.',
  realLife: 'Aircraft "black boxes" are data loggers: they record hundreds of readings every second.',
  funFact: 'The Mars rovers log their sensor data and send it to Earth in batches, when a satellite is overhead.',
  kit: ['Arduino Uno + USB cable', 'Light sensor (LDR) module', 'LED + 220 Ω resistor', 'Breadboard, jumper wires', 'Laptop'],
  wiring: [['LDR module', 'VCC / GND', '5V / GND'], ['LDR module', 'AO (analog out)', 'A0'], ['LED', 'long leg (via 220 Ω)', 'pin 8'], ['LED', 'short leg', 'GND']],
  steps: [
    'Open the project. No board? It runs on the virtual board: drag the light sensor slider while it logs.',
    'Press the green flag. For one minute, every second: read the light, switch the lamp on below 300, and log both.',
    'Make "dusk": cover the sensor slowly with your hand (or slide the slider down). Watch <b>Data log</b> on the board panel count the rows.',
    'Press <b>Download CSV</b> and open the file in a spreadsheet, or press <b>Open in Python Lab</b>: a program that charts your log opens.',
    'Change the wait to 0.5 and the repeat to 240: how long does it log now? How many rows?',
    'Log the potentiometer too: add <b>log (analog read A1) as [knob]</b>. A new column appears.',
  ],
  bug: {
    symptom: 'The log should take a minute, but it is full after about 6 seconds: 60 rows, about 10 every second.',
    hints: ['Look at the time_s column of the log.', 'What sets how often a reading is taken?'],
    answer: 'The <b>wait 1</b> block is missing from the repeat loop, so the 60 readings are taken as fast as possible. The wait sets the logging rate.',
  },
  challenges: ['Log for 10 minutes, once every 5 seconds, while the sun sets or a cloud passes.', 'Log only when the reading changes by more than 20.', 'Add a button: log only while it is held down.'],
  troubleshoot: ['No Data log box? It appears after the first <b>log</b> block runs.', 'Open in Python Lab opens a new tab: allow pop-ups for the site.', 'Readings stuck at 0 or 1023: check the AO wire goes to A0, and VCC/GND are right.'],
};
{
  const program = (logWait) => [flag, ard.setup('A0', 'light sensor (LDR)'), ard.setup(8, 'LED'), ard.clearLog(),
    repeat(60,
      set('light', ard.analogRead('A0')),
      ifElse(lt(v('light'), 300), [ard.write(8, 'HIGH'), set('lamp', 1)], [ard.write(8, 'LOW'), set('lamp', 0)]),
      ard.log(v('light'), 'light'),
      ard.log(v('lamp'), 'lamp'),
      ...(logWait ? [wait(1)] : [])),
    say('Done! Press Download CSV or Open in Python Lab on the board panel.')];
  write(loggerCard.slug, 'project.sb3', arduinoProject(BASE, [program(true)], { variables: ['light', 'lamp'] }));
  write(loggerCard.slug, 'fix-the-bug.sb3', arduinoProject(BASE, [program(false)], { variables: ['light', 'lamp'] }));
}
const STATION_ALARM = 600;
const station = [flag, ard.setup('A0', 'soil moisture sensor'), ard.setup('A1', 'water-level probe'), ard.setup(6, 'buzzer'), ard.clearLog(),
  forever(
    set('soil', ard.analogRead('A0')),
    set('water', ard.analogRead('A1')),
    ard.log(v('soil'), 'soil'),
    ard.log(v('water'), 'water'),
    ifElse(gt(v('water'), STATION_ALARM), [ard.tone(6, 1000), say('FLOOD ALARM!')], [ard.noTone(6), say('')]),
    wait(2))];
write('soil-rain-station', 'station.sb3', arduinoProject(BASE, [station], { variables: ['soil', 'water'] }));
const stationExtra = `<section><h2>The Studio project (Session 26)</h2><p>Logs the soil moisture sensor (A0) and the water-level probe (A1) every 2 seconds; the buzzer on pin 6 sounds when the water is above ${STATION_ALARM}. It needs the laptop (the log is kept by Studio), so <b>Save to board</b> is not used here.</p>
<table><tr><th>Part</th><th>Leg / wire</th><th>Uno</th></tr><tr><td>Soil moisture sensor</td><td>VCC / GND / AO</td><td><b>5V / GND / A0</b></td></tr><tr><td>Water-level probe</td><td>+ / − / S</td><td><b>5V / GND / A1</b></td></tr><tr><td>Buzzer</td><td>+ / −</td><td><b>pin 6 / GND</b></td></tr></table></section>`;

// ---- The plan --------------------------------------------------------------------------
const py = (lesson) => ({ ...lesson, kind: 'python' });
const MODULES = [
  ['Python basics', 'From blocks to typed Python: variables, decisions, loops, lists, strings, functions, dictionaries and files, ending in your own quiz.', BASICS.map(py)],
  ['Data, charts and the AI project cycle', 'Tables with pandas, honest charts, a model that learns from data and is tested fairly, and data about people handled with care.', DATA_LESSONS.map(py)],
  ['Sensor data into Python', 'The Arduino logs what it senses; Python cleans it, summarises it and draws it.', [{ ...loggerCard, kind: 'studio' }, ...SENSOR_LESSONS.map(py)]],
  ['Capstone: a data story', 'Your question, your sensor log, your analysis, your honest answer.', [py(CAPSTONE)]],
  // Optional, outside the 30 sessions: no session numbers.
  ['Go deeper (optional)', 'Programs that survive wrong input and test themselves, chance and simulation, and joining two tables.', DEEPER_4A.map((l) => ({ ...py(l), deeper: true }))],
];
let n = 0;
const entries = [];
const cards = [];
for (const [i, [name, about, lessons]] of MODULES.entries()) {
  for (const l of lessons) {
    const k = l.deeper ? 0 : l.sessions || 1;
    const first = n + 1;
    const s = k > 1 ? `Sessions ${first}–${n + k}` : `Session ${first}`;
    n += k;
    const kicker = l.deeper ? `Stage 4A · ${name}` : `Stage 4A · ${s} · Module ${i + 1}: ${name}`;
    // The lesson's own session headings must match the plan.
    const titles = (l.plan || []).map((p) => p.title);
    titles.forEach((t, j) => {
      if (!l.deeper && !t.startsWith(`Session ${first + j}`)) throw new Error(`${l.slug}: heading "${t}" should be Session ${first + j}`);
    });
    const card = { ...l, kicker, footer: FOOTER };
    if (l.kind === 'python') {
      card.lab = labLink({ title: l.title, code: l.code, files: l.files || {} });
      card.files = l.fileNotes || [];
      card.sessions = l.plan;
      if (l.bug) card.bug = { ...l.bug, lab: labLink({ title: `${l.title} (fix the bug)`, code: bugCode(l), files: l.files || {} }) };
      if (l.slug === 'soil-rain-station') {
        card.extraButtons = '<a class="btn" data-project="station.sb3" target="_blank" rel="noopener">🔧 Studio project (logger)</a>';
        card.extraSections = stationExtra + (l.extraSections || '');
      }
      write(l.slug, 'index.html', pythonPage(card));
    } else {
      card.session = first;
      card.cpp = null;
      card.extraSections = `<section><h2>Why this one stays on the laptop</h2><p>The data log is a table that BlockML Studio keeps on the laptop, so this project needs the USB cable. In <b>Show Arduino C++</b> the log blocks become <code>Serial.print</code> lines: the same readings, sent as text to the Serial Monitor.</p></section>`;
      write(l.slug, 'index.html', roboticsPage(card));
    }
    cards.push(card);
    entries.push({ href: `${l.slug}/`, kicker, title: l.title, objective: l.objective });
  }
}
if (n !== 30) throw new Error(`Stage 4A plan has ${n} sessions, expected 30 (+2 for catch-up and the Stage 4A check)`);

const intro = `<section><h2>Stage 4A: 32 sessions, one school year</h2>
<p>In Level 3 you wrote Python to drive a robot. Level 4 turns Python on <b>data</b>: the readings, tables and pictures behind every AI. Every program opens in the <b>BlockML Python Lab</b> with its data: nothing to install, free, and it works offline once opened. A quick Python refresher comes first (new students start here too); then tables, charts and the AI project cycle; then the Arduino logs sensor data for Python to study. It ends with a data story from your own sensors.</p>
<ul><li><b>Sessions 1–30:</b> the lessons below, in order.</li><li><b>Plus one catch-up session</b> after Module 2 (finish programs, portfolio).</li><li><b>Plus the Stage 4A check</b> before the capstone presentations: write a short program from a description, and explain a chart.</li><li><b>Go deeper (optional):</b> five more programs at the end of the list, for home, clubs and fast finishers.</li></ul>
<p class="small">Data files in the lessons are practice data invented for teaching, and each page says so. Students replace them with their own data whenever they can. No Arduino? The logger lessons run on Studio's virtual board.</p></section>`;
fs.writeFileSync(path.join(OUT, 'index.html'), roboticsIndexPage(entries, intro, {
  title: 'Stage 4A', kicker: 'BlockML Studio · CODE AI Level 4 (Innovator) · Stage 4A (Class 10)', h1: 'Stage 4A: Python and data',
  objective: '“I can ask a question, collect data and answer it with Python.” Python basics, pandas and charts, the AI project cycle, and sensor data from your own Arduino.',
}));
console.log('stage-4a: index.html');

saveAnswers({ id: 'stage-4a', name: 'Stage 4A Python and data (Level 4)', order: 4.1 }, cards, (c) => `/lessons/stage-4a/${c.slug}/`);
