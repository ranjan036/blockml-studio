// Builds CODE AI Level 4, Stage 4B (Class 11 by default) into ../gui/static/lessons/stage-4b/
// (published at /lessons/stage-4b/): Python with libraries, machine learning with honest
// evaluation, and a model trained on sensor data that runs on the Arduino. 21 Python lessons
// open in the BlockML Python Lab (scikit-learn included, offline); two Studio projects log
// labelled sensor data and run the trained rules on the board. The Python lessons are data in
// python-lessons-4b.mjs, and test/python-lessons.test.js runs every program in real Python.
//
// Extension URLs point at the production site by default; set STARTER_BASE to test locally,
// and LAB_URL to point the Python Lab links somewhere else.
import fs from 'node:fs';
import path from 'node:path';
import { roboticsPage, roboticsIndexPage, pythonPage } from './lesson-pages.mjs';
import { saveAnswers } from './teacher-answers.mjs';
import { flag, forever, ifElse, set, say, wait, lt, gt, eq, not, join2, whenKey } from './blocks.mjs';
import { ard, arduinoProject, cppFor } from './arduino-blocks.mjs';
import { v } from './sb3.mjs';
import { labLink } from './python-lab.mjs';
import { LIBRARIES, ML, SENSOR_ML, CAPSTONE_4B } from './python-lessons-4b.mjs';
import { DEEPER_4B } from './python-lessons-deeper.mjs';

const BASE = process.env.STARTER_BASE || 'https://studio.blockml.codeai.ltd/extensions/';
const OUT = path.join('..', 'gui', 'static', 'lessons', 'stage-4b');
const FOOTER = 'Part of CODE AI Level 4, Stage 4B, built with BlockML Studio and the BlockML Python Lab. <a href="../">Stage 4B</a> · <a href="../../">All lessons</a>';

function write(slug, file, content) {
  const dir = path.join(OUT, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, file), typeof content === 'string' ? content : content.toSb3('BlockML Studio Stage 4B builder'));
  console.log('stage-4b:', `${slug}/${file}`);
}
const bugCode = (l) => {
  const [right, wrong] = l.bug.change;
  if (l.code.split(right).length !== 2) throw new Error(`${l.slug}: the bug's "right" text must appear exactly once`);
  return l.code.replace(right, wrong);
};

// ---- Studio project 1: the Room Logger (labelled sensor data) -------------------------
const KEYS = [['1', 'cosy'], ['2', 'too dark'], ['3', 'too hot'], ['0', '']];
// A key sets the label (a "when key pressed" script never misses a short press); the main
// loop logs a row every half second while there is a label.
const labelKeys = KEYS.map(([key, label]) => [whenKey(key), set('label', label)]);
const roomLogger = (tempName) => [[flag, ard.setup('A0', 'light sensor (LDR)'), ard.setup('A1', 'thermistor'), ard.clearLog(), set('label', ''),
  say('Keys: 1 = cosy, 2 = too dark, 3 = too hot, 0 = pause'), wait(2),
  forever(
    // Copy the label first: a key pressed while the sensors are read must not split a row.
    set('row label', v('label')),
    ifElse(not(eq(v('row label'), '')),
      [set('light', ard.analogRead('A0')), set('temp', ard.analogRead('A1')),
        ard.log(v('light'), 'light'), ard.log(v(tempName), 'temp'), ard.log(v('row label'), 'label'),
        say(join2('logging: ', v('row label')))],
      [say('paused: press 1, 2 or 3')]),
    wait(0.5))], ...labelKeys];
