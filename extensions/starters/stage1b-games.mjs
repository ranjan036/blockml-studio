// The two Stage 1B games made for Level 1 (Explorer 1B, chapters 1 and 3): Apple Factory and
// Ski Slalom. They take the place of Catch the Apple and Car Racing in the Level 1 course,
// because the Class 5 course already has a catching game and a race car. (The old games stay at
// /lessons/ as they are.) Each has a basic game, an AI version and a fix-the-bug version.
// Used by build-stage1b.mjs.
import { Project, op, v } from './sb3.mjs';
import { printPage } from './lesson-pages.mjs';
import {
  flag, forever, ifThen, ifElse, waitUntil, stopAll, set, change, say, sayFor, costume, costumeBy, goTo, changeX, changeY, setX, setY, xPosition, yPosition,
  random, keyPressed, touching, eq, lt, gt, and, or, not, sub, add, mul, div, join2, round, repeatUntil, wait, hide, show, front, timer, resetTimer,
  cloneOf, whenClone, deleteClone, whenClicked, whenKey, broadcast, broadcastAndWait, whenReceive, startSound, glide, propertyOf, sounds, img, pose,
} from './blocks.mjs';

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const repeat = (times, ...body) => ({ op: 'control_repeat', inputs: { TIMES: times }, substack: body });
const joinAll = (...parts) => parts.reduceRight((acc, part) => (acc === null ? part : join2(part, acc)), null);
const abs = (n) => op('operator_mathop', { NUM: n }, { OPERATOR: 'abs' });

// ===== Apple Factory =========================================================================
// The belt runs along y = 10. The arm is at x = 60; it can push an apple that is between x = 30 and 90.
const appleBody = (fill, edge, marks) => `<path d="M25 12 C18 4 2 8 4 26 C6 44 16 52 25 48 C34 52 44 44 46 26 C48 8 32 4 25 12 Z" fill="${fill}" stroke="${edge}" stroke-width="3"/>
<path d="M25 12 V3" stroke="#422006" stroke-width="3" stroke-linecap="round"/><path d="M26 7 C32 1 40 3 41 6 C36 10 30 10 26 7 Z" fill="#16a34a"/>${marks}`;
const shine = (c) => `<ellipse cx="15" cy="22" rx="4" ry="7" fill="${c}"/>`;
export const APPLES = {
  red: svg(50, 54, appleBody('#dc2626', '#7f1d1d', shine('#fca5a5'))),
  green: svg(50, 54, appleBody('#84cc16', '#3f6212', shine('#ecfccb'))),
  bad: svg(50, 54, appleBody('#a16207', '#422006', '<circle cx="17" cy="26" r="6" fill="#422006"/><circle cx="33" cy="34" r="5" fill="#422006"/><circle cx="29" cy="20" r="3.5" fill="#422006"/>')),
};
export const FACTORY = svg(480, 360, `<rect width="480" height="360" fill="#e0f2fe"/><rect y="300" width="480" height="60" fill="#cbd5e1"/>
<g fill="#fff" stroke="#94a3b8" stroke-width="4"><rect x="40" y="30" width="80" height="60"/><rect x="150" y="30" width="80" height="60"/></g>
<rect x="0" y="192" width="440" height="22" fill="#334155"/>${Array.from({ length: 11 }, (_, i) => `<circle cx="${20 + i * 40}" cy="203" r="8" fill="#94a3b8"/>`).join('')}
<rect x="270" y="186" width="60" height="6" fill="#facc15"/>
<path d="M255 262 h90 l-8 60 h-74 z" fill="#fdba74" stroke="#9a3412" stroke-width="4"/><text x="300" y="300" font-family="Arial, sans-serif" font-size="17" font-weight="bold" text-anchor="middle" fill="#7c2d12">JUICE</text>
<rect x="436" y="180" width="44" height="70" fill="#d97706" stroke="#78350f" stroke-width="4"/><text x="458" y="222" font-family="Arial, sans-serif" font-size="13" font-weight="bold" text-anchor="middle" fill="#fff">SHOP</text>`);
const arm = svg(50, 90, '<rect x="18" y="0" width="14" height="70" fill="#f59e0b" stroke="#78350f" stroke-width="3"/><rect x="3" y="66" width="44" height="20" rx="6" fill="#ef4444" stroke="#7f1d1d" stroke-width="3"/>');
const inspector = svg(70, 84, `<path d="M8 24 Q35 -8 62 24 Z" fill="#facc15" stroke="#854d0e" stroke-width="3"/><rect x="8" y="22" width="54" height="42" rx="13" fill="#14b8a6" stroke="#0f766e" stroke-width="3"/><rect x="15" y="29" width="40" height="28" rx="9" fill="#ecfeff"/>
<circle cx="27" cy="41" r="4" fill="#0f172a"/><circle cx="43" cy="41" r="4" fill="#0f172a"/><path d="M27 49 Q35 55 43 49" stroke="#0f172a" stroke-width="2.5" fill="none"/><rect x="18" y="66" width="34" height="16" rx="6" fill="#6366f1"/>`);
const truthButton = (label, fill) => svg(130, 40, `<rect x="2" y="2" width="126" height="36" rx="12" fill="${fill}" stroke="#0f172a" stroke-width="2.5"/><text x="65" y="26" font-family="Arial, sans-serif" font-size="16" font-weight="bold" text-anchor="middle" fill="#fff">${label}</text>`);

