// The two Stage 1B AI projects made for Level 1 (Explorer 1B, chapters 7 and 8): Voice Notebook and
// Drone Delivery. They take the place of the voice assistant (AI 8) and the falling-character hand
// game (AI 21) in the Level 1 course, because the Class 5 course already has voice commands and a
// "raise your hand to fly" game. (The old sessions stay at /lessons/ai/ as they are.)
// Each has a basic version (typing / mouse), an AI version and a fix-the-bug version; the basic and
// the AI version differ only in the script that brings the input in. Used by build-stage1b.mjs.
import { Project, op, bool, v } from './sb3.mjs';
import {
  flag, forever, ifThen, ifElse, waitUntil, stopAll, set, change, say, sayFor, costume, goTo, changeX, changeY, xPosition, yPosition, goToSprite,
  random, touching, eq, lt, gt, and, or, not, sub, div, join2, round, repeatUntil, wait, hide, show, timer, resetTimer, current,
  broadcast, broadcastAndWait, whenReceive, startSound, propertyOf, sounds, addTo, deleteOf, itemNumberOf, listContains, mouseX, mouseY, mouseDown,
} from './blocks.mjs';

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const repeat = (times, ...body) => ({ op: 'control_repeat', inputs: { TIMES: times }, substack: body });
const joinAll = (...parts) => parts.reduceRight((acc, part) => (acc === null ? part : join2(part, acc)), null);
const abs = (n) => op('operator_mathop', { NUM: n }, { OPERATOR: 'abs' });
const listItem = (list, index) => op('data_itemoflist', { INDEX: index }, { LIST: list });
const listLength = (list) => op('data_lengthoflist', {}, { LIST: list });
const clearList = (list) => ({ op: 'data_deletealloflist', fields: { LIST: list } });
const lengthOf = (text) => op('operator_length', { STRING: text });
const letter = (n, text) => op('operator_letter_of', { LETTER: n, STRING: text });
const contains = (text, part) => bool('operator_contains', { STRING1: text, STRING2: part });
const ask = (q) => ({ op: 'sensing_askandwait', inputs: { QUESTION: q } });
const answer = () => op('sensing_answer');

// ===== Voice Notebook ========================================================================
export const TIGER = svg(90, 110, `<circle cx="20" cy="20" r="11" fill="#f97316" stroke="#9a3412" stroke-width="3"/><circle cx="70" cy="20" r="11" fill="#f97316" stroke="#9a3412" stroke-width="3"/>
<rect x="10" y="20" width="70" height="54" rx="18" fill="#f97316" stroke="#9a3412" stroke-width="3"/><path d="M45 21 V28 M34 21 V27 M56 21 V27 M11 40 H18 M11 52 H18 M79 40 H72 M79 52 H72" stroke="#431407" stroke-width="4" stroke-linecap="round"/><rect x="18" y="28" width="54" height="38" rx="12" fill="#fff7ed"/>
<circle cx="35" cy="45" r="5" fill="#0f172a"/><circle cx="55" cy="45" r="5" fill="#0f172a"/><path d="M35 55 Q45 63 55 55" stroke="#0f172a" stroke-width="3" fill="none" stroke-linecap="round"/>
<rect x="16" y="78" width="58" height="30" rx="4" fill="#fde047" stroke="#a16207" stroke-width="2.5"/><path d="M24 87 H66 M24 94 H66 M24 101 H50" stroke="#a16207" stroke-width="2"/>`);
const KITCHEN = svg(480, 360, `<rect width="480" height="360" fill="#fef3c7"/><rect y="285" width="480" height="75" fill="#d6a56b"/><rect y="285" width="480" height="8" fill="#92602c"/>
<rect x="330" y="30" width="120" height="90" rx="6" fill="#bae6fd" stroke="#fff" stroke-width="8"/><path d="M390 34 V116 M334 75 H446" stroke="#fff" stroke-width="5"/>
<g stroke="#92602c" stroke-width="2"><rect x="200" y="255" width="34" height="32" rx="5" fill="#ef4444"/><rect x="240" y="245" width="26" height="42" rx="5" fill="#16a34a"/><rect x="272" y="260" width="38" height="27" rx="5" fill="#f97316"/></g>`);

