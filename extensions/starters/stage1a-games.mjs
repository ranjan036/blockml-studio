// The two Stage 1A games made for Level 1 (Explorer 1A, chapters 3 and 4): Robot Waiter and
// Ocean Clean-Up. They take the place of Maze Runner and Balloon Pop in the Level 1 course,
// because the Class 5 course already has those two. (The old games stay at /lessons/ as they are.)
// Each has a basic game, an AI version and a fix-the-bug version. Used by build-stage1a.mjs.
import { Project, bool, v } from './sb3.mjs';
import {
  flag, forever, ifThen, ifElse, waitUntil, stopAll, set, change, say, sayFor, costume, goTo, changeX, changeY, xPosition, random, keyPressed,
  touching, eq, lt, gt, and, not, sub, add, mul, join2, round, repeatUntil, wait, hide, show, front, timer, resetTimer, cloneOf, whenClone,
  deleteClone, whenClicked, broadcast, whenReceive, startSound, setSize, changeSize, changeGhost, clearGraphicEffects, colorEffect, glide,
  rotationStyle, pointIn, whenTimerOver, sounds, face,
} from './blocks.mjs';

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

// ===== Robot Waiter ==========================================================================
// Tables are at x = -70, 55 and 180 (table × 125 − 195); the kitchen is at x = -190. Wooden walls
// between them reach down to y = 0, and the robot drives along the aisle at y = -60.
export const WOOD = '#92400e';
const rect = (x1, y1, x2, y2, fill, extra = '') => `<rect x="${x1 + 240}" y="${180 - y2}" width="${x2 - x1}" height="${y2 - y1}" fill="${fill}" ${extra}/>`;
export const RESTAURANT = svg(480, 360, `${rect(-240, -180, 240, 180, '#fef3c7')}
${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${i * 45 + 22} H480" stroke="#fde68a" stroke-width="2"/>`).join('')}
${rect(-240, -90, 240, -30, '#fde68a')}
${[-136, -14, 112].map((x) => rect(x, 0, x + 12, 180, WOOD)).join('')}
${rect(-240, 170, 240, 180, WOOD)}${rect(-240, -180, 240, -170, WOOD)}${rect(-240, -180, -230, 180, WOOD)}${rect(230, -180, 240, 180, WOOD)}
${rect(-90, -150, 10, -115, WOOD)}${rect(60, -150, 160, -115, WOOD)}
<g font-family="Arial, sans-serif" font-weight="bold" text-anchor="middle">${[-70, 55, 180].map((x, i) => `${rect(x - 34, 72, x + 34, 118, WOOD)}<circle cx="${x + 240}" cy="85" r="15" fill="#fff"/><text x="${x + 240}" y="92" font-size="20" fill="#92400e">${i + 1}</text>`).join('')}
<text x="50" y="50" font-size="15" fill="#92400e">KITCHEN</text></g>`);
const robot = (plate) => svg(40, 46, `<rect x="9" y="4" width="22" height="16" rx="6" fill="#14b8a6" stroke="#0f766e" stroke-width="2"/>
<circle cx="16" cy="12" r="2.5" fill="#fff"/><circle cx="24" cy="12" r="2.5" fill="#fff"/>
<rect x="11" y="21" width="18" height="17" rx="4" fill="#6366f1" stroke="#4338ca" stroke-width="2"/>
<circle cx="14" cy="41" r="4" fill="#334155"/><circle cx="26" cy="41" r="4" fill="#334155"/>
${plate ? '<path d="M24 26 H38" stroke="#0f766e" stroke-width="3"/><ellipse cx="33" cy="23" rx="7" ry="2.5" fill="#fff" stroke="#64748b"/><path d="M27 21 a6 6 0 0 1 12 0 z" fill="#f97316"/>' : '<path d="M29 26 L35 32" stroke="#0f766e" stroke-width="3"/>'}`);
const kitchen = svg(64, 50, `<rect x="2" y="12" width="60" height="36" rx="5" fill="#e2e8f0" stroke="#475569" stroke-width="3"/>
<rect x="10" y="24" width="44" height="18" rx="3" fill="#fb923c" stroke="#7c2d12" stroke-width="2"/><path d="M18 9 q4 -5 0 -8 M32 9 q4 -5 0 -8 M46 9 q4 -5 0 -8" stroke="#94a3b8" stroke-width="2" fill="none"/>`);
const customer = svg(34, 34, `<circle cx="17" cy="17" r="15" fill="#fcd34d" stroke="#92400e" stroke-width="2.5"/><circle cx="12" cy="14" r="2.2" fill="#1f2937"/><circle cx="22" cy="14" r="2.2" fill="#1f2937"/><ellipse cx="17" cy="23" rx="4.5" ry="3.5" fill="#b91c1c"/>`);

const ORDERS = 5;
// checksPlate: false plants the bug (the robot "serves" food it does not have).
function waiter(base, { withVoice = false, checksPlate = true } = {}) {
  const p = new Project();
  if (withVoice) p.useExtension('blockmlVoice', base + 'voice.js');
  p.addStage([p.costume('restaurant', RESTAURANT, [240, 180])]);
  const hitWood = () => bool('sensing_touchingcolor', { COLOR: { color: WOOD } });
  const step = (key, there, back, dir) => ifThen(keyPressed(key), ...(dir ? [pointIn(dir)] : []), there, ifThen(hitWood(), back));
  const message = () => join2(join2('5 meals in ', v('time')), ' seconds!');
  const jobs = [
    // At the kitchen with empty hands: pick up a plate.
    ifThen(and(touching('Kitchen'), eq(v('carrying'), 0)),
      set('carrying', 1), costume('with plate'), startSound('catch')),
    // At the customer with a plate: serve it.
    ifThen(checksPlate ? and(touching('Customer'), eq(v('carrying'), 1)) : touching('Customer'),
      set('carrying', 0), costume('empty'), change('served', 1), startSound('chime'), { op: 'event_broadcastandwait', inputs: { BROADCAST_INPUT: { broadcast: 'next order' } } }),
    ifThen(eq(v('served'), ORDERS),
      set('time', round(timer())), startSound('win'),
      ...(withVoice ? [{ op: 'blockmlVoice_speak', inputs: { TEXT: message() } }] : []),
      sayFor(message(), 3), stopAll),
  ];
  const setUp = [flag, front, rotationStyle('left-right'), pointIn(90), goTo(-8, -60), costume('empty'), set('carrying', 0), set('served', 0), resetTimer, broadcast('next order')];
  const scripts = withVoice ? [
    [...setUp, forever(...jobs)],
    // Driving: down to the aisle, along it, then up to the place. The robot plans the route.
    [flag, set('target x', -8), forever(
      ifThen(not(eq(xPosition(), v('target x'))),
        glide(0.5, xPosition(), -60), glide(1, v('target x'), -60), glide(0.5, v('target x'), 25)))],
    [flag,
      { op: 'blockmlVoice_listenFor', inputs: { WORDS: 'kitchen one two three' } },
      { op: 'blockmlVoice_startListening' },
      say('Loading the voice AI…'), waitUntil(bool('blockmlVoice_isReady')), sayFor('Say kitchen, one, two or three!', 2),
      forever(
        // The AI hears a word; our code knows where that place is.
        ...[['kitchen', -190], ['one', -70], ['two', 55], ['three', 180]].map(([w, x]) => ifThen(bool('blockmlVoice_heardWord', { WORD: w }), set('target x', x))),
        { op: 'blockmlVoice_clearHeard' })],
  ] : [[...setUp, forever(
    step('right arrow', changeX(4), changeX(-4), 90), step('left arrow', changeX(-4), changeX(4), -90),
    step('up arrow', changeY(4), changeY(-4)), step('down arrow', changeY(-4), changeY(4)), ...jobs)]];
  // First in the list, so the editor opens on its scripts.
  p.addSprite('Robot', [p.costume('empty', robot(false), [20, 23]), p.costume('with plate', robot(true), [20, 23])], scripts,
    { x: -8, y: -60, rotationStyle: 'left-right', sounds: sounds(p, 'catch', 'chime', 'win') });
  p.addSprite('Kitchen', [p.costume('kitchen', kitchen, [32, 25])], [], { x: -186, y: 62 });
  p.addSprite('Customer', [p.costume('hungry', customer, [17, 17])], [
    [whenReceive('next order'), set('table', random(1, 3)), goTo(sub(mul(v('table'), 125), 195), 50), colorEffect(random(-15, 15)), say(join2('Table ', v('table')))],
  ], { x: 55, y: 50 });
  p.showVariable('served', { x: 5, y: 300 });
  p.showVariable('carrying', { x: 5, y: 328 });
  if (withVoice) p.showVariable('target x', { x: 360, y: 328 });
  return p;
}

const waiterCard = {
  slug: 'robot-waiter', kicker: 'Stage 1A · Games, then AI', title: 'Robot Waiter',
  objective: 'I can drive a robot round obstacles, use a variable to remember what it is doing, and send it to a place with my voice.',
  coding: ['events', 'forever loop', 'if', 'and', 'collision (touching colour)', 'a state variable', 'coordinates', 'broadcast', 'timer', 'costumes'],
  ai: ['speech-to-text', 'a word list (grammar)', 'text-to-speech'],
  materials: ['Laptop with a microphone (the built-in one is fine)', 'A quiet-ish room, then a noisy one for the fail-test'],
  sessions: [
    { title: 'Session 1: drive and serve', steps: [
      'Open <b>Basic game</b>. Drive with the arrow keys: fetch a plate at the kitchen, take it to the customer. Serve five meals as fast as you can.',
      '<b>Collision</b>: find <code>if touching colour (brown)</code> → step back. Why the same number of steps?',
      '<b>State</b>: watch <code>carrying</code>. When is it 0? When is it 1? Which two blocks change it?',
      '<b>and</b>: the robot serves only if it touches the customer <b>and</b> carrying = 1. What if you take out one half?',
      '<b>Coordinates</b>: click the Customer. <code>table × 125 − 195</code> gives the x of each table. Work it out for 1, 2 and 3.',
      '<b>Messages</b>: who sends <i>next order</i>? Who receives it?'] },
    { title: 'Session 2: say where to go (AI)', say: '“This AI learnt from thousands of hours of voices. It turns your sound into the most likely word on our list.”', steps: [
      'Open <b>AI version</b> and allow the microphone. The first time, the voice AI (40 MB) takes a moment to load; after that it works without internet.',
      'Say <b>“kitchen”</b>, then the number of the hungry table. The robot plans its own route: down, along, up.',
      'Find the listening script. Each word becomes a number, <code>target x</code>. The AI hears; our code decides.',
      'Serve five meals: the game <b>speaks</b> your time.'] },
  ],
  failTests: ['Mumble or whisper “two”. Say it with music on.', 'Say words that sound close: “tree”, “won”, “chicken”.', 'Two people call different tables at once.', 'Say “table two please”. Does the robot still understand?'],
  misconceptions: [
    ['The computer understands what a kitchen is.', 'It matches sounds to a word. Our code turns the word into a place: x = −190.'],
    ['The robot can see that it is holding a plate.', 'It only knows what the variable <i>carrying</i> says. Forget to change it, and the robot is wrong.'],
    ['The robot knows where the tables are.', 'It only checks if it touches that exact brown.']],
  bug: {
    symptom: 'In <b>Fix the bug</b>, the robot gets a point at every customer without ever going to the kitchen.',
    hints: ['Watch <code>carrying</code> when it serves. Is it 1?', 'What two things must be true before a robot can serve?'],
    answer: 'The serving <b>if</b> only checks <code>touching Customer</code>. It must be <code>touching Customer and carrying = 1</code>.',
  },
  challenges: ['Lose a meal: if the robot bumps into wood while carrying, the plate falls (carrying = 0).', 'A second waiter for a friend with the keys W, A, S, D.', 'Give each customer 15 seconds. After that they leave, and you lose a point.'],
  app: ['Save, then open blockml.codeai.ltd → <b>Export Scratch Games to App</b> and add the project.', 'The arrow keys become an on-screen D-pad. The AI version asks for the microphone.'],
  offline: ['After the first visit, the voice AI needs no internet.', 'No microphone: play the basic game with the arrow keys.'],
};

// ===== Ocean Clean-Up ========================================================================
const OCEAN = svg(480, 360, `<defs><linearGradient id="o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#1e3a8a"/></linearGradient></defs>
<rect width="480" height="360" fill="url(#o)"/><path d="M0 325 q60 -25 120 0 t120 0 t120 0 t120 0 V360 H0 Z" fill="#fde68a"/>
<g stroke="#16a34a" stroke-width="7" fill="none" stroke-linecap="round"><path d="M50 335 q-14 -25 0 -45 q12 -20 0 -40"/><path d="M430 335 q14 -25 0 -45 q-12 -20 0 -40"/><path d="M405 335 q-10 -15 0 -32"/></g>
<g fill="#bae6fd" opacity=".6"><circle cx="110" cy="90" r="5"/><circle cx="118" cy="70" r="3"/><circle cx="330" cy="150" r="6"/><circle cx="340" cy="128" r="3"/></g>`);
export const THINGS = {
  bottle: svg(56, 56, '<g transform="rotate(35 28 28)"><rect x="19" y="16" width="18" height="34" rx="6" fill="#a7f3d0" stroke="#047857" stroke-width="2.5"/><rect x="23" y="6" width="10" height="11" fill="#ef4444" stroke="#7f1d1d" stroke-width="2"/><rect x="19" y="27" width="18" height="10" fill="#fff"/></g>'),
  bag: svg(56, 56, '<path d="M14 20 q-4 28 4 30 h20 q8 -2 4 -30 z" fill="#f8fafc" stroke="#64748b" stroke-width="2.5"/><path d="M18 21 q0 -15 7 -15 t5 15 M29 21 q-1 -15 5 -15 t5 15" fill="none" stroke="#64748b" stroke-width="2.5"/>'),
  can: svg(56, 56, '<g transform="rotate(-25 28 28)"><rect x="17" y="12" width="22" height="32" fill="#f43f5e" stroke="#881337" stroke-width="2.5"/><ellipse cx="28" cy="12" rx="11" ry="4" fill="#cbd5e1" stroke="#475569" stroke-width="2"/><path d="M18 30 q10 -8 20 0" stroke="#fff" stroke-width="4" fill="none"/></g>'),
  fish: svg(60, 40, '<path d="M44 20 L58 7 V33 Z" fill="#f97316" stroke="#7c2d12" stroke-width="2"/><ellipse cx="27" cy="20" rx="23" ry="14" fill="#fb923c" stroke="#7c2d12" stroke-width="2.5"/><path d="M30 7 q6 13 0 26" stroke="#fff" stroke-width="5" fill="none"/><circle cx="14" cy="16" r="3" fill="#111827"/>'),
  turtle: svg(66, 46, '<g fill="#86efac" stroke="#166534" stroke-width="2"><ellipse cx="10" cy="22" rx="8" ry="7"/><ellipse cx="24" cy="38" rx="9" ry="5" transform="rotate(30 24 38)"/><ellipse cx="50" cy="36" rx="9" ry="5" transform="rotate(-20 50 36)"/></g><ellipse cx="37" cy="21" rx="22" ry="16" fill="#16a34a" stroke="#14532d" stroke-width="2.5"/><path d="M27 13 h18 l6 9 l-6 9 h-18 l-6 -9 z" fill="none" stroke="#14532d" stroke-width="2"/><circle cx="7" cy="20" r="2" fill="#111827"/>'),
};
const net = svg(64, 64, '<circle cx="32" cy="32" r="27" fill="#ffffff" fill-opacity=".25" stroke="#facc15" stroke-width="5"/><path d="M12 22 H52 M8 32 H56 M12 42 H52 M22 12 V52 M32 8 V56 M42 12 V52" stroke="#fff" stroke-width="1.5"/>');
const board = svg(300, 80, '<rect x="3" y="3" width="294" height="74" rx="18" fill="#0b3d6d" stroke="#ffcc00" stroke-width="5"/><text x="150" y="51" font-family="Arial, sans-serif" font-size="32" font-weight="bold" text-anchor="middle" fill="#ffcc00">Time is up!</text>');

const SECONDS = 40;
// localKind: false plants the bug: one "kind" shared by every clone.
function ocean(base, { withSmile = false, localKind = true } = {}) {
  const p = new Project();
  if (withSmile) p.useExtension('blockmlFace', base + 'face.js');
  p.addStage([p.costume('ocean', OCEAN, [240, 180])], [
    [flag, resetTimer, set('score', 0), set('missed', 0), set('hurry', 0),
      repeatUntil(gt(timer(), SECONDS), set('time left', round(sub(SECONDS, timer())))),
      set('time left', 0), broadcast('time up')],
    [whenTimerOver(25), set('hurry', 2)]]);
  const picked = [
    // Kinds 1, 2 and 3 are rubbish; 4 and 5 are sea animals.
    ifElse(lt(v('kind'), 4), [startSound('catch'), change('score', 1)], [startSound('uhoh'), change('score', -3)]),
    { op: 'control_repeat', inputs: { TIMES: 4 }, substack: [changeSize(12), changeGhost(25)] },
    deleteClone];
  const scripts = [
    [flag, hide, repeatUntil(gt(timer(), SECONDS), cloneOf(), wait(random(0.5, 1.1)))],
    [whenClone, set('kind', random(1, 5)), { op: 'looks_switchcostumeto', inputs: { COSTUME: { reporter: v('kind'), shadow: { menu: 'looks_costume', field: 'COSTUME', value: 'bottle' } } } },
      set('speed', add(random(2, 4), v('hurry'))), clearGraphicEffects, setSize(random(80, 120)), goTo(230, random(-110, 130)), show,
      repeatUntil(lt(xPosition(), -225), changeX(sub(0, v('speed'))),
        ...(withSmile ? [ifThen(and(touching('Net'), gt(face.value('smile'), 50)), ...picked)] : [])),
      ifThen(lt(v('kind'), 4), change('missed', 1)),
      deleteClone],
    [whenReceive('time up'), deleteClone]];
  if (!withSmile) scripts.push([whenClicked, ...picked]);
  p.addSprite('Thing', Object.entries(THINGS).map(([n, s]) => p.costume(n, s, n === 'fish' ? [30, 20] : n === 'turtle' ? [33, 23] : [28, 28])), scripts,
    { x: 230, y: 0, visible: false, variables: localKind ? ['kind', 'speed'] : ['speed'], sounds: sounds(p, 'catch', 'uhoh') });
  if (withSmile) p.addSprite('Net', [p.costume('net', net, [32, 32])], [
    [flag, face.camera('on'), face.transparency(60), front,
      forever(ifElse(gt(face.count(), 0), [show, goTo(face.point('x', 'nose tip'), face.point('y', 'nose tip'))], [hide]))]]);
  p.addSprite('Board', [p.costume('time up', board, [150, 40])], [
    [flag, hide],
    [whenReceive('time up'), front, show,
      ifElse(gt(v('score'), 14), [sayFor(join2('The turtles say thank you! Score: ', v('score')), 3)], [sayFor(join2('Try again for 15! Score: ', v('score')), 3)]), stopAll],
  ], { visible: false });
  p.showVariable('score', { x: 5, y: 5 });
  p.showVariable('missed', { x: 5, y: 32 });
  p.showVariable('time left', { x: 360, y: 5 });
  return p;
}

const oceanCard = {
  slug: 'ocean-clean-up', kicker: 'Stage 1A · Games, then AI', title: 'Ocean Clean-Up',
  objective: 'I can make clones that each remember what they are, and control a net with my face.',
  coding: ['clones', 'random numbers', '"for this sprite only" variables', 'if / else', 'score', 'timer', 'when timer >', 'broadcast', 'effects'],
  ai: ['face detection', 'facial landmark points', 'threshold'],
  materials: ['Laptop with a webcam', 'Good light on your face (face the window, not your back to it)'],
  sessions: [
    { title: 'Session 1: clean the sea', steps: [
      'Open <b>Basic game</b>. Click the rubbish (+1) and leave the fish and turtles alone (−3). You have 40 seconds. Can you reach 15?',
      '<b>Clones</b>: find the script where the hidden Thing makes copies of itself. How often?',
      '<b>kind</b>: every clone picks 1 to 5. 1 bottle, 2 bag, 3 can, 4 fish, 5 turtle. How likely is rubbish? (3 out of 5)',
      '<b>if / else</b>: <code>kind &lt; 4</code> means rubbish. What happens in the else part?',
      'Look at the variables <code>kind</code> and <code>speed</code>: they are <b>for this sprite only</b>. Why must each clone have its own?',
      'After 25 seconds everything drifts faster. Find the event that does it.'] },
    { title: 'Session 2: smile to scoop (AI)', say: '“This AI learnt from many photos of faces where to put dots on eyes, nose and mouth.”', steps: [
      'Open <b>AI version</b> and allow the camera. The net follows your <b>nose</b>; <b>smile</b> to scoop.',
      'A fish swims into the net: relax your mouth! Smiling all the time costs points.',
      'Find <code>smile of face 1 &gt; 50</code>. 50 is the <b>threshold</b>. Try 20 and 90.',
      'Which two things must both be true to scoop? Find the <b>and</b>.'] },
  ],
  failTests: ['Dim the lights, or sit with a bright window behind you.', 'Cover your mouth with your hand.', 'Open your mouth wide without smiling.', 'Hold up a photo of a smiling face.'],
  misconceptions: [
    ['The computer sees a bottle and knows it is rubbish.', 'It only knows the number <i>kind</i>. We decided that 1, 2 and 3 mean rubbish.'],
    ['The AI knows I am happy.', 'It measures the shape of your mouth. A pretend smile counts just the same.'],
    ['All clones share everything.', 'Only “for all sprites” variables are shared; “for this sprite only” gives each clone its own.']],
  bug: {
    symptom: 'In <b>Fix the bug</b>, clicking a bottle sometimes costs 3 points, and clicking a fish sometimes scores.',
    hints: ['The scripts are the same as in the working game. What else can be different?', 'Right-click the <b>kind</b> variable → rename… Look at the note: is it for all sprites or for this sprite only?'],
    answer: '<code>kind</code> was made <b>for all sprites</b>, so every new clone changes it for all the others. Delete it and make it again <b>for this sprite only</b>.',
  },
  challenges: ['A rare treasure chest (kind 6) worth 5 points.', 'Things that bob up and down as they drift.', 'AI version: open your mouth instead of smiling. Which is easier to control?'],
  app: ['Save, then open blockml.codeai.ltd → <b>Export Scratch Games to App</b> and add the project.', 'Basic game: tap the rubbish. AI version: the app asks to use the front camera.'],
  offline: ['After the first visit, the face AI needs no internet.', 'No camera: play the basic game with the mouse.'],
};

/** [{ card, files: { 'basic.sb3': Project, … } }] in teaching order. */
export const stage1aGames = (base) => [
  { card: waiterCard, files: { 'basic.sb3': waiter(base), 'ai.sb3': waiter(base, { withVoice: true }), 'fix-the-bug.sb3': waiter(base, { checksPlate: false }) } },
  { card: oceanCard, files: { 'basic.sb3': ocean(base), 'ai.sb3': ocean(base, { withSmile: true }), 'fix-the-bug.sb3': ocean(base, { localKind: false }) } },
];