const APPLE_COUNT = 20;
const CARD_COUNT = 10;
const armScripts = [
  [flag, goTo(60, 105)],
  [whenReceive('push'), startSound('jump'), glide(0.1, 60, 60), glide(0.2, 60, 105)],
];
const factoryStage = (p) => p.addStage([p.costume('factory', FACTORY, [240, 180])]);
const appleCostumes = (p) => Object.entries(APPLES).map(([n, s]) => p.costume(n, s, [25, 27]));

// zone: 'or' plants the bug (every x is more than 30 OR less than 90, so every apple is pushed).
function factory(base, { zone = and } = {}) {
  const p = new Project();
  factoryStage(p);
  p.addSprite('Apple', appleCostumes(p), [
    [flag, hide, set('checked', 0), set('missed', 0), set('wasted', 0), set('speed', 3),
      repeat(APPLE_COUNT, cloneOf(), change('speed', 0.15), wait(random(1.2, 1.8)))],
    [whenClone,
      // Kinds 1 (red) and 2 (green) are good; 3 is bad.
      set('kind', random(1, 3)), set('pushed', 0), costumeBy(v('kind'), 'red'), goTo(-225, 12), show,
      repeatUntil(or(eq(v('pushed'), 1), gt(xPosition(), 212)), changeX(v('speed'))),
      ifElse(eq(v('pushed'), 1),
        [glide(0.3, xPosition(), -110), ifElse(lt(v('kind'), 3), [change('wasted', 1), startSound('uhoh')], [startSound('chime')])],
        [ifThen(eq(v('kind'), 3), change('missed', 1), startSound('uhoh'))]),
      change('checked', 1), deleteClone],
    [whenReceive('push'), ifThen(zone(gt(xPosition(), 30), lt(xPosition(), 90)), set('pushed', 1))],
  ], { x: -225, y: 12, visible: false, variables: ['kind', 'pushed'], sounds: sounds(p, 'uhoh', 'chime') });
  p.addSprite('Arm', [p.costume('arm', arm, [25, 45])], [
    ...armScripts, [whenKey('space'), broadcast('push')], [whenClicked, broadcast('push')],
  ], { x: 60, y: 105, sounds: sounds(p, 'jump') });
  p.addSprite('Inspector', [p.costume('inspector', inspector, [35, 42])], [
    [flag, sayFor('Push the bad apples off the belt!', 3), waitUntil(eq(v('checked'), APPLE_COUNT)),
      set('right', sub(sub(APPLE_COUNT, v('missed')), v('wasted'))),
      set('accuracy', mul(div(v('right'), APPLE_COUNT), 100)),
      startSound('win'), say(joinAll('You were right ', v('accuracy'), '% of the time!'))],
  ], { x: -170, y: -90, sounds: sounds(p, 'win') });
  p.showVariable('checked', { x: 365, y: 5 });
  p.showVariable('missed', { x: 365, y: 32 });
  p.showVariable('wasted', { x: 365, y: 59 });
  return p;
}