const voice = {
  speak: (t) => ({ op: 'blockmlVoice_speakAndWait', inputs: { TEXT: t } }),
  start: { op: 'blockmlVoice_startListening' },
  any: { op: 'blockmlVoice_listenForAny' },
  heard: () => op('blockmlVoice_whatIHeard'),
  heardWord: (w) => bool('blockmlVoice_heardWord', { WORD: w }),
  forget: { op: 'blockmlVoice_clearHeard' },
  ready: () => bool('blockmlVoice_isReady'),
};
const chain = (cases, last) => cases.reduceRight((rest, [test, body]) => [ifElse(test, body, rest)], last);

// removeFirst plants the bug: "remove" always takes off item 1.
// The words were chosen by testing: the voice AI hears "add" as "and" and "Sunny" as "sonny", but gets
// "tiger" and "remember" right.
function notebook(base, { withVoice = false, removeFirst = false } = {}) {
  const p = new Project();
  if (withVoice) p.useExtension('blockmlVoice', base + 'voice.js');
  p.addStage([p.costume('kitchen', KITCHEN, [240, 180])]);
  const listen = withVoice
    ? [whenReceive('listen'), say(v('reply')), voice.speak(v('reply')), voice.forget,
      waitUntil(voice.heardWord('tiger')),
      // Just "Tiger"? Then wait for the rest.
      ifThen(eq(voice.heard(), 'tiger'), say('Yes?'), voice.speak('Yes?'), voice.forget, waitUntil(not(eq(voice.heard(), '')))),
      set('sentence', voice.heard())]
    : [whenReceive('listen'), ask(v('reply')), set('sentence', answer())];
  const nothing = eq(listLength('notes'), 0);
  p.addSprite('Tiger', [p.costume('tiger', TIGER, [45, 55])], [
    [flag,
      ...(withVoice ? [say('Loading my ears…'), voice.any, voice.start, waitUntil(voice.ready()), set('reply', 'Hello! Say: Tiger, remember milk.')] : [set('reply', 'Hello! Type: remember milk')]),
      forever(
        broadcastAndWait('listen'), broadcastAndWait('understand'),
        ...(withVoice ? [ifThen(eq(v('command'), 'tiger'), set('sentence', v('details')), broadcastAndWait('understand'))] : []),
        broadcastAndWait('do it'))],
    listen,
    // The first word is the command; everything after the first space is the details.
    [whenReceive('understand'), set('command', ''), set('details', ''), set('i', 1),
      repeatUntil(or(eq(letter(v('i'), v('sentence')), ' '), gt(v('i'), lengthOf(v('sentence')))),
        set('command', join2(v('command'), letter(v('i'), v('sentence')))), change('i', 1)),
      change('i', 1), // jump over the space
      repeatUntil(gt(v('i'), lengthOf(v('sentence'))),
        set('details', join2(v('details'), letter(v('i'), v('sentence')))), change('i', 1))],
    [whenReceive('do it'), ...chain([
      [eq(v('command'), 'remember'), [
        ifElse(eq(v('details'), ''), [set('reply', 'Remember what?')],
          [ifElse(listContains('notes', v('details')), [set('reply', joinAll(v('details'), ' is already there.'))],
            [addTo('notes', v('details')), set('reply', joinAll('I wrote down ', v('details'), '.'))])])]],
      [eq(v('command'), 'remove'), [
        ifElse(listContains('notes', v('details')),
          [deleteOf('notes', removeFirst ? 1 : itemNumberOf('notes', v('details'))), set('reply', joinAll('I took off ', v('details'), '.'))],
          [set('reply', joinAll('I can’t find ', v('details'), '.'))])]],
      [eq(v('command'), 'read'), [
        ifElse(nothing, [set('reply', 'Your notebook is empty.')],
          [set('reply', 'You have: '), set('i', 1),
            repeat(listLength('notes'), set('reply', joinAll(v('reply'), listItem('notes', v('i')), ', ')), change('i', 1))])]],
      [eq(v('command'), 'clear'), [
        set('reply', withVoice ? 'Clear everything? Say: Tiger, yes. Or: Tiger, no.' : 'Clear everything? Type yes or no.'), broadcastAndWait('listen'),
        ifElse(contains(v('sentence'), 'yes'), [clearList('notes'), set('reply', 'All gone.')], [set('reply', 'I kept everything.')])]],
      [eq(v('command'), 'time'), [set('reply', joinAll('It is ', current('HOUR'), ' ', current('MINUTE'), '.'))]],
    ], [set('reply', joinAll('I don’t know the word ', v('command'), ' yet.'))])],
  ], { x: 120, y: -55 });
  p.showList('notes', { x: 5, y: 95, width: 150, height: 170 });
  p.showVariable('sentence', { x: 5, y: 5 });
  p.showVariable('command', { x: 5, y: 32 });
  p.showVariable('details', { x: 5, y: 59 });
  return p;
}