write('room-logger', 'project.sb3', arduinoProject(BASE, roomLogger('temp'), { variables: ['label', 'light', 'temp'], hidden: ['row label'] }));
write('room-logger', 'fix-the-bug.sb3', arduinoProject(BASE, roomLogger('light'), { variables: ['label', 'light', 'temp'], hidden: ['row label'] }));
const loggerCard = {
  slug: 'room-logger', title: 'Room Logger: Collect Labelled Sensor Data', sessions: 1,
  objective: 'I can collect labelled sensor data with the Arduino: every reading saved with the answer I want a model to learn.',
  about: 'A model learns from examples <i>with answers</i>. In Stage 4A the data logger saved readings; today it also saves a <b>label</b>. Put the light sensor and the thermistor in different conditions and press a key to say what the room is like: <b>1</b> cosy, <b>2</b> too dark, <b>3</b> too hot. Every half second a row is logged: light, temperature, label.',
  learn: ['Labelled data: features and the answer in the same row', 'A text value in the log: <b>log (label) as [label]</b>', 'Keys to change the label while logging', 'Balanced data: about the same number of each label', 'Varying the conditions so the model sees real variety'],
  applied: 'Teams building self-driving cars, voice assistants and crop-disease apps spend most of their time collecting and labelling data like this.',
  realLife: 'When a website asks you to click every square with a bus, you are labelling data for an AI.',
  funFact: 'ImageNet, the photo collection that started the AI boom in 2012, has more than 14 million pictures labelled by people.',
  kit: ['Arduino Uno + USB cable', 'Light sensor (LDR) module', 'Thermistor module (or a thermistor + 10 kΩ resistor)', 'Breadboard, jumper wires', 'A torch, a box or cloth to make it dark, a cup of warm water (careful) or a warm hand', 'Laptop'],
  wiring: [['LDR module', 'VCC / GND', '5V / GND'], ['LDR module', 'AO (analog out)', 'A0'], ['Thermistor module', 'VCC / GND', '5V / GND'], ['Thermistor module', 'AO (analog out)', 'A1']],
  steps: [
    'Open the project. No board? It runs on the virtual board: move the light and thermistor sliders, and press the keys.',
    'Press the green flag. Nothing is logged until you press 1, 2 or 3. Press 0 to pause.',
    'Make it cosy (normal light, room temperature) and press <b>1</b> for 15 seconds. Then cover the sensor and press <b>2</b>. Then warm the thermistor (warm hand or a cup of warm water nearby) and press <b>3</b>.',
    'Vary it: different places, a little more or less light, so each label has real variety. Aim for at least 30 rows of each label.',
    'Watch <b>Data log</b> count the rows. Press <b>Download CSV</b> or <b>Open in Python Lab</b>. Keep the file: you train a model on it next session.',
    'Check your table: does every row have a label? Are the three labels about equal?',
  ],
  bug: {
    symptom: 'In the downloaded table the <b>temp</b> column always has exactly the same numbers as the <b>light</b> column.',
    hints: ['Look at the three log blocks: which variable goes into the column called temp?'],
    answer: 'The 🐞 version logs <b>(light) as [temp]</b>, so the light reading is written twice. It should be <b>log (temp) as [temp]</b>. A model trained on this table could never learn anything about heat, so always check a new log before training.',
  },
  challenges: ['Add a fourth label with key 4, for example "too bright" (a torch close to the sensor).', 'Have a DHT11? Wire it to pin 4 and log a fourth column: <b>log (DHT11 on pin 4 humidity %) as [humidity]</b>. Breathe near it for a "stuffy" label. Does humidity help a model tell the labels apart?', 'Log only when the reading changes, so the data is not 30 copies of the same moment.', 'Swap logs with another pair. Would their data train a model for your room?'],
  troubleshoot: ['Keys do nothing? Click the stage first so it hears the keyboard.', 'The temp hardly changes: thermistors are slow; wait 20 seconds after warming.', 'Do not heat the sensor with anything hotter than a warm cup, and keep water away from the board.'],
};

// ---- Studio project 2: the trained rules run on the board -----------------------------
// The thresholds are the rules train-room-model learns from the practice log (the test
// checks them): temp <= 540.5 and light <= 379 → too dark; temp > 540.5 → too hot.
const HOT = 540;
const DARK = 380;
const show = (label, pin) => [ard.write(8, pin === 8 ? 'HIGH' : 'LOW'), ard.write(9, pin === 9 ? 'HIGH' : 'LOW'), ard.write(10, pin === 10 ? 'HIGH' : 'LOW'), say(label)];
const roomModel = (darkTest) => [flag, ard.setup('A0', 'light sensor (LDR)'), ard.setup('A1', 'thermistor'), ard.setup(8, 'green LED'), ard.setup(9, 'yellow LED'), ard.setup(10, 'red LED'),
  forever(
    set('light', ard.analogRead('A0')),
    set('temp', ard.analogRead('A1')),
    ifElse(gt(v('temp'), HOT), show('too hot', 10),
      [ifElse(darkTest, show('too dark', 9), show('cosy', 8))]),
    wait(0.2))];