// The AI inspector: the student trains it, then tests it with ten cards and counts its mistakes.
function factoryAI(base) {
  const p = new Project();
  p.useExtension('blockmlImage', base + 'image.js');
  p.extensionStorage.blockmlImage = { version: 1, features: 'mobilenet_v2_100_224', classes: ['Good apple', 'Bad apple', 'Nothing'].map((name) => ({ name, samples: [] })) };
  factoryStage(p);
  p.addSprite('Inspector', [p.costume('inspector', inspector, [35, 42])], [
    [flag, set('right', 0), set('missed', 0), set('wasted', 0), set('asked', 0), set('decision', ''),
      img.camera('on'), img.transparency(50),
      ifThen(not(img.trained()), say('Train me first: good apples, bad apples, and nothing.'), img.openTrainer(), waitUntil(img.trained())),
      repeat(CARD_COUNT,
        set('truth', 'none'), say('Show me a card. Then press what it REALLY is.'),
        waitUntil(not(eq(v('truth'), 'none'))),
        broadcastAndWait('decide'), broadcastAndWait('count'), broadcastAndWait('move the apple')),
      startSound('win'), say(joinAll('I was right ', v('right'), ' times out of ', CARD_COUNT))],
    [whenReceive('decide'), img.classify(),
      // Not sure of either: a person must look.
      set('decision', 'ask'),
      ifThen(gt(img.confidence('Good apple'), 70), set('decision', 'pack')),
      ifThen(gt(img.confidence('Bad apple'), 70), set('decision', 'push')),
      say(joinAll('I decide: ', v('decision')))],
    [whenReceive('count'),
      ifElse(eq(v('decision'), 'ask'), [change('asked', 1)],
        [ifElse(eq(v('truth'), 'good'),
          [ifElse(eq(v('decision'), 'pack'), [change('right', 1)], [change('wasted', 1)])],
          [ifElse(eq(v('decision'), 'push'), [change('right', 1)], [change('missed', 1)])])])],
  ], { x: -170, y: -90, sounds: sounds(p, 'win') });
  p.addSprite('Apple', appleCostumes(p), [
    [flag, hide],
    [whenReceive('move the apple'), ifElse(eq(v('truth'), 'good'), [costume('red')], [costume('bad')]), goTo(-225, 12), show, glide(1, 60, 12),
      ifThen(eq(v('decision'), 'push'), broadcast('push'), glide(0.4, 60, -110)),
      ifThen(eq(v('decision'), 'pack'), glide(0.6, 212, 12)),
      ifThen(eq(v('decision'), 'ask'), sayFor('A person must check me!', 1)),
      hide],
  ], { x: -225, y: 12, visible: false });
  p.addSprite('Arm', [p.costume('arm', arm, [25, 45])], armScripts, { x: 60, y: 105, sounds: sounds(p, 'jump') });
  for (const [name, truth, key, x, fill] of [['Good', 'good', 'g', -20, '#16a34a'], ['Bad', 'bad', 'b', 120, '#b91c1c']]) {
    p.addSprite(`${name} button`, [p.costume('button', truthButton(`Really ${truth}`, fill), [65, 20])], [
      [whenClicked, set('truth', truth)], [whenKey(key), set('truth', truth)],
    ], { x, y: -155 });
  }
  ['right', 'missed', 'wasted', 'asked'].forEach((n, i) => p.showVariable(n, { x: 380, y: 5 + i * 27 }));
  return p;
}
const cardOf = (label, body) => `<div style="border:2px dashed #0b3d6d;border-radius:12px;padding:12px;text-align:center;break-inside:avoid">${body.replace('<svg ', '<svg style="width:150px;height:auto" ')}<div><b>${label}</b></div></div>`;
const turned = (body, deg) => body.replace('<svg ', `<svg style="transform:rotate(${deg}deg);width:130px;height:auto" `).replace(/<svg style="([^"]*)" /, '<svg data-t="1" style="$1" ');
const cardGrid = (cards) => `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;margin-bottom:8mm">${cards.map(([l, a, d]) => (d ? cardOf(l, turned(APPLES[a], d)).replace('<svg style="width:150px;height:auto" data-t="1" ', '<svg ') : cardOf(l, APPLES[a]))).join('')}</div>`;
const cardsPage = printPage('Apple Factory: training cards and test cards', 'Print and cut out. Train only with the training cards. Keep the ten test cards in an envelope until the test! Hold each card by its label, so your thumb hides the words: the AI must look at the apple, not at the writing.',
  `<h2>Training cards</h2>${cardGrid([['Good apple', 'red', 0], ['Good apple', 'red', -20], ['Good apple', 'red', 25], ['Bad apple', 'bad', 0], ['Bad apple', 'bad', 15], ['Bad apple', 'bad', -25]])}
<h2 style="break-before:page">Test cards (the AI has never seen these)</h2>${cardGrid([['Test: good', 'red', 40], ['Test: bad', 'bad', 45], ['Test: good', 'green', 0], ['Test: good', 'green', -20], ['Test: bad', 'bad', -45], ['Test: good', 'red', -40], ['Test: bad', 'bad', 70], ['Test: good', 'red', 65], ['Test: bad', 'bad', -70], ['Test: bad', 'bad', 160]])}`);