const notebookCard = {
  slug: 'voice-notebook', kicker: 'Stage 1B · AI you teach', title: 'Voice Notebook',
  objective: 'I can split a sentence into a command and its details, and build a voice helper that listens, understands, acts and answers.',
  coding: ['strings: letter of, length, join', 'lists: add, delete, item number', 'if / else chain', 'broadcast and wait', 'asking before deleting'],
  ai: ['speech to text', 'wake word', 'command and details', 'text to speech', 'on the laptop or in the cloud'],
  materials: ['Laptop with a microphone and speakers', 'A quiet-ish room'],
  sessions: [
    { title: 'Session 1: understand a sentence', say: '“You say: remember two green mangoes. Which word tells the helper what to do? Which words tell it what to write?”', steps: [
      'Open <b>Basic version</b>. Type <code>remember milk</code>, then <code>remember bread</code>, then <code>read</code>.',
      'Watch <code>sentence</code>, <code>command</code> and <code>details</code> on the stage. Where is the cut?',
      'Try <code>remove milk</code>, <code>time</code> and <code>clear</code>. Why does Tiger ask again before it clears?',
      'Find the script <b>when I receive understand</b>. Be the computer: do <code>call mum</code> letter by letter on paper.',
      'Add a new command: <code>count</code> says how many notes there are.'] },
    { title: 'Session 2: give it ears and a voice (AI)', steps: [
      'Open <b>AI version</b> and allow the microphone. Wait until Tiger speaks.',
      'Say “<b>Tiger, remember milk</b>”. Then “Tiger, read”. Then only “Tiger”, and wait for “Yes?”.',
      'Compare the two projects. Which script is different? (Only <b>when I receive listen</b>, and the wake word.)',
      'Read the <code>sentence</code> each time. When Tiger does the wrong thing, did it hear wrongly, or understand wrongly?'] },
  ],
  failTests: ['Say “Hey Tiger, remember milk”. Which word becomes the command?', 'Make <b>add</b> a second word for <b>remember</b>, and say “Tiger, add bread”. What does it hear?', 'Remember something with a name the AI does not know, such as “jalebi”.', 'Speak from far away, or while others talk.', 'Say “Tiger, please remember milk”.'],
  misconceptions: [
    ['The AI understands what I want.', 'The AI only turns sound into words. Our script finds the command, and our rules decide what to do.'],
    ['It did the wrong thing, so the AI is bad.', 'Look at <b>sentence</b> first. If the words are right, the mistake is in our rules.'],
    ['Every voice helper sends my voice away.', 'Tiger works on this laptop. Many big assistants do use the cloud: always find out.']],
  bug: {
    symptom: 'In <b>Fix the bug</b>, remember milk, bread and eggs. Then type <code>remove eggs</code>. Tiger says “I took off eggs”, but the milk is gone!',
    hints: ['Which item was taken off: the first, the second or the third? Try <code>remove bread</code> too.', 'Look at the <b>delete</b> block. How should it find out which number eggs has?'],
    answer: 'It always deletes item <b>1</b>. It must delete the <b>item # of details in notes</b>.',
  },
  challenges: ['<b>count</b>: say how many notes there are.', '<b>Polite words</b>: if the command is “please”, cut again, just like “tiger”.', '<b>first</b>: put an urgent note at the top of the list (insert at 1).'],
  app: ['Save, then open blockml.codeai.ltd → <b>Export Scratch Games to App</b> and add the project. The app asks for the microphone and speaks with the phone’s voice.'],
  offline: ['After the first visit the voice AI needs no internet. Your voice never leaves the laptop.', 'No microphone: the basic version works by typing.'],
};