const modelProject = arduinoProject(BASE, [roomModel(lt(v('light'), DARK))], { variables: ['light', 'temp'] });
write('model-on-board', 'project.sb3', modelProject);
write('model-on-board', 'fix-the-bug.sb3', arduinoProject(BASE, [roomModel(gt(v('light'), DARK))], { variables: ['light', 'temp'] }));
const modelCard = {
  slug: 'model-on-board', title: 'Model on the Board: Your Rules Run on the Arduino', sessions: 2,
  objective: 'I can turn a trained decision tree into Arduino blocks, run it without the laptop, and test it in real places.',
  about: `The tree you trained in Python is just two questions with two numbers: <i>Is the temperature reading above ${HOT}? Is the light below ${DARK}?</i> Questions like that fit on an Arduino. Copy your own thresholds into the if-else blocks, press <b>Save to board</b>, and the model runs on a battery, anywhere: green LED for cosy, yellow for too dark, red for too hot. Then test it honestly in real places.`,
  learn: ['A decision tree as nested if-else blocks', 'Using the thresholds learned in Python', 'Training on the laptop, predicting on the board (TinyML)', 'Save to board: the model runs without the laptop', 'A real-world test: truth, prediction and place for every trial'],
  applied: 'Smart thermostats, washing machines and fitness bands run small learned models on a chip, without the internet.',
  realLife: 'A greenhouse controller decides "too hot, open the vents" from a few learned thresholds.',
  funFact: 'A decision tree with two questions needs only a few bytes on the Arduino: there is room for thousands more.',
  kit: ['Arduino Uno + USB cable', 'Light sensor (LDR) module and thermistor module (as in the Room Logger)', 'Green, yellow and red LEDs + 3 × 220 Ω', 'Breadboard, jumper wires', 'A 9 V battery with a barrel plug, or a power bank (optional, for testing away from the laptop)'],
  wiring: [['LDR module', 'VCC / GND / AO', '5V / GND / A0'], ['Thermistor module', 'VCC / GND / AO', '5V / GND / A1'], ['Green LED', '+ → 220 Ω →', 'pin 8'], ['Yellow LED', '+ → 220 Ω →', 'pin 9'], ['Red LED', '+ → 220 Ω →', 'pin 10'], ['All LEDs', '−', 'GND']],
  say: 'Session 24: from Python rules to blocks. Session 25: the honest test in real places.',
  steps: [
    `Open the project. It has the practice thresholds (${HOT} and ${DARK}). Find them in the blocks.`,
    'Change them to <b>your</b> thresholds from Session 23. Which block holds which rule of your tree?',
    'Test on the virtual board or the real board: move the sliders (or cover and warm the sensors). Does each LED come on when it should?',
    'Press <b>Save to board</b>. Unplug the USB, power the Arduino from a battery or power bank: the model still runs.',
    'Session 25: test it in at least 4 real places (desk, cupboard, near a window, near something warm). Record every trial: place, what it really was, what the board said. At least 30 trials.',
    'Type your trials into a CSV (columns: trial, place, truth, board_said) for the next session.',
  ],
  cpp: cppFor(modelProject).code,
  bug: {
    symptom: 'In a dark cupboard the green "cosy" LED comes on, and on a bright desk the yellow "too dark" LED comes on.',
    hints: ['Read the light test in the if block. Dark means a high or a low light number?', 'Compare it with the rule your tree printed: light <= …'],
    answer: `The 🐞 version tests <b>light &gt; ${DARK}</b>, the opposite of the tree's rule. Dark gives a <b>low</b> light reading, so the rule is <b>light &lt; ${DARK}</b>. When rules are copied by hand, check each one against the printed tree.`,
  },
  challenges: ['Blink the LED when the reading is close to a threshold (within 30): the model is unsure.', 'Add a buzzer that beeps once when the room becomes too hot.', 'Count how many times each label was given in 10 minutes and show it with the say block.'],
  troubleshoot: ['Every place says "too hot": your thermistor numbers may run the other way round; check what warming does to the reading in the Room Logger log.', 'Save to board fails: close the Arduino IDE and Serial Monitor, then try again.', 'Different board, different numbers: sensors vary, so use thresholds trained on data from the same sensors.'],
};