const factoryCard = {
  slug: 'apple-factory', kicker: 'Stage 1B · Games that learn', title: 'Apple Factory',
  objective: 'I can train an AI with my own examples, test it with cards it has never seen, and count its two kinds of mistakes.',
  coding: ['clones with their own variables', 'repeat until', 'and / or', 'broadcast', 'accuracy (percent)', 'if / else inside if / else'],
  ai: ['image classification', 'training data and test data', 'confidence', 'accuracy', 'two kinds of mistakes'],
  extraButtons: '<a class="btn light" href="cards.html" target="_blank" rel="noopener">🖨️ Print the apple cards</a>',
  materials: ['Laptop with a webcam', 'The printed apple cards: training cards and test cards (real apples work too)', 'An envelope to hide the test cards'],
  sessions: [
    { title: 'Session 1: you are the inspector', steps: [
      'Open <b>Basic game</b>. Press <b>space</b> (or click the arm) when a bad apple is over the yellow plate. Twenty apples pass, faster and faster.',
      'Read your score. <code>missed</code>: a bad apple went to the shop. <code>wasted</code>: a good apple went to the juice. Which is worse?',
      'Click the Apple. Which two variables does every clone have for itself? Why?',
      'Find the <b>and</b>. An apple is over the plate only if x is more than 30 <b>and</b> less than 90.',
      'Click the Inspector. How does it work out the accuracy? Try 18 right out of 20 on paper.'] },
    { title: 'Session 2: train an AI inspector', say: '“Nobody will tell the AI what a bad apple is. You will only show it examples.”', steps: [
      'Open <b>AI version</b>, allow the camera and press the green flag. The trainer opens with three classes.',
      'Use only the <b>training cards</b>, with your thumb over the words. Record 20 or more photos for each class: near, far, tilted, left, right. For <b>Nothing</b>, record the room without a card.',
      'Press <b>Train model</b>, try it live, then <b>Done</b>.',
      'Now open the envelope. Show a <b>test card</b> and press what it <b>really</b> is (G or B). The AI decides first, then the program counts.',
      'After ten cards, write down right, missed, wasted and asked.'] },
    { title: 'Session 3: make it better', steps: [
      'Did the AI know the <b>green</b> apples? It has only ever seen red ones! Add green apples to <b>Good apple</b> and train again.',
      'Test again with the same ten cards, in a new order. Compare the two results.',
      'Change 70 to 90. What happens to <code>asked</code>? What happens to the mistakes?'] },
  ],
  failTests: ['Train with 3 photos that all look the same.', 'Show a green apple before you have trained it on green ones.', 'Dim the lights, or stand in front of a window.', 'Show a red ball or a red pencil case.'],
  misconceptions: [
    ['The AI was right on my training cards, so it is good.', 'It has seen those already. Only cards it has never seen show how good it really is.'],
    ['90% accuracy tells me everything.', 'Look at the mistakes too: ten bad apples in the shop are not the same as ten good apples in the juice.'],
    ['The AI knows what an apple is.', 'It matches colours and shapes with your examples. A green apple can fool it.']],
  bug: {
    symptom: 'In <b>Fix the bug</b>, one press of space sends <b>every</b> apple on the belt into the juice.',
    hints: ['Take an apple at x = −100. Is its x more than 30? Is it less than 90?', 'Must both be true, or is one enough?'],
    answer: 'The check says <b>x > 30 or x < 90</b>, and that is true everywhere. It must be <b>and</b>: over the plate only when both are true.',
  },
  challenges: ['A golden apple (kind 4) that must never be pushed: −5 if you do.', 'Two arms: one for bad apples, one for green ones.', 'AI version: 20 test cards, and say the accuracy as a percent.'],
  app: ['Save, then open blockml.codeai.ltd → <b>Export Scratch Games to App</b> and add the project.', 'Basic game: tap the arm. AI version: the app asks for the camera, and your trained AI is inside it.'],
  offline: ['After the first visit, the image AI needs no internet. Camera pictures never leave the laptop.', 'No camera: play the basic game, then sort the cards on paper and fill in the four counts by hand.'],
};