// ===== Drone Delivery =========================================================================
const rotor = (x) => `<rect x="${x - 2}" y="8" width="4" height="12" fill="#334155"/><ellipse cx="${x}" cy="8" rx="17" ry="3.5" fill="#94a3b8" stroke="#475569" stroke-width="1.5"/>`;
const box = (x, y) => `<rect x="${x}" y="${y}" width="28" height="24" rx="2" fill="#d6a56b" stroke="#78350f" stroke-width="2.5"/><path d="M${x + 14} ${y} V${y + 24} M${x} ${y + 9} H${x + 28}" stroke="#dc2626" stroke-width="3"/>`;
const droneBody = `<rect x="14" y="18" width="62" height="6" rx="3" fill="#334155"/>${rotor(18)}${rotor(72)}<rect x="28" y="14" width="34" height="20" rx="9" fill="#2563eb" stroke="#1e3a8a" stroke-width="2.5"/><circle cx="45" cy="25" r="5" fill="#ecfeff" stroke="#0f172a" stroke-width="2"/><path d="M32 34 L26 42 M58 34 L64 42" stroke="#334155" stroke-width="3" stroke-linecap="round"/>`;
export const DRONE = {
  empty: svg(90, 70, droneBody),
  carrying: svg(90, 70, droneBody + box(31, 38)),
  parcel: svg(32, 28, box(2, 2)),
  house: svg(90, 76, '<path d="M4 34 L45 4 L86 34 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="3" stroke-linejoin="round"/><rect x="12" y="34" width="66" height="40" fill="#fef3c7" stroke="#92400e" stroke-width="3"/><rect x="37" y="48" width="16" height="26" fill="#92400e"/><rect x="18" y="44" width="12" height="12" fill="#7dd3fc" stroke="#92400e" stroke-width="2"/><rect x="60" y="44" width="12" height="12" fill="#7dd3fc" stroke="#92400e" stroke-width="2"/>'),
  tower: svg(60, 60, '<rect x="6" y="14" width="48" height="34" rx="12" fill="#14b8a6" stroke="#0f766e" stroke-width="3"/><rect x="13" y="20" width="34" height="22" rx="8" fill="#ecfeff"/><circle cx="23" cy="31" r="3.5" fill="#0f172a"/><circle cx="37" cy="31" r="3.5" fill="#0f172a"/><path d="M12 14 H48 L42 5 H18 Z" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="2"/>'),
  valley: svg(480, 360, `<rect width="480" height="360" fill="#bae6fd"/><path d="M0 230 L90 120 L170 215 L270 95 L380 220 L480 140 V360 H0 Z" fill="#a7b9cf"/><path d="M90 120 L72 143 L90 150 L108 142 Z M270 95 L248 122 L270 132 L294 121 Z" fill="#fff"/>
<path d="M0 260 Q240 225 480 262 V360 H0 Z" fill="#86efac"/><rect y="336" width="480" height="24" fill="#4ade80"/>
<rect x="62" y="228" width="56" height="110" fill="#cbd5e1" stroke="#475569" stroke-width="3"/><path d="M62 338 L118 228 M118 338 L62 228" stroke="#94a3b8" stroke-width="3"/><rect x="50" y="218" width="80" height="12" rx="3" fill="#475569"/>`),
};
export const DELIVERIES = 5;
const hand = {
  camera: (state) => ({ op: 'blockmlHands_setCamera', fields: { STATE: state } }),
  transparency: (n) => ({ op: 'blockmlHands_setTransparency', inputs: { VALUE: n } }),
  count: () => op('blockmlHands_numberOfHands'),
  wrist: (axis) => op('blockmlHands_handPoint', { INDEX: 1 }, { AXIS: axis, POINT: 'wrist' }),
  shows: (g) => bool('blockmlHands_handIs', { INDEX: 1 }, { GESTURE: g }),
};
const SHELF = [-150, -28];