// ---- The plan --------------------------------------------------------------------------
const py = (lesson) => ({ ...lesson, kind: 'python' });
const [trainRoom, realWorld] = SENSOR_ML;
const MODULES = [
  ['Python with libraries', 'NumPy, images as numbers, cleaning messy data, distributions, objects, words as data, and a rainfall report.', LIBRARIES.map(py)],
  ['Machine learning and honest evaluation', 'scikit-learn: classifiers, decision trees, a flood alarm\'s two kinds of mistake, regression, overfitting, clustering, a spam filter and biased data.', ML.map(py)],
  ['A model trained on sensor data drives the Arduino', 'Collect labelled sensor data, train a tree in Python, run its rules on the board, and test it in real rooms.', [{ ...loggerCard, kind: 'studio' }, py(trainRoom), { ...modelCard, kind: 'studio' }, py(realWorld)]],
  ['Capstone: a machine learning project, honestly evaluated', 'Your data, your model, a baseline, a fair test, a real-world test and a model card.', [py(CAPSTONE_4B)]],
  // Optional, outside the 30 sessions: no session numbers.
  ['Go deeper (optional)', 'Fairer scores with cross-validation, a random forest, how training works inside, neurons and a network that reads digits, and a tiny language model.', DEEPER_4B.map((l) => ({ ...py(l), deeper: true }))],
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
    const kicker = l.deeper ? `Stage 4B · ${name}` : `Stage 4B · ${s} · Module ${i + 1}: ${name}`;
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
      if (l.slug === 'train-room-model') card.extraSections = '<section><h2>Your own log</h2><p>The practice file has the same columns as a Room Logger log: <code>time_s, light, temp, label</code>. In Studio press <b>Open in Python Lab</b> (it opens a chart program; paste this lesson\'s program in its place) or download the CSV and use <b>Add a file</b> here, then change <code>room-log.csv</code> to your file name.</p></section>' + (l.extraSections || '');
      write(l.slug, 'index.html', pythonPage(card));
    } else {
      card.session = k > 1 ? `Sessions ${first}–${n}` : first;
      if (l.slug === 'room-logger') {
        card.cpp = null;
        card.extraSections = '<section><h2>Why this one stays on the laptop</h2><p>The data log and the keyboard are on the laptop, so this project needs the USB cable. The next Studio project, Model on the Board, runs on its own.</p></section>';
      }
      write(l.slug, 'index.html', roboticsPage(card));
    }
    cards.push(card);
    entries.push({ href: `${l.slug}/`, kicker, title: l.title, objective: l.objective });
  }
}
if (n !== 30) throw new Error(`Stage 4B plan has ${n} sessions, expected 30 (+2 for catch-up and the Stage 4B check)`);

const intro = `<section><h2>Stage 4B: 32 sessions, one school year</h2>
<p>Stage 4B carries on from Stage 4A in the <b>BlockML Python Lab</b>: Python's libraries first, then machine learning with scikit-learn (free, in the browser, offline once opened), always tested honestly. Then the three strands meet: the Arduino collects labelled sensor data, Python trains a small model, and the model's rules run on the Arduino by themselves. It ends with your own machine learning project and its model card.</p>
<ul><li><b>Sessions 1–30:</b> the lessons below, in order.</li><li><b>Plus one catch-up session</b> after Module 2 (finish programs, portfolio).</li><li><b>Plus the Stage 4B check</b> before the capstone presentations: train and evaluate a model from a description, and explain a confusion table.</li><li><b>Go deeper (optional):</b> six more programs at the end of the list, for home, clubs and fast finishers.</li></ul>
<p class="small">Data files in the lessons are practice data invented for teaching, and each page says so. Students replace them with their own data whenever they can. No Arduino? The Studio projects run on the virtual board.</p></section>`;
fs.writeFileSync(path.join(OUT, 'index.html'), roboticsIndexPage(entries, intro, {
  title: 'Stage 4B', kicker: 'BlockML Studio · CODE AI Level 4 (Innovator) · Stage 4B (Class 11)', h1: 'Stage 4B: machine learning, honestly',
  objective: '“I can train a model, test it honestly, and put it to work.” Python libraries, machine learning with scikit-learn, and a model trained on your own sensor data that runs on the Arduino.',
}));
console.log('stage-4b: index.html');

saveAnswers({ id: 'stage-4b', name: 'Stage 4B Machine learning (Level 4)', order: 4.2 }, cards, (c) => `/lessons/stage-4b/${c.slug}/`);