// ===== Ski Slalom ============================================================================
// The skier stays at y = 100; the mountain slides up past it.
const pine = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="14" width="6" height="10" fill="#78350f"/><path d="M0 -24 L16 -2 H-16 Z M0 -12 L20 16 H-20 Z" fill="#166534" stroke="#14532d" stroke-width="1.5"/><path d="M0 -24 L6 -15 H-6 Z" fill="#fff"/></g>`;
export const SKI = {
  slope: svg(480, 360, '<rect width="480" height="360" fill="#f8fafc"/><rect width="18" height="360" fill="#dbeafe"/><rect x="462" width="18" height="360" fill="#dbeafe"/>'),
  skier: (deg) => svg(56, 60, `<g transform="rotate(${deg} 28 30)"><path d="M17 26 V58 M39 26 V58" stroke="#f97316" stroke-width="5" stroke-linecap="round"/><path d="M12 24 L4 44 M44 24 L52 44" stroke="#475569" stroke-width="2.5" stroke-linecap="round"/><rect x="16" y="18" width="24" height="24" rx="9" fill="#2563eb" stroke="#1e3a8a" stroke-width="2.5"/><circle cx="28" cy="13" r="10" fill="#dc2626" stroke="#7f1d1d" stroke-width="2.5"/><path d="M20 15 H36" stroke="#0f172a" stroke-width="5" stroke-linecap="round"/></g>`),
  tree: svg(48, 60, pine(24, 30, 1.1)),
  gate: svg(130, 50, '<path d="M8 4 V48" stroke="#1d4ed8" stroke-width="5" stroke-linecap="round"/><path d="M8 4 L34 13 L8 23 Z" fill="#3b82f6" stroke="#1d4ed8" stroke-width="2"/><path d="M122 4 V48" stroke="#b91c1c" stroke-width="5" stroke-linecap="round"/><path d="M122 4 L96 13 L122 23 Z" fill="#ef4444" stroke="#b91c1c" stroke-width="2"/>'),
  rock: svg(44, 34, '<path d="M4 30 L10 12 L22 4 L36 12 L41 30 Z" fill="#94a3b8" stroke="#475569" stroke-width="3" stroke-linejoin="round"/><path d="M12 13 L22 6 L33 12 Z" fill="#fff"/>'),
};
const GATES = 15;
// friction: what is left of the slide after each frame. 1 plants the bug: the skier never stops sliding.
function slalom(base, { withLean = false, friction = 0.92 } = {}) {
  const p = new Project();
  if (withLean) p.useExtension('blockmlHands', base + 'hands.js');
  p.addStage([p.costume('slope', SKI.slope, [240, 180])]);
  const steering = withLean
    ? [ifThen(pose.visible(),
      // Lean left: your left shoulder goes down, so lean is negative and the skier slides left.
      set('lean', sub(pose.point('y', 'left shoulder'), pose.point('y', 'right shoulder'))),
      ifThen(gt(abs(v('lean')), 8), change('slide', div(v('lean'), 40))))]
    : [ifThen(keyPressed('right arrow'), change('slide', 0.6)), ifThen(keyPressed('left arrow'), change('slide', -0.6))];
  p.addSprite('Skier', [p.costume('straight', SKI.skier(0), [28, 30]), p.costume('left', SKI.skier(28), [28, 30]), p.costume('right', SKI.skier(-28), [28, 30])], [
    [flag, front, goTo(0, 100), costume('straight'), set('speed', 2), set('slide', 0), set('distance', 0), set('gates', 0), set('missed', 0),
      ...(withLean ? [set('lean', 0), pose.camera('on'), pose.transparency(65), say('Sit back so I can see both shoulders…'), waitUntil(pose.visible()), sayFor('Lean to ski!', 1)] : [sayFor('Ready… steady…', 1)]),
      resetTimer, broadcast('go')],
    [whenReceive('go'), forever(
      ...steering,
      set('slide', friction === 1 ? v('slide') : mul(v('slide'), friction)),
      changeX(v('slide')),
      ifThen(gt(abs(xPosition()), 200), set('slide', mul(v('slide'), -0.5)), changeX(v('slide'))),
      ifElse(gt(v('slide'), 2), [costume('right')], [ifElse(lt(v('slide'), -2), [costume('left')], [costume('straight')])]))],
    [whenReceive('go'), forever(
      change('speed', 0.05),
      ifThen(keyPressed('up arrow'), change('speed', -0.3)),
      ifThen(gt(v('speed'), 8), set('speed', 8)),
      ifThen(lt(v('speed'), 2), set('speed', 2)),
      change('distance', v('speed')))],
    [whenReceive('go'), waitUntil(eq(add(v('gates'), v('missed')), GATES)),
      set('time', round(add(timer(), mul(v('missed'), 3)))),
      startSound('win'), sayFor(joinAll(v('time'), ' seconds!'), 4), stopAll],
    [whenReceive('tumble'), set('speed', 2), set('slide', 0), startSound('crash'), sayFor('Ouch!', 1)],
  ], { x: 0, y: 100, rotationStyle: "don't rotate", sounds: sounds(p, 'win', 'crash') });
  // Trees at the edges: 6 on each side, 72 apart; 6 × 72 = 432, so they come round again with mod 432.
  p.addSprite('Tree', [p.costume('tree', SKI.tree, [24, 30])], [
    [flag, hide, ...[-222, 222].flatMap((x) => [set('start', 0), goTo(x, 0), repeat(6, cloneOf(), change('start', 72))])],
    [whenClone, show, forever(setY(sub(op('operator_mod', { NUM1: add(v('start'), v('distance')), NUM2: 432 }), 216)))],
  ], { visible: false, variables: ['start'] });
  const comeUp = (fromX, toX, ...body) => [whenClone, goTo(random(fromX, toX), -175), show, ...body];
  p.addSprite('Gate', [p.costume('gate', SKI.gate, [65, 25])], [
    [flag, hide],
    [whenReceive('go'), set('next gate', 150), repeat(GATES, waitUntil(gt(v('distance'), v('next gate'))), cloneOf(), change('next gate', 360))],
    comeUp(-110, 110,
      repeatUntil(gt(yPosition(), 100), changeY(v('speed'))),
      ifElse(lt(abs(sub(propertyOf('x position', 'Skier'), xPosition())), 55), [change('gates', 1), startSound('chime')], [change('missed', 1), startSound('uhoh')]),
      deleteClone),
  ], { visible: false, sounds: sounds(p, 'chime', 'uhoh') });
  p.addSprite('Rock', [p.costume('rock', SKI.rock, [22, 17])], [
    [flag, hide],
    [whenReceive('go'), set('next rock', 330), forever(waitUntil(gt(v('distance'), v('next rock'))), cloneOf(), change('next rock', 720))],
    comeUp(-170, 170,
      repeatUntil(gt(yPosition(), 165), changeY(v('speed')), ifThen(touching('Skier'), broadcast('tumble'), deleteClone)),
      deleteClone),
  ], { visible: false });
  p.showVariable('gates', { x: 30, y: 5 });
  p.showVariable('missed', { x: 30, y: 32 });
  p.showVariable('speed', { x: 350, y: 5 });
  p.showVariable(withLean ? 'lean' : 'slide', { x: 350, y: 32 });
  return p;
}
const slalomCard = {
  slug: 'ski-slalom', kicker: 'Stage 1B · Games that learn', title: 'Ski Slalom',
  objective: 'I can make a world that scrolls for ever, a skier that slides and slows, and steer it by leaning my body.',
  coding: ['scrolling with mod', 'speed and friction', 'limits', 'abs', 'clones', 'broadcast', 'timer with a penalty'],
  ai: ['pose detection', 'continuous control', 'dead zone'],
  materials: ['Laptop with a webcam', 'Space to sit or stand so that both shoulders are in view'],
  sessions: [
    { title: 'Session 1: down the mountain', steps: [
      'Open <b>Basic game</b>. Steer with the left and right arrows and brake with the up arrow. Go between the blue flag and the red flag, 15 times. Each missed gate adds 3 seconds.',
      'Watch the skier’s y. Does it ever change? Then what is moving?',
      '<b>Scrolling</b>: click the Tree. Find <code>mod 432</code>. There are 6 trees, 72 apart: 6 × 72 = 432.',
      '<b>Sliding</b>: tap an arrow once and let go. The skier slides on and slowly stops. Which block does that? (slide × 0.92)',
      '<b>Limits</b>: find the smallest and the biggest speed.'] },
    { title: 'Session 2: lean to ski (AI)', say: '“The AI finds 17 points on your body. It does not know what skiing is. We use two of the points: your shoulders.”', steps: [
      'Open <b>AI version</b> and allow the camera. Sit back until both shoulders are in view.',
      'Lean left and right. Watch <code>lean</code>: when is it negative?',
      'Sit as straight as you can. Is <code>lean</code> exactly 0? That is why there is a <b>dead zone</b> of 8.',
      'Try the dead zone at 0, then at 25. Which one is best to ski with?'] },
  ],
  failTests: ['Lean only your head.', 'Raise one shoulder without leaning.', 'Turn sideways, or hide one shoulder behind a bag.', 'Let a friend stand behind you.'],
  misconceptions: [
    ['The skier moves down the mountain.', 'The skier stays at y = 100. The trees, gates and rocks move up.'],
    ['The AI knows that I am leaning.', 'It gives the height of two shoulders. Our subtraction turns them into “lean”.'],
    ['A bigger dead zone is always better.', 'Too big, and the skier ignores you. Too small, and it wobbles. Test to find the best.']],
  bug: {
    symptom: 'In <b>Fix the bug</b>, you tap an arrow once and the skier slides and slides, and never stops by itself.',
    hints: ['Watch <code>slide</code> after you let go of the key. Does it get smaller?', 'Compare the Skier’s script with the working game: what happens to <code>slide</code> in every round of the loop?'],
    answer: 'The friction is missing: the block says <b>set slide to slide</b>, which changes nothing. It must be <b>set slide to slide × 0.92</b>.',
  },
  challenges: ['Ice! Make the last five gates more slippery (0.97 in place of 0.92).', 'Remember the best time, and say “New record!”', 'AI version: crouch to go faster (nose lower).'],
  app: ['Save, then open blockml.codeai.ltd → <b>Export Scratch Games to App</b> and add the project.', 'Basic game: the arrow keys become buttons on the screen. AI version: the app asks for the camera; stand the phone up and step back.'],
  offline: ['After the first visit, the body AI needs no internet.', 'No camera: play the basic game with the arrow keys.'],
};

/** [{ card, files }] in teaching order. */
export const stage1bGames = (base) => [
  { card: factoryCard, files: { 'basic.sb3': factory(base), 'ai.sb3': factoryAI(base), 'fix-the-bug.sb3': factory(base, { zone: or }), 'cards.html': cardsPage } },
  { card: slalomCard, files: { 'basic.sb3': slalom(base), 'ai.sb3': slalom(base, { withLean: true }), 'fix-the-bug.sb3': slalom(base, { friction: 1 }) } },
];