// check: false plants the bug: the hand is read even when there is no hand (then x and y are 0).
function delivery(base, { withHand = false, check = true } = {}) {
  const p = new Project();
  if (withHand) p.useExtension('blockmlHands', base + 'hands.js');
  p.addStage([p.costume('valley', DRONE.valley, [240, 180])]);
  const readHand = [set('seen', 'yes'), set('hand x', hand.wrist('x')), set('hand y', hand.wrist('y')),
    ifThen(hand.shows('fist'), set('grip', 'closed')), ifThen(hand.shows('open'), set('grip', 'open'))];
  // The only script that differs between the basic and the AI version.
  const pilot = withHand
    ? [flag, set('seen', 'no'), set('grip', 'open'), hand.camera('on'), hand.transparency(60),
      forever(...(check ? [ifElse(gt(hand.count(), 0), readHand, [set('seen', 'no')])] : readHand))]
    : [flag, set('grip', 'open'), forever(set('seen', 'yes'), set('hand x', mouseX()), set('hand y', mouseY()),
      ifElse(mouseDown(), [set('grip', 'closed')], [set('grip', 'open')]))];
  p.addSprite('Drone', [p.costume('empty', DRONE.empty, [45, 30]), p.costume('carrying', DRONE.carrying, [45, 30])], [
    pilot,
    [flag, goTo(-40, -140), costume('empty'), set('delivered', 0), set('broken', 0), set('lowest', 999),
      // Take off: the hand must rise 60 above the lowest place it has been.
      repeatUntil(gt(sub(v('hand y'), v('lowest')), 60),
        ifThen(and(eq(v('seen'), 'yes'), lt(v('hand y'), v('lowest'))), set('lowest', v('hand y')))),
      resetTimer, startSound('jump'), broadcast('fly')],
    [whenReceive('fly'), forever(
      ifElse(eq(v('seen'), 'yes'),
        [say(''), changeX(div(sub(v('hand x'), xPosition()), 8)), changeY(div(sub(v('hand y'), yPosition()), 8)), changeX(v('wind'))],
        [say('I can’t see your hand. Hovering…')]))],
    [whenReceive('fly'), forever(
      ifThen(and(eq(v('parcel'), 'waiting'), and(eq(v('grip'), 'closed'), touching('Parcel'))),
        set('parcel', 'carried'), costume('carrying'), startSound('pop')),
      ifThen(and(eq(v('parcel'), 'carried'), and(eq(v('grip'), 'open'), eq(v('seen'), 'yes'))),
        set('parcel', 'falling'), costume('empty'), broadcast('drop')))],
    [whenReceive('fly'), forever(set('wind', div(random(-15, 15), 10)), wait(3))],
  ], { x: -40, y: -140, sounds: sounds(p, 'jump', 'pop') });
  p.addSprite('Parcel', [p.costume('parcel', DRONE.parcel, [16, 14])], [
    [flag, set('parcel', 'waiting'), goTo(...SHELF), show, forever(ifThen(eq(v('parcel'), 'carried'), hide))],
    [whenReceive('drop'), goToSprite('Drone'), changeY(-20), show,
      repeatUntil(lt(yPosition(), -138), changeY(-6)),
      ifElse(lt(abs(sub(xPosition(), propertyOf('x position', 'House'))), 35),
        [change('delivered', 1), startSound('chime'), broadcast('next house')],
        [change('broken', 1), startSound('uhoh')]),
      wait(0.5), goTo(...SHELF), set('parcel', 'waiting')],
  ], { x: SHELF[0], y: SHELF[1], sounds: sounds(p, 'chime', 'uhoh') });
  p.addSprite('House', [p.costume('house', DRONE.house, [45, 38])], [
    [flag, goTo(120, -128)],
    [whenReceive('next house'), wait(0.4), goTo(random(-20, 180), -128)],
  ], { x: 120, y: -128 });
  p.addSprite('Tower', [p.costume('tower', DRONE.tower, [30, 30])], [
    [flag, say(withHand ? 'Show me your open hand, low down. Then lift it to take off!' : 'Mouse low down, then move it up to take off!')],
    [whenReceive('fly'), sayFor(withHand ? 'Make a fist to grab the parcel. Open your hand to drop it.' : 'Hold the mouse button to grab the parcel. Let go to drop it.', 4)],
    [whenReceive('fly'), waitUntil(eq(v('delivered'), DELIVERIES)), startSound('win'),
      sayFor(joinAll(DELIVERIES, ' parcels in ', round(timer()), ' seconds, ', v('broken'), ' broken!'), 4), stopAll],
  ], { x: -205, y: 90, sounds: sounds(p, 'win') });
  p.showVariable('delivered', { x: 375, y: 5 });
  p.showVariable('broken', { x: 375, y: 32 });
  p.showVariable('wind', { x: 5, y: 5 });
  p.showVariable('parcel', { x: 5, y: 32 });
  return p;
}

const deliveryCard = {
  slug: 'drone-delivery', kicker: 'Stage 1B · AI you teach', title: 'Drone Delivery',
  objective: 'I can fly a drone with my hand, make it move smoothly, and make it safe when the AI cannot see me.',
  coding: ['smooth following', 'remembering the lowest value', 'a state variable with three states', 'and', 'broadcast', 'simulation of wind'],
  ai: ['hand detection', 'hand position and hand shape', 'what to do when the AI sees nothing (fail-safe)'],
  materials: ['Laptop with a webcam', 'Good light on your hand, and space to move it'],
  sessions: [
    { title: 'Session 1: learn to fly', steps: [
      'Open <b>Basic version</b>. Put the mouse low down, then move it up: the drone takes off.',
      'Fly to the shelf on the tower. Hold the mouse button to grab the parcel. Fly over the house and let go. Deliver 5.',
      'Find the two blocks that divide by <b>8</b>. Try 1, then 30. Which one feels best?',
      'Watch <code>parcel</code>. Which three words does it show, and when does each one change?',
      'Watch <code>wind</code>. Why does the drone not stay exactly under the mouse?'] },
    { title: 'Session 2: fly with your hand (AI)', say: '“The hand AI does not know what a drone is. It gives the place of your wrist and the shape of your hand. The rest is our code.”', steps: [
      'Open <b>AI version</b> and allow the camera. Show your open hand low down, then lift it.',
      'Make a <b>fist</b> to grab. <b>Open</b> your hand to drop.',
      'Compare the two projects. Only one script of the Drone is different. Which one?',
      'While you carry a parcel, <b>hide your hand</b>. What does the drone do? Find the blocks that decide it.'] },
  ],
  failTests: ['Move your hand very fast.', 'Turn your hand sideways: is it still “open”?', 'Show two hands. Which one is the pilot?', 'Dim the lights.'],
  misconceptions: [
    ['The AI flies the drone.', 'The AI gives a place and a shape. Our blocks fly the drone.'],
    ['When there is no hand, the AI says “no hand” in x and y.', 'x and y are just 0, which is also a real place: the middle! Always ask for the <b>number of hands</b> first.'],
    ['Smoother is always better.', 'Very smooth also means very slow to react. Test to find the best number.']],
  bug: {
    symptom: 'In <b>Fix the bug</b> (it uses the camera), hide your hand while you fly. The drone races to the middle of the stage by itself!',
    hints: ['What are x and y of the wrist when there is no hand? Tick the blocks and look.', 'Compare the script that reads the hand with the AI version. Which question is missing?'],
    answer: 'The hand is read without asking <b>number of hands > 0</b> first. With no hand, x and y are 0, so the drone flies to the middle. Put the reading inside <b>if number of hands > 0 … else set seen to no</b>.',
  },
  challenges: ['<b>Careful!</b> A parcel dropped from too high breaks (above y = 0).', '<b>Battery</b>: it goes from 100 down to 0. Land on the tower to charge.', '<b>Come home</b>: if no hand is seen for 5 seconds, the drone flies back and lands by itself.'],
  app: ['Save, then open blockml.codeai.ltd → <b>Export Scratch Games to App</b> and add the project.', 'Basic version: your finger is the mouse. AI version: the app asks for the camera; stand the phone up and step back.'],
  offline: ['After the first visit, the hand AI needs no internet. No picture of your hand leaves the laptop.', 'No camera: play the basic version with the mouse.'],
};

/** [{ card, files }] in teaching order. */
export const stage1bAI = (base) => [
  { card: notebookCard, files: { 'basic.sb3': notebook(base), 'ai.sb3': notebook(base, { withVoice: true }), 'fix-the-bug.sb3': notebook(base, { removeFirst: true }) } },
  { card: deliveryCard, files: { 'basic.sb3': delivery(base), 'ai.sb3': delivery(base, { withHand: true }), 'fix-the-bug.sb3': delivery(base, { withHand: true, check: false }) } },
];
