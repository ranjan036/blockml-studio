// Builds the Class 5 lessons (CODE AI, before Level 1) into ../gui/static/lessons/class-5/<slug>/
// (published at /lessons/class-5/): a project, a fix-the-bug version and a lesson page each, plus
// the Class 5 index. The order and units come from class5-plan.mjs. Lessons not built yet are
// listed on the index as "coming soon".
//
// Every project is small on purpose (about 5–15 blocks a script): one new idea per lesson, and
// the student is the controller (keys, mouse, hand, face, voice). AI is something they see and
// use; how a model works inside is left for later levels.
//
// Extension URLs point at the production site by default; set STARTER_BASE to test locally.
import fs from 'node:fs';
import path from 'node:path';
import { Project, op, bool, v } from './sb3.mjs';
import { class5Page, class5IndexPage } from './lesson-pages.mjs';
import { saveAnswers } from './teacher-answers.mjs';
import { CLASS5_UNITS, CLASS5_LESSONS } from './class5-plan.mjs';
import {
  flag, forever, ifThen, ifElse, waitUntil, set, change, say, sayFor, costume, costumeBy, goTo, random, eq, lt, gt, and, or, not, sub, add, mul, div,
  join2, repeatUntil, wait, hide, show, setX, setY, xPosition, yPosition, goToSprite, changeX, changeY, stopAll, touching, whenKey,
  whenClicked, broadcast, whenReceive, startSound, sounds, setSize, changeSize, moveSteps, pointIn, pointTowards, glide, glideTo,
  bounceOnEdge, rotationStyle, distanceTo, mouseX, mouseY, loudness, cloneOf, whenClone, deleteClone, timer, resetTimer, think,
} from './blocks.mjs';
import * as S from './class5-sprites.mjs';
import { ard, arduinoProject } from './arduino-blocks.mjs';

const BASE = process.env.STARTER_BASE || 'https://studio.blockml.codeai.ltd/extensions/';
const OUT = path.join('..', 'gui', 'static', 'lessons', 'class-5');

// ---- blocks not in blocks.mjs -------------------------------------------------------
const nextCostume = { op: 'looks_nextcostume' };
const repeat = (n, ...body) => ({ op: 'control_repeat', inputs: { TIMES: n }, substack: body });
const ask = (q) => ({ op: 'sensing_askandwait', inputs: { QUESTION: q } });
const answer = () => op('sensing_answer');
const touchingColour = (c) => bool('sensing_touchingcolor', { COLOR: { color: c } });
const goRandom = goToSprite('_random_');
const pen = {
  clear: { op: 'pen_clear' }, down: { op: 'pen_penDown' }, up: { op: 'pen_penUp' },
  size: (n) => ({ op: 'pen_setPenSizeTo', inputs: { SIZE: n } }),
  colour: (c) => ({ op: 'pen_setPenColorToColor', inputs: { COLOR: { color: c } } }),
};
const faceAI = {
  camera: (state = 'on') => ({ op: 'blockmlFace_setCamera', fields: { STATE: state } }),
  transparency: (n) => ({ op: 'blockmlFace_setTransparency', inputs: { VALUE: n } }),
  count: () => op('blockmlFace_numberOfFaces'),
  is: (state) => bool('blockmlFace_faceIs', { INDEX: 1 }, { STATE: state }),
  point: (axis, point) => op('blockmlFace_pointValue', { INDEX: 1 }, { AXIS: axis, POINT: point }),
};
const handAI = {
  camera: (state = 'on') => ({ op: 'blockmlHands_setCamera', fields: { STATE: state } }),
  transparency: (n) => ({ op: 'blockmlHands_setTransparency', inputs: { VALUE: n } }),
  count: () => op('blockmlHands_numberOfHands'),
  point: (axis, point) => op('blockmlHands_handPoint', { INDEX: 1 }, { AXIS: axis, POINT: point }),
  is: (gesture) => bool('blockmlHands_handIs', { INDEX: 1 }, { GESTURE: gesture }),
};
const voice = {
  whenHear: (word) => ({ op: 'blockmlVoice_whenHear', inputs: { WORD: word } }),
  start: { op: 'blockmlVoice_startListening' },
  speak: (t) => ({ op: 'blockmlVoice_speak', inputs: { TEXT: t } }),
  speakAndWait: (t) => ({ op: 'blockmlVoice_speakAndWait', inputs: { TEXT: t } }),
};
const ext = { face: ['blockmlFace', 'face.js'], hands: ['blockmlHands', 'hands.js'], voice: ['blockmlVoice', 'voice.js'], scan: ['blockmlScan', 'scan.js'],
  lens: ['blockmlLens', 'lens.js'], image: ['blockmlImage', 'image.js'], weather: ['blockmlWeather', 'weather.js'], chat: ['blockmlChat', 'chat.js'] };
const joinAll = (...parts) => parts.reduceRight((acc, part) => join2(part, acc));

// ---- helpers ----------------------------------------------------------------------------
/** A costume whose rotation centre is the middle of its SVG. */
function cost(p, name, svgText) {
  const w = Number(/width="(\d+)"/.exec(svgText)[1]);
  const h = Number(/height="(\d+)"/.exec(svgText)[1]);
  return p.costume(name, svgText, [w / 2, h / 2]);
}
const costs = (p, list) => list.map(([n, s]) => cost(p, n, s));
/** A new project with the given extensions ('pen', 'face', 'hands', 'voice'). */
function project(...exts) {
  const p = new Project();
  for (const e of exts) {
    if (e === 'pen') p.useExtension('pen');
    else p.useExtension(ext[e][0], BASE + ext[e][1]);
  }
  return p;
}
function write(slug, file, content) {
  const dir = path.join(OUT, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, file), typeof content === 'string' ? content : content.toSb3('BlockML Studio Class 5 builder'));
  console.log('class-5:', `${slug}/${file}`);
}
const plan = Object.fromEntries(CLASS5_LESSONS.map((l) => [l.slug, l]));
const unitOf = Object.fromEntries(CLASS5_UNITS.map((u) => [u.n, u]));
const FOOTER = 'Part of CODE AI Class 5, built with BlockML Studio. <a href="../">Class 5</a> · <a href="../../">All lessons</a>';
const cards = [];
/** Records a lesson card; kicker, title and idea come from the plan. */
function card(c) {
  const l = plan[c.slug];
  if (!l) throw new Error(`not in class5-plan: ${c.slug}`);
  const n = CLASS5_LESSONS.indexOf(l) + 1;
  cards.push({ footer: FOOTER, kind: l.kind, title: l.title, idea: l.idea, kicker: `Class 5 · Unit ${l.unit}: ${unitOf[l.unit].title} · Lesson ${n}`, ...c });
}
/** Builds the project and its fix-the-bug version from one function: make(buggy). */
function both(slug, make) {
  write(slug, 'project.sb3', make(false));
  write(slug, 'fix-the-bug.sb3', make(true));
}
const CAMERA_NEED = 'A laptop with a camera (the AI runs on the laptop; no pictures leave it)';
const MIC_NEED = 'A laptop with a microphone';

// ==== Unit 1: Think Like a Coder ===========================================================

// ---- Walking Cat: sequence, costumes, forever ------------------------------------------
both('walking-cat', (buggy) => {
  const p = project();
  p.addStage([cost(p, 'park', S.PARK)]);
  p.addSprite('Cat', costs(p, S.CAT_COSTUMES), [
    [flag, goTo(-150, -50), pointIn(90), rotationStyle('left-right'),
      forever(moveSteps(6), { op: 'looks_nextcostume' }, ...(buggy ? [] : [bounceOnEdge]), wait(0.1))],
    [whenClicked, sayFor('Meow! Hello!', 1.5)],
  ], { x: -150, y: -50, rotationStyle: 'left-right' });
  return p;
});
card({
  slug: 'walking-cat', objective: 'I can make a cat walk with costumes and a forever loop.',
  about: 'A sprite is a character on the stage. A cartoon looks like it moves because pictures change quickly: our cat has two <b>costumes</b> with different legs. Move a little, change costume, wait a little, and do it <b>forever</b>: the cat walks.',
  learn: ['Sprites, the stage and the green flag', 'A <b>sequence</b>: blocks run in order, top to bottom', '<b>Costumes</b>: two pictures make a walk', '<b>forever</b>: a loop that never stops', '<b>if on edge, bounce</b>: turn round at the wall'],
  need: ['A laptop with BlockML Studio (or the website)'],
  steps: ['Open the project and press the green flag. Watch the cat walk.', 'Click the cat: it says hello.', 'Find the <b>forever</b> loop. Read the blocks inside it aloud, in order.', 'Change <b>move 6 steps</b> to 12. What changes? Change <b>wait 0.1</b> to 0.5. What changes?', 'Remove <b>next costume</b> for a moment. Does the cat still walk? Put it back.'],
  tryThis: ['Make the cat walk faster and run its legs faster too.', 'Add a second sprite from the library that walks the other way.'],
  bug: { symptom: 'The cat walks to the edge of the stage and gets stuck there, legs still moving.', hints: ['What should happen when the cat reaches the edge?', 'Compare the loop with the working project.'], answer: 'The <b>if on edge, bounce</b> block is missing from the forever loop. Put it after <b>move 6 steps</b>.' },
  challenges: ['⭐ The cat says “Meow!” every time it turns round.', '⭐⭐ Press the space key to make the cat jump (glide up, then down).'],
  quiz: [['Two pictures that make a sprite look like it walks are called…', ['costumes', 'backdrops', 'sounds', 'loops']], ['Which block makes the cat turn round at the wall?', ['if on edge, bounce', 'move 10 steps', 'wait 1 second', 'say Hello']], ['A loop that never stops is…', ['forever', 'repeat 10', 'wait', 'if']]],
});

// ---- Hungry Fish: follow the mouse, touching, go to random ----------------------------
both('hungry-fish', (buggy) => {
  const p = project();
  p.variable('score', 0);
  p.showVariable('score');
  p.addStage([cost(p, 'sea', S.SEA)]);
  p.addSprite('Fish', costs(p, S.FISH_COSTUMES), [
    [flag, set('score', 0), goTo(0, 0), costume('swim'),
      forever(pointTowards('_mouse_'), ifThen(gt(distanceTo('_mouse_'), 10), moveSteps(4)),
        ifThen(touching('Food'), costume('munch'), change('score', 1), startSound('catch'), broadcast('eaten'), wait(0.2), costume('swim')))],
  ], { rotationStyle: 'left-right', sounds: sounds(p, 'catch') });
  p.addSprite('Food', [cost(p, 'food', S.FOOD)], [
    [flag, goRandom],
    [whenReceive('eaten'), ...(buggy ? [] : [goRandom])],
  ], { x: 120, y: 60 });
  return p;
});
card({
  slug: 'hungry-fish', objective: 'I can make a fish follow my mouse and eat food that pops up somewhere new.',
  about: 'The fish follows the mouse pointer. When it <b>touches</b> the food, it munches, the score goes up, and it sends a <b>message</b> to the food: “you were eaten”. The food hears it and jumps to a <b>random</b> place.',
  learn: ['<b>point towards</b> and <b>move</b>: follow the mouse', '<b>if touching</b>: a question with a yes/no answer', 'A <b>variable</b> keeps the score', '<b>broadcast</b> a message and <b>when I receive</b> it', '<b>go to random position</b>'],
  need: ['A laptop with BlockML Studio'],
  steps: ['Press the green flag and steer the fish with the mouse. Eat 10 food!', 'Find <b>if touching Food</b>. What happens inside it, in order?', 'Click the Food sprite. Which script moves it when it is eaten?', 'Break the problem into parts: what does the <b>fish</b> do, and what does the <b>food</b> do? Write two lists.'],
  tryThis: ['Make the fish swim faster.', 'After 10 points, the fish says “I’m full!”.'],
  bug: { symptom: 'One bite gives lots of points, and the food never moves.', hints: ['Which sprite should move when the food is eaten?', 'Look inside “when I receive eaten” on the Food sprite.'], answer: 'The Food’s <b>when I receive eaten</b> script is empty. Add <b>go to random position</b> so the food moves away.' },
  challenges: ['⭐ Add a second food sprite (duplicate Food).', '⭐⭐ Add a shark that you must avoid: touching it means game over.'],
  quiz: [['Which block answers yes or no?', ['touching Food?', 'move 4 steps', 'go to random position', 'set score to 0']], ['How does the fish tell the food it was eaten?', ['it broadcasts a message', 'it moves the food', 'it changes the backdrop', 'it waits']], ['The score is kept in a…', ['variable', 'costume', 'backdrop', 'sound']]],
});

// ---- Cat and Mouse: point towards, game over -----------------------------------------
both('cat-and-mouse', (buggy) => {
  const p = project();
  p.variable('cheese', 0);
  p.showVariable('cheese');
  p.addStage([cost(p, 'room', S.ROOM)]);
  p.addSprite('Mouse', [cost(p, 'mouse', S.MOUSE)], [
    [whenReceive('caught'), { op: 'control_stop', fields: { STOP_OPTION: 'other scripts in sprite' }, mutation: { tagName: 'mutation', children: [], hasnext: 'true' } }],
    [flag, set('cheese', 0), resetTimer, forever(goToSprite('_mouse_'),
      ifThen(touching('Cheese'), change('cheese', 1), startSound('catch'), broadcast('nibbled'), wait(0.2)))],
  ], { x: 0, y: -60, size: 80, sounds: sounds(p, 'catch') });
  p.addSprite('Cheese', [cost(p, 'cheese', S.CHEESE)], [
    [flag, goRandom], [whenReceive('nibbled'), goRandom],
  ], { x: 150, y: 80 });
  p.addSprite('Cat', costs(p, S.CAT_COSTUMES), [
    [flag, goTo(-180, 120), wait(1), forever(pointTowards(buggy ? 'Cheese' : 'Mouse'), moveSteps(3), { op: 'looks_nextcostume' },
      ifThen(touching('Mouse'), startSound('thud'), broadcast('caught'), sayFor(joinAll('Caught you! You ate ', v('cheese'), ' cheese.'), 3), stopAll))],
  ], { x: -180, y: 120, size: 70, rotationStyle: 'left-right', sounds: sounds(p, 'thud') });
  return p;
});
card({
  slug: 'cat-and-mouse', objective: 'I can make a chase game where the cat follows me.',
  about: 'You are the mouse: it follows your mouse pointer. The cat <b>points towards</b> you and moves a little every moment, so it always chases. Eat cheese without being caught. When the cat touches you, it is <b>game over</b>: <b>stop all</b>.',
  learn: ['<b>point towards</b> another sprite: a chaser', '<b>go to mouse pointer</b>', 'Many sprites, each with its own job', '<b>Game over</b> with <b>stop all</b>', '<b>join</b> words and a number in one message'],
  need: ['A laptop with BlockML Studio'],
  steps: ['Play! How much cheese can you eat before the cat catches you?', 'Find the cat’s forever loop. Which block makes it chase?', 'Change the cat’s <b>move 3 steps</b> to 5. Too hard? Too easy?', 'Decompose: list each sprite and its one job.'],
  tryThis: ['Make the cat a little faster every time you eat cheese (a variable for speed).', 'Add a hole: touching it makes you safe for 2 seconds.'],
  bug: { symptom: 'The cat never chases you: it just sits on the cheese.', hints: ['What does the cat point towards?'], answer: 'The cat <b>points towards Cheese</b>. Change it to <b>Mouse</b>.' },
  challenges: ['⭐ Show a “Game over” message on the stage with a new sprite.', '⭐⭐ Two cats! One slow, one fast.'],
  quiz: [['Which block makes the cat chase you?', ['point towards Mouse', 'go to random position', 'next costume', 'wait 1 second']], ['What does “stop all” do?', ['stops every script: game over', 'stops one sprite', 'hides the cat', 'resets the score']], ['Breaking a game into small jobs is called…', ['decomposition', 'a costume', 'a backdrop', 'a variable']]],
});

// ==== Unit 2: Animation Studio ============================================================

// ---- Birthday Card: say, glide, sounds, broadcast ----------------------------------
both('birthday-card', (buggy) => {
  const p = project();
  p.addStage([cost(p, 'party', S.PARTY)]);
  const hello = sayFor('Happy Birthday, Asha!', 2);
  const walkIn = glide(2, -120, -70);
  const rest = [costume('wave'), sayFor('Make a wish!', 2), broadcast('cake')];
  p.addSprite('Kid', costs(p, S.KID_COSTUMES), [[flag, goTo(-300, -70), costume('stand'), ...(buggy ? [hello, walkIn] : [walkIn, hello]), ...rest]], { x: -300, y: -70 });
  p.addSprite('Cake', [cost(p, 'cake', S.CAKE)], [
    [flag, hide, setSize(30)], [whenReceive('cake'), goTo(80, -80), show, repeat(10, changeSize(7), wait(0.05)), startSound('win')],
  ], { x: 80, y: -80, visible: false, sounds: sounds(p, 'win') });
  ['#f43f5e', '#facc15', '#60a5fa'].forEach((c, i) => p.addSprite(`Balloon ${i + 1}`, [cost(p, 'balloon', S.BALLOON(c))], [
    [flag, goTo(140 + i * 45, -220), wait(i * 0.5), glide(4, 140 + i * 45, 120)],
  ], { x: 140 + i * 45, y: -220 }));
  return p;
});
card({
  slug: 'birthday-card', objective: 'I can make an animated card with words, movement and sound.',
  about: 'An animation is a <b>sequence</b> of events in the right order: the child walks in (<b>glide</b>), speaks (<b>say</b>), waves (a costume), and then the cake appears because the child <b>broadcasts</b> a message. Balloons float up at different times.',
  learn: ['<b>glide</b> to a place in some seconds', '<b>say … for … seconds</b>', 'Order matters: a sequence tells a story', '<b>broadcast</b>: one sprite starts another', '<b>show</b>, <b>hide</b> and <b>change size</b>'],
  need: ['A laptop with BlockML Studio'],
  steps: ['Press the green flag and watch the card.', 'Change “Asha” to the name of someone you know.', 'Find which block makes the cake appear. Who sends the message?', 'Make the balloons float faster or slower.'],
  tryThis: ['Record your own voice saying “Happy Birthday” (Sounds tab) and play it.', 'Add a second friend who walks in from the right.'],
  bug: { symptom: 'The child says “Happy Birthday” while still off the screen, then walks in without a word.', hints: ['Read the child’s blocks in order. What happens first?'], answer: 'The <b>say</b> block is before the walk. Move <b>say Happy Birthday</b> after <b>glide</b>.' },
  challenges: ['⭐ Change the card for Diwali, Eid or a festival you celebrate.', '⭐⭐ Click the cake to blow out the candles (a new costume without flames).'],
  quiz: [['Which block moves a sprite smoothly?', ['glide', 'say', 'show', 'broadcast']], ['How does the cake know when to appear?', ['it receives a message', 'it is clicked', 'it touches the child', 'it waits 1 second']], ['If blocks are in the wrong order, the story…', ['goes wrong', 'still works', 'stops the computer', 'changes colour']]],
});

// ---- Earth to Saturn: sequence, messages, facts --------------------------------------
const PLANET_X = [-200, -120, -40, 60, 175];
const PLANET_Y = [-110, -30, 50, -40, 90];
const FACTS = {
  Earth: 'Earth: our home, the only planet we know with life.',
  Moon: 'The Moon: Earth’s partner, about 3,84,000 km away.',
  Mars: 'Mars: the red planet. Its dust is rusty iron!',
  Jupiter: 'Jupiter: the biggest planet. 1,300 Earths could fit inside.',
  Saturn: 'Saturn: its rings are made of ice and rock. We made it!',
};
both('earth-to-saturn', (buggy) => {
  const p = project();
  p.variable('stop', 1);
  p.addStage([cost(p, 'space', S.SPACE)]);
  S.PLANETS.forEach(([name, fill, r, ring], i) => p.addSprite(name, [cost(p, name, S.planet(name, fill, r, ring))], [
    [whenReceive(name), sayFor(FACTS[name], 3)],
  ], { x: PLANET_X[i], y: PLANET_Y[i] }));
  const order = buggy ? ['Earth', 'Moon', 'Jupiter', 'Mars', 'Saturn'] : ['Earth', 'Moon', 'Mars', 'Jupiter', 'Saturn'];
  p.addSprite('Astronaut', [cost(p, 'astronaut', S.ASTRONAUT)], [
    [flag, set('stop', 1), goToSprite('Earth'), changeY(40), broadcast('Earth'), wait(3), sayFor('Press the right arrow to fly to the next stop!', 3)],
    [whenKey('right arrow'), ifThen(lt(v('stop'), 5), change('stop', 1),
      ...order.slice(1).map((name, i) => ifThen(eq(v('stop'), i + 2), glideTo(2, name), changeY(40), broadcast(name))))],
  ], { x: -200, y: -70, size: 70 });
  return p;
});
card({
  slug: 'earth-to-saturn', objective: 'I can animate a space journey where each planet tells a fact.',
  about: 'The astronaut flies from Earth to the Moon, Mars, Jupiter and Saturn, one stop for each press of the right arrow. A <b>variable</b> remembers which stop we are at; at each stop the astronaut <b>broadcasts</b> the planet’s name, and that planet tells its fact. Science and code together!',
  learn: ['A <b>sequence</b> of stops in the right order', 'A variable that <b>counts</b> the stops', '<b>if</b> stop = 3: one if for each stop', '<b>glide to</b> another sprite', 'One message per planet: each sprite has its own job'],
  need: ['A laptop with BlockML Studio'],
  steps: ['Press the green flag, then the right arrow, one stop at a time. Read each fact.', 'Which variable remembers where the astronaut is?', 'Find the message for Mars. Which sprite receives it?', 'Order the planets from the Sun in your notebook. Is our trip in that order?'],
  tryThis: ['Change a fact to one you found in your science book.', 'Add Venus between Earth and Mars (a new sprite, a new stop).'],
  bug: { symptom: 'The astronaut visits Jupiter before Mars, but Mars is closer to Earth.', hints: ['Look at the if blocks: which planet is stop 3?'], answer: 'Stops 3 and 4 are swapped: stop 3 must glide to <b>Mars</b>, stop 4 to <b>Jupiter</b>.' },
  challenges: ['⭐ Play a sound at every planet.', '⭐⭐ Fly by voice: add the Voice blocks and say “go” instead of pressing the arrow (ask your teacher).'],
  quiz: [['Which planet is called the red planet?', ['Mars', 'Jupiter', 'Saturn', 'Earth']], ['What remembers which stop the astronaut is at?', ['the variable “stop”', 'the backdrop', 'a costume', 'the green flag']], ['How does each planet know it is its turn?', ['it receives its own message', 'it clicks itself', 'it moves', 'it changes colour']]],
});

// ---- Dance Party: repeat, timing, music ------------------------------------------------
both('dance-party', (buggy) => {
  const p = project();
  p.addStage([cost(p, 'stage', S.STAGE_LIGHTS)], [[flag, { op: 'sound_playuntildone', inputs: { SOUND_MENU: { menu: 'sound_sounds_menu', field: 'SOUND_MENU', value: 'music' } } }]], { sounds: sounds(p, 'music') });
  const dance = [repeat(12, { op: 'looks_nextcostume' }, ...(buggy ? [] : [wait(0.4)])), costume('pose 2'), sayFor('Ta-da!', 2)];
  p.addSprite('Dancer', costs(p, S.DANCER_COSTUMES), [
    [flag, goTo(0, -40), costume('pose 1'), ...dance],
    [whenKey('1'), costume('pose 1')], [whenKey('2'), costume('pose 2')], [whenKey('3'), costume('pose 3')],
  ], { x: 0, y: -40, size: 130 });
  return p;
});
card({
  slug: 'dance-party', objective: 'I can make a dancer move to music with a repeat loop.',
  about: 'A dance is the same moves again and again: a <b>repeat</b> loop. Each time round the loop, the dancer changes to the <b>next costume</b> and <b>waits</b> a little. The wait is the rhythm: too short and you can’t see the dance.',
  learn: ['<b>repeat 12</b>: a loop that stops by itself', '<b>next costume</b> goes round all the costumes', '<b>wait</b> makes the timing', 'Keys 1, 2, 3 choose a pose', 'The stage can play music too'],
  need: ['A laptop with BlockML Studio, speakers or headphones'],
  steps: ['Press the green flag and watch the dance.', 'Count: how many moves does the dancer make? Where is that number?', 'Change <b>wait 0.4</b> to 0.2, then to 0.8. Which matches the music best?', 'Press 1, 2 and 3 to pose by hand.'],
  tryThis: ['Draw a fourth pose in the Costumes tab.', 'Add a second dancer who starts 1 second later.'],
  bug: { symptom: 'The poses flash so fast you can’t see them, and the dance is over in a blink.', hints: ['What sets the rhythm of the dance?'], answer: 'The <b>wait 0.4</b> block is missing inside the repeat loop. Put it back after <b>next costume</b>.' },
  challenges: ['⭐ Make the dancer move left and right while dancing.', '⭐⭐ Make a dance with 3 different parts (3 repeat loops).'],
  quiz: [['Which loop stops by itself after some turns?', ['repeat 12', 'forever', 'wait', 'if']], ['What makes the dance slow or fast?', ['the wait time', 'the backdrop', 'the size', 'the name']], ['next costume shows…', ['the following picture', 'a new sprite', 'a sound', 'the score']]],
});

// ---- Emoji Mirror: face AI ----------------------------------------------------------------
both('emoji-mirror', (buggy) => {
  const p = project('face');
  p.addStage([cost(p, 'plain', S.PLAIN)]);
  p.addSprite('Emoji', costs(p, S.EMOJI_COSTUMES), [
    [flag, faceAI.camera('on'), faceAI.transparency(40), goTo(150, 100), say('Smile, open your mouth, or close your eyes!'),
      forever(ifElse(faceAI.is('smiling'), [costume(buggy ? 'surprised' : 'happy')],
        [ifElse(faceAI.is('mouth open'), [costume(buggy ? 'happy' : 'surprised')],
          [ifElse(faceAI.is('eyes closed'), [costume('sleepy')], [costume('calm')])])]))],
  ], { x: 150, y: 100, size: 80 });
  return p;
});
card({
  slug: 'emoji-mirror', ai: 'face AI: smiling, mouth open, eyes closed',
  objective: 'I can make an emoji that copies my face, using AI that sees faces.',
  about: 'The camera sends pictures to an <b>AI</b> that has learned what faces look like. It can tell if you are <b>smiling</b>, have your <b>mouth open</b> or your <b>eyes closed</b>. Our emoji asks those questions again and again and shows the matching face. You don’t need to know how the AI works inside: you use what it tells you, like a sensor.',
  learn: ['AI that <b>sees</b>: it answers questions about your face', '<b>if … else</b>: choose one of two', 'Ifs inside ifs: check one thing, then the next', 'The camera picture stays on this computer'],
  need: [CAMERA_NEED],
  steps: ['Press the green flag and allow the camera.', 'Smile. Open your mouth. Close your eyes. Does the emoji copy you?', 'Find the first question the program asks. What happens if the answer is yes? If no?', 'Try it with a friend, with glasses, in a darker room. When does the AI get it wrong?'],
  tryThis: ['Draw a new emoji costume for “tilted left” and add a question for it.', 'Make the emoji say what it sees.'],
  bug: { symptom: 'When you smile, the emoji looks surprised; when you open your mouth, it smiles.', hints: ['Check which costume each question switches to.'], answer: 'The costumes are swapped: <b>smiling</b> must switch to <b>happy</b>, and <b>mouth open</b> to <b>surprised</b>.' },
  challenges: ['⭐ Play a sound when you smile.', '⭐⭐ Count your smiles with a variable.'],
  quiz: [['Where does the AI get its pictures from?', ['the camera', 'the internet', 'the keyboard', 'the speaker']], ['if … else chooses…', ['one of two ways', 'nothing', 'a sound', 'a backdrop']], ['When can face AI make mistakes?', ['in dark rooms or with a face half hidden', 'never', 'only on Mondays', 'when the volume is low']]],
});

// ==== Unit 3: You Are the Controller =======================================================

// ---- Parachute Pal: hand up = fly up -----------------------------------------------------
both('parachute-pal', (buggy) => {
  const p = project('hands');
  p.variable('stars', 0);
  p.showVariable('stars');
  p.addStage([cost(p, 'sky', S.SKY)]);
  const up = [costume('flying'), changeY(buggy ? -4 : 4)];
  const down = [costume('falling'), changeY(-3)];
  p.addSprite('Pal', costs(p, S.PAL_COSTUMES), [
    [flag, handAI.camera('on'), handAI.transparency(70), set('stars', 0), goTo(0, 100), say('Raise your hand to fly up!'), wait(2), say(''),
      forever(ifElse(and(gt(handAI.count(), 0), gt(handAI.point('y', 'wrist'), 0)), up, down),
        ifThen(lt(yPosition(), -120), setY(-120), sayFor('Bump! Raise your hand!', 1)),
        ifThen(gt(yPosition(), 140), setY(140)))],
  ], { x: 0, y: 100, size: 60, rotationStyle: "don't rotate" });
  p.addSprite('Star', [cost(p, 'star', S.STAR)], [
    [flag, goTo(random(-200, 200), random(-60, 120)),
      forever(changeX(-3), ifThen(lt(xPosition(), -230), goTo(240, random(-60, 120))),
        ifThen(touching('Pal'), change('stars', 1), startSound('chime'), goTo(240, random(-60, 120))))],
  ], { sounds: sounds(p, 'chime') });
  return p;
});
card({
  slug: 'parachute-pal', ai: 'hand AI: where is your hand?',
  objective: 'I can fly a character up by raising my hand.',
  about: 'Pal is falling! The hand AI finds your hand in the camera picture and tells us where your <b>wrist</b> is. If your hand is up high (y more than 0), Pal opens the parachute and flies up; otherwise Pal falls. Two costumes, one <b>if … else</b>, and your hand is the controller. Catch the stars as they float by.',
  learn: ['Hand AI gives <b>x and y</b> of your wrist', '<b>if … else</b>: up or down', '<b>and</b>: two things must both be true', 'Keeping a sprite on the stage (not too low, not too high)'],
  need: [CAMERA_NEED],
  steps: ['Press the green flag, allow the camera, and show your hand.', 'Raise your hand high: Pal flies. Lower it: Pal falls.', 'Find the question in the <b>if</b>. Why does it check the number of hands first?', 'Catch 10 stars!'],
  tryThis: ['Make Pal fly up faster (change y by 6).', 'Make the stars faster after every 5 stars.'],
  bug: { symptom: 'When you raise your hand, Pal falls even faster instead of flying up.', hints: ['Look at the blocks that run when your hand is up.'], answer: 'The flying part changes y by <b>−4</b>. It must be <b>+4</b> to go up.' },
  challenges: ['⭐ Add a cloud that takes a star away if Pal touches it.', '⭐⭐ Use a fist to drop fast (hand shows fist).'],
  quiz: [['What does the hand AI tell us?', ['where your wrist is', 'your name', 'the time', 'the weather']], ['y more than 0 means your hand is…', ['in the top half', 'in the bottom half', 'hidden', 'a fist']], ['Why check “number of hands > 0” first?', ['so it only flies when a hand is seen', 'to make it slower', 'to change costume', 'it is not needed']]],
});

// ---- Fruit Catcher: your nose moves the basket ------------------------------------------
both('fruit-catcher', (buggy) => {
  const p = project('face');
  p.variable('score', 0); p.variable('missed', 0);
  p.showVariable('score'); p.showVariable('missed', { x: 5, y: 32 });
  p.addStage([cost(p, 'park', S.PARK)]);
  p.addSprite('Basket', [cost(p, 'basket', S.BASKET)], [
    [flag, faceAI.camera('on'), faceAI.transparency(70), goTo(0, -140),
      forever(ifThen(gt(faceAI.count(), 0), setX(faceAI.point(buggy ? 'y' : 'x', 'nose tip'))))],
  ], { x: 0, y: -140 });
  p.addSprite('Fruit', costs(p, S.FRUIT_COSTUMES), [
    [flag, set('score', 0), set('missed', 0), repeatUntil(eq(v('missed'), 5),
      goTo(random(-200, 200), 170), costumeBy(random(1, 3), 'apple'),
      repeatUntil(or(touching('Basket'), lt(yPosition(), -170)), changeY(-4)),
      ifElse(touching('Basket'), [change('score', 1), startSound('catch')], [change('missed', 1), startSound('thud')])),
    say(joinAll('Game over! ', v('score'), ' fruits.'))],
  ], { sounds: sounds(p, 'catch', 'thud') });
  return p;
});
card({
  slug: 'fruit-catcher', ai: 'face AI: where is your nose?',
  objective: 'I can catch falling fruit by moving my head.',
  about: 'The face AI finds the tip of your <b>nose</b>. The basket copies the nose’s <b>x</b> (left and right), so moving your head moves the basket. Fruit falls from a random place; catch it for a point, miss 5 and the game is over.',
  learn: ['Face AI points: nose tip x and y', '<b>set x to</b>: copy a number', '<b>repeat until</b>: a loop with an end', 'Score and misses: two variables'],
  need: [CAMERA_NEED],
  steps: ['Press the green flag, allow the camera, and move your head left and right.', 'Catch as many fruits as you can.', 'Which block makes the basket follow you?', 'Why <b>x</b> and not <b>y</b>?'],
  tryThis: ['Make the fruit fall faster as the score grows.', 'Add a rotten fruit that takes a point away.'],
  bug: { symptom: 'The basket doesn’t follow your head left and right; it jumps about when you nod.', hints: ['Which number of the nose does the basket copy?'], answer: 'The basket copies the nose’s <b>y</b> (up and down). Change it to <b>x</b>.' },
  challenges: ['⭐ Open your mouth to make the basket bigger for 3 seconds.', '⭐⭐ Two players: two faces, two baskets (face 1 and face 2).'],
  quiz: [['The basket moves left and right using the nose’s…', ['x', 'y', 'size', 'colour']], ['repeat until missed = 5 means the game ends after…', ['5 misses', '5 seconds', '5 points', 'never']], ['The AI finds your nose in the…', ['camera picture', 'microphone', 'keyboard', 'score']]],
});

// ---- Loud Rocket: loudness ----------------------------------------------------------------
both('loud-rocket', (buggy) => {
  const p = project();
  p.addStage([cost(p, 'space', S.SPACE)]);
  const loud = buggy ? lt(loudness(), 30) : gt(loudness(), 30);
  p.addSprite('Rocket', costs(p, S.ROCKET_COSTUMES), [
    [flag, goTo(0, -120), costume('ready'), say('Clap or shout to fly!'),
      forever(ifElse(loud, [costume('flying'), say(''), changeY(div(loudness(), 10))], [costume('ready'), changeY(-2)]),
        ifThen(lt(yPosition(), -120), setY(-120)),
        ifThen(gt(yPosition(), 140), startSound('win'), sayFor('We reached the stars!', 2), goTo(0, -120)))],
  ], { x: 0, y: -120, size: 80, sounds: sounds(p, 'win') });
  return p;
});
card({
  slug: 'loud-rocket', objective: 'I can launch a rocket with my voice or a clap.',
  about: 'The microphone is a <b>sensor</b>: it measures how loud it is, from 0 (silent) to 100 (very loud). If it is louder than 30, the rocket fires and climbs; the louder you are, the faster it goes. When it is quiet, the rocket sinks back.',
  learn: ['<b>loudness</b>: a number from a sensor', '<b>greater than</b>: compare two numbers', 'A number can set the speed (loudness ÷ 10)', 'Keep the rocket on the stage'],
  need: [MIC_NEED],
  steps: ['Press the green flag and allow the microphone.', 'Clap, shout or sing: how high can the rocket go?', 'Tick the <b>loudness</b> reporter to see its number on the stage. How loud is a whisper? A clap?', 'Change 30 to 60. Is it harder now?'],
  tryThis: ['Add a meteor to avoid.', 'Count how many times you reach the stars.'],
  bug: { symptom: 'The rocket flies up when the room is quiet and drops when you clap.', hints: ['Read the comparison in the if.'], answer: 'It checks <b>loudness &lt; 30</b>. It must be <b>loudness &gt; 30</b>.' },
  challenges: ['⭐ The rocket changes colour when it is very loud.', '⭐⭐ A race: two rockets, the left one by the microphone, the right one by the space key.'],
  quiz: [['The microphone measures…', ['loudness', 'light', 'distance', 'colour']], ['loudness > 30 is true when it is…', ['loud', 'quiet', 'dark', 'cold']], ['Why does the rocket sink when it is quiet?', ['the else part changes y by −2', 'the microphone breaks', 'the stage is small', 'it is a bug']]],
});

// ---- Air Painter: draw with your fingertip ---------------------------------------------
both('air-painter', (buggy) => {
  const p = project('hands', 'pen');
  p.addStage([cost(p, 'plain', S.PLAIN)]);
  const draw = buggy ? [pen.down] : [ifElse(handAI.is('pointing'), [pen.down], [pen.up])];
  p.addSprite('Brush', [cost(p, 'brush', S.BRUSH)], [
    [flag, handAI.camera('on'), handAI.transparency(60), pen.clear, pen.size(6), pen.colour('#e11d48'), pen.up,
      say('Point with one finger to draw. Open your hand to stop.'), wait(2), say(''),
      forever(ifThen(gt(handAI.count(), 0), goTo(handAI.point('x', 'index fingertip'), handAI.point('y', 'index fingertip')), ...draw))],
    [whenKey('c'), pen.clear], [whenKey('r'), pen.colour('#e11d48')], [whenKey('g'), pen.colour('#16a34a')], [whenKey('b'), pen.colour('#2563eb')],
  ], { size: 60 });
  return p;
});
card({
  slug: 'air-painter', ai: 'hand AI: fingertip and pointing',
  objective: 'I can draw in the air with my finger.',
  about: 'The brush follows your <b>index fingertip</b>, found by the hand AI. The <b>pen</b> draws a line wherever the brush goes, but only while the pen is <b>down</b>. The AI also knows your hand’s shape: <b>pointing</b> means draw, an open hand means stop.',
  learn: ['The <b>pen</b>: pen down draws, pen up stops', '<b>go to x: y:</b> with the fingertip’s numbers', 'Hand shapes: pointing, open, fist', 'Keys change the colour'],
  need: [CAMERA_NEED],
  steps: ['Press the green flag, allow the camera, and point one finger.', 'Draw a circle, a star, your name!', 'Open your hand to move without drawing. Press C to clear.', 'Press R, G or B to change colour.'],
  tryThis: ['Add yellow on Y.', 'Make the line thicker when you show a fist (pen size 15).'],
  bug: { symptom: 'The brush draws even when your hand is open, so all the letters join up.', hints: ['When should the pen go down? When should it go up?'], answer: 'The pen is always down. Use <b>if hand shows pointing → pen down, else → pen up</b>.' },
  challenges: ['⭐ Draw a house in 4 colours.', '⭐⭐ Rainbow brush: change the colour a little every moment.'],
  quiz: [['pen down means…', ['draw a line where the sprite moves', 'stop drawing', 'clear everything', 'hide the sprite']], ['Which hand shape starts drawing?', ['pointing', 'open', 'thumbs down', 'no hand']], ['The brush follows your…', ['index fingertip', 'nose', 'voice', 'mouse']]],
});

// ---- Talking Pet: voice commands ----------------------------------------------------------
both('talking-pet', (buggy) => {
  const p = project('voice');
  p.addStage([cost(p, 'room', S.ROOM)]);
  p.addSprite('Pet', costs(p, S.DOG_COSTUMES), [
    [flag, goTo(-20, -60), costume('stand'), voice.start, say('Say: sit, jump, dance or sleep!')],
    [voice.whenHear('sit'), costume(buggy ? 'sleep' : 'sit'), sayFor('Sitting!', 1.5)],
    [voice.whenHear('jump'), costume('jump'), startSound('jump'), wait(0.5), costume('stand')],
    [voice.whenHear('dance'), repeat(6, costume('dance'), wait(0.25), costume('stand'), wait(0.25)), voice.speak('That was fun!')],
    [voice.whenHear('sleep'), costume('sleep'), sayFor('Zzz…', 2)],
    [voice.whenHear('hello'), voice.speak('Woof! Hello!'), sayFor('Woof!', 1)],
  ], { x: -20, y: -60, size: 130, sounds: sounds(p, 'jump') });
  return p;
});
card({
  slug: 'talking-pet', ai: 'voice AI: speech recognition and speaking',
  objective: 'I can give my pet commands with my voice.',
  about: 'Speech recognition is AI that turns what you <b>say</b> into words the computer can use. Each script starts with <b>when I hear …</b>: say “sit” and the sit script runs. The pet can also <b>speak</b> back. It is like a tiny voice assistant.',
  learn: ['<b>when I hear</b>: a script that starts with a word', 'One script for each command', 'The computer can <b>speak</b> too', 'Speak clearly: noise and accents can confuse the AI'],
  need: [MIC_NEED, 'A quiet room helps'],
  steps: ['Press the green flag and allow the microphone.', 'Say “sit”, “jump”, “dance”, “sleep” and “hello”.', 'Which word doesn’t work well? Try saying it slower.', 'Add a new trick: copy a script and change the word and the costume.'],
  tryThis: ['Teach it “roll over” (turn 360° in small steps).', 'Make the pet bark (speak “Woof!”) when you say “speak”.'],
  bug: { symptom: 'Say “sit” and the pet goes to sleep.', hints: ['Find the “when I hear sit” script.'], answer: 'It switches to the <b>sleep</b> costume. Change it to <b>sit</b>.' },
  challenges: ['⭐ Command a second pet by its name: “Bruno, jump!”.', '⭐⭐ Make the pet answer questions: “how old are you?”.'],
  quiz: [['AI that turns your voice into words is called…', ['speech recognition', 'face detection', 'a backdrop', 'a sensor']], ['when I hear sit runs when…', ['you say “sit”', 'you click the pet', 'the flag is pressed', 'you press S']], ['What can make voice AI make mistakes?', ['noise and unclear speech', 'a big screen', 'the colour of the pet', 'nothing']]],
});

// ---- My Robot Friend (unplugged): algorithms, flowcharts, decomposition --------------------
card({
  slug: 'robot-friend', objective: 'I can give exact, step-by-step instructions (an algorithm) and draw them as a flowchart.',
  about: 'Computers do <b>exactly</b> what we say, in order. A list of exact steps is an <b>algorithm</b>. Today one friend is a robot that only understands simple commands. Big jobs are easier when we <b>decompose</b> them: break them into small steps. A <b>flowchart</b> draws the steps with boxes and arrows.',
  learn: ['An <b>algorithm</b>: exact steps in order', '<b>Decomposition</b>: a big job into small steps', 'A <b>flowchart</b>: start, steps, a question (yes/no), end', 'A <b>bug</b>: a step that is wrong or missing'],
  need: ['A grid on the floor (chalk or tape, 5 × 5 squares) or on paper', 'Command cards: FORWARD 1, TURN LEFT, TURN RIGHT, PICK UP', 'A toy or a ball as the treasure'],
  steps: ['<b>Make a sandwich.</b> The teacher is a robot and does exactly what the class says: “put jam on the bread” (the robot puts the jar on the bread!). Laugh, then fix the steps.', '<b>Grid robot.</b> In pairs: one is the robot on the grid, the other lays command cards to reach the treasure. Run the cards one by one.', 'Find a <b>bug</b>: the teacher swaps one card. Which step went wrong?', '<b>Decompose</b> “get ready for school” into 6 small steps.', 'Draw the flowchart for brushing your teeth, with one question: “Is the toothpaste on?” yes / no.'],
  extraSections: `<section><h2>Flowchart shapes</h2><table><tr><th>Shape</th><th>Means</th></tr><tr><td>⬭ oval</td><td>Start / End</td></tr><tr><td>▭ box</td><td>A step: “put toothpaste on the brush”</td></tr><tr><td>◇ diamond</td><td>A question with yes / no: “Is it dark?”</td></tr><tr><td>→ arrow</td><td>What comes next</td></tr></table><p class="small">In BlockML, the same ideas are blocks: a step is one block, a question is an <b>if</b>, and the arrows are the order of the blocks.</p></section>`,
  challenges: ['⭐ Write the algorithm to walk from your desk to the classroom door.', '⭐⭐ Use a REPEAT card: “REPEAT 3: FORWARD 1” to make the program shorter.'],
  quiz: [['An algorithm is…', ['exact steps in order', 'a picture', 'a robot', 'a game']], ['In a flowchart, a question is drawn as a…', ['diamond', 'circle', 'star', 'line']], ['Breaking a big job into small steps is called…', ['decomposition', 'a bug', 'a loop', 'a costume']]],
});

// ---- My Animated Story (project) ---------------------------------------------------------
card({
  slug: 'my-animated-story', objective: 'I can plan and make a short animated story of my own.',
  about: 'Use everything from the Animation Studio: sprites that walk, talk, glide and change costumes, backdrops that change, sounds, and messages (broadcast) so the characters take turns. Plan your story on a storyboard first: 3 to 4 scenes. Then build it and share it.',
  learn: ['A storyboard: scenes in order', 'Backdrops for scenes: <b>switch backdrop</b>', 'Characters take turns with <b>broadcast</b>', 'Share: friends watch and say one thing they liked'],
  need: ['A laptop with BlockML Studio', 'A storyboard sheet (4 boxes) and a pencil'],
  steps: ['Choose a story: a festival day, a lost kitten, a trip to the Moon, a story from your language class.', 'Draw 4 scenes on the storyboard and write one line each character says.', 'Build scene 1: backdrop, characters, words. Test.', 'Add the other scenes with <b>switch backdrop</b> and <b>broadcast</b>. Add sounds or your recorded voice.', 'Share it: a friend watches and tells one thing they liked and one idea.'],
  extraSections: `<section><h2>Storyboard</h2><table><tr><th>Scene 1</th><th>Scene 2</th><th>Scene 3</th><th>Scene 4</th></tr><tr><td style="height:90px">&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr><tr><td>Words:</td><td>Words:</td><td>Words:</td><td>Words:</td></tr></table><h3>Rubric</h3><table><tr><td>The story has a start, middle and end</td><td>⭐⭐</td></tr><tr><td>Characters take turns (broadcast)</td><td>⭐⭐</td></tr><tr><td>At least 2 backdrops and 1 sound</td><td>⭐⭐</td></tr><tr><td>Own idea and drawings</td><td>⭐⭐</td></tr></table></section>`,
  challenges: ['⭐ Add a title screen and “The End”.', '⭐⭐ Let the viewer choose: press 1 or 2 to pick how the story ends.'],
  quiz: [['A storyboard is…', ['scenes drawn in order before building', 'a backdrop', 'a sound', 'a variable']], ['How do characters take turns?', ['broadcast and when I receive', 'forever', 'delete clone', 'pen down']], ['Which block changes the scene?', ['switch backdrop', 'move 10 steps', 'next costume', 'say']]],
});

// ---- Controller Challenge (project) -------------------------------------------------------
card({
  slug: 'controller-challenge', objective: 'I can choose the best controller for a game and explain why.',
  about: 'You have used five controllers: the mouse, your hand, your face, your voice and loudness. Each one is good for some games and hard for others. Today, take one of your games and change its controller: Hungry Fish with your nose? Parachute Pal with your voice? Test which is the most fun and the most accurate.',
  learn: ['Different inputs: mouse, keys, hand, face, voice, loudness', 'Swapping the controller in a game', 'Testing: fun, easy, accurate', 'AI controllers can be wrong: light, noise, distance'],
  need: [CAMERA_NEED, 'Your projects from this unit'],
  steps: ['Pick a game: Hungry Fish, Cat and Mouse, Parachute Pal or Fruit Catcher.', 'Change the controller. Example: in Hungry Fish, replace <b>point towards mouse-pointer</b> with <b>go to</b> the nose tip x and y.', 'Play 1 minute with the old controller and 1 minute with the new. Write both scores.', 'Fill in the table: which controller is the most fun? Which is the most accurate? Why?', 'Show the class your new version.'],
  extraSections: `<section><h2>Controller test</h2><table><tr><th>Controller</th><th>Score in 1 minute</th><th>Fun (1–5)</th><th>Easy (1–5)</th><th>When it went wrong</th></tr><tr><td>Mouse / keys</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr><tr><td>Hand</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr><tr><td>Face</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr><tr><td>Voice / loudness</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr></table></section>`,
  challenges: ['⭐ A game with two controllers at once: steer with your head, jump with a clap.', '⭐⭐ A game for someone who can’t use their hands: which controller would you choose?'],
  quiz: [['Which controller can be confused by a dark room?', ['the camera (hand or face)', 'the keyboard', 'the mouse', 'none']], ['Which can be confused by a noisy room?', ['voice and loudness', 'the mouse', 'the keyboard', 'the face']], ['To compare controllers fairly, we…', ['play the same time with each and write the scores', 'guess', 'only try one', 'ask the computer']]],
});

// ==== Unit 4: Apps That Help ===============================================================
const contains = (a, b) => bool('operator_contains', { STRING1: a, STRING2: b });
const addTo = (list, item) => ({ op: 'data_addtolist', inputs: { ITEM: item }, fields: { LIST: list } });
const clearList = (list) => ({ op: 'data_deletealloflist', fields: { LIST: list } });
const listItem = (list, index) => op('data_itemoflist', { INDEX: index }, { LIST: list });

// ---- My Calculator: ask, answer, maths ------------------------------------------------
both('calculator', (buggy) => {
  const p = project();
  p.variable('a', 0); p.variable('b', 0); p.variable('sign', '+'); p.variable('result', 0);
  p.showVariable('result');
  p.addStage([cost(p, 'plain', S.PLAIN)]);
  const sum = (sign, value) => ifThen(eq(v('sign'), sign), set('result', value));
  p.addSprite('Calc', costs(p, S.HELPER_COSTUMES), [
    [flag, costume('smile'), goTo(0, -30), sayFor('I am your calculator. Click me!', 2)],
    [whenClicked, costume('think'),
      ask('First number?'), set('a', answer()),
      ask('Second number?'), set('b', answer()),
      ask('Which sign: + - x or / ?'), set('sign', answer()),
      sum('+', add(v('a'), v('b'))), sum('-', buggy ? add(v('a'), v('b')) : sub(v('a'), v('b'))),
      sum('x', mul(v('a'), v('b'))), sum('/', div(v('a'), v('b'))),
      costume('smile'), say(joinAll(v('a'), ' ', v('sign'), ' ', v('b'), ' = ', v('result')))],
  ], { x: 0, y: -30, size: 120 });
  return p;
});
card({
  slug: 'calculator', objective: 'I can make an app that asks for numbers and does the maths.',
  about: 'An <b>app</b> asks you something, works it out, and shows the answer. <b>ask</b> shows a box to type in; what you typed is the <b>answer</b>. We keep each answer in a variable, then use the maths blocks: <b>+ − × ÷</b>.',
  learn: ['<b>ask</b> and <b>answer</b>: input from the keyboard', 'Variables keep the numbers', 'The maths blocks', 'One <b>if</b> for each sign', 'Testing: try numbers where you know the answer'],
  need: ['A laptop with BlockML Studio'],
  steps: ['Press the green flag, then click the calculator.', 'Type 12, then 3, then +. Then try -, x and /.', 'Find the if for x. Which maths block does it use?', 'Test with easy numbers you can check in your head: 10 and 2.'],
  tryThis: ['Add % (12 % 5 = the remainder 2) with the <b>mod</b> block.', 'Say “Can’t divide by 0!” when the second number is 0.'],
  bug: { symptom: '9 − 4 gives 13.', hints: ['Which block does the - sign use?'], answer: 'The <b>-</b> if uses the <b>+</b> block. Change it to <b>a − b</b>.' },
  challenges: ['⭐ A shop app: price × how many = total.', '⭐⭐ A tip app: work out 10% of a bill.'],
  quiz: [['The text you type after ask is kept in…', ['answer', 'score', 'costume', 'timer']], ['How do we test a calculator?', ['use numbers where we know the answer', 'press the flag many times', 'change the colour', 'make it bigger']], ['Which block multiplies?', ['×', '+', '−', 'join']]],
});

// ---- Quiz Master: if, score -----------------------------------------------------------
const QUIZ = [['What is the capital of India?', 'Delhi'], ['What is 7 x 8?', '56'], ['Which planet is called the red planet?', 'Mars']];
both('quiz-master', (buggy) => {
  const p = project();
  p.variable('score', 0);
  p.showVariable('score');
  p.addStage([cost(p, 'stage', S.STAGE_LIGHTS)], [], { sounds: sounds(p, 'chime', 'uhoh', 'win') });
  const question = ([q, right], i) => [ask(q), ifElse(eq(answer(), buggy && i === 1 ? '54' : right),
    [change('score', 1), startSound('chime'), costume('smile'), sayFor('Correct!', 1.5)],
    [startSound('uhoh'), costume('oops'), sayFor(join2('Oops! It is ', right), 2)])];
  p.addSprite('Host', costs(p, S.HELPER_COSTUMES), [
    [flag, set('score', 0), costume('smile'), goTo(0, -40), sayFor('Welcome to Quiz Master!', 2),
      ...QUIZ.flatMap(question), costume('smile'), say(joinAll('You scored ', v('score'), ' out of ', QUIZ.length, '!'))],
  ], { x: 0, y: -40, size: 120, sounds: sounds(p, 'chime', 'uhoh') });
  return p;
});
card({
  slug: 'quiz-master', objective: 'I can make a quiz with my own questions and a score.',
  about: 'Each question is an <b>ask</b>, then an <b>if … else</b>: if the answer is right, add 1 to the score and cheer; else, say the right answer. Change the questions to your own: a quiz for your friends about your favourite subject.',
  learn: ['<b>if answer = …</b>: checking an answer', 'The score <b>variable</b>: set to 0 at the start, change by 1', 'Sounds for right and wrong', 'Making it your own'],
  need: ['A laptop with BlockML Studio'],
  steps: ['Press the green flag and play the quiz.', 'Find the question about Mars. Where is the right answer written?', 'Change all three questions to your own. Make one about science, one about maths, one about sport.', 'Swap laptops with a friend and play each other’s quiz.'],
  tryThis: ['Add two more questions.', 'Give a star message if the score is full marks.'],
  bug: { symptom: 'You answer 56 for 7 × 8 and the quiz says “Oops”.', hints: ['What answer does the second question check for?'], answer: 'It checks for <b>54</b>. Change it to <b>56</b>.' },
  challenges: ['⭐ Accept both “Delhi” and “New Delhi” (use <b>or</b>).', '⭐⭐ A timer: answer within 10 seconds or it counts as wrong.'],
  quiz: [['Where do we keep the number of right answers?', ['a score variable', 'a costume', 'a backdrop', 'a sound']], ['Why set score to 0 at the start?', ['so every game starts fresh', 'to make it fast', 'to change colour', 'it is not needed']], ['if … else does…', ['one thing when right, another when wrong', 'nothing', 'the same thing twice', 'a loop']]],
});

// ---- Times-Table Tutor: repeat with a counter; the computer speaks ------------------------
both('times-table-tutor', (buggy) => {
  const p = project('voice');
  p.variable('table', 2); p.variable('i', 1); p.variable('result', 0);
  p.list('lines');
  p.showList('lines', { x: 5, y: 5, width: 160, height: 260 });
  p.addStage([cost(p, 'plain', S.PLAIN)]);
  p.addSprite('Tutor', costs(p, S.HELPER_COSTUMES), [
    [flag, clearList('lines'), costume('smile'), goTo(120, -40), ask('Which times table shall I say?'), set('table', answer()), set('i', 1),
      repeat(10, set('result', mul(v('table'), v('i'))),
        say(joinAll(v('table'), ' × ', v('i'), ' = ', v('result'))), addTo('lines', joinAll(v('table'), ' × ', v('i'), ' = ', v('result'))),
        voice.speak(joinAll(v('table'), ' times ', v('i'), ' is ', v('result'))), wait(1.2), ...(buggy ? [] : [change('i', 1)])),
      say('Now you try! Say it with me.')],
  ], { x: 120, y: -40, size: 110 });
  return p;
});
card({
  slug: 'times-table-tutor', ai: 'the computer speaks (text to speech)',
  objective: 'I can make a tutor that says any times table out loud.',
  about: 'A <b>repeat 10</b> loop and a <b>counter</b>: <b>i</b> starts at 1 and goes up by 1 each time round, so the tutor says table × 1, × 2 … × 10. Each line is spoken by the computer and written in a <b>list</b>. Ten lines of maths from a few blocks!',
  learn: ['A <b>counter</b> variable: start at 1, change by 1', '<b>repeat 10</b> with the counter inside', 'A <b>list</b> remembers every line', 'Text to speech: the computer reads words aloud'],
  need: ['A laptop with BlockML Studio, speakers'],
  steps: ['Press the green flag and type 7.', 'Listen and watch the list fill up.', 'Find the block that makes <b>i</b> go up. What happens without it?', 'Change repeat 10 to repeat 12.'],
  tryThis: ['Make it say the table backwards, from 10 down to 1.', 'Ask a question after each line: “What is 7 × 4?”'],
  bug: { symptom: 'The tutor says “7 × 1 = 7” ten times.', hints: ['Which variable should go up each time?'], answer: 'The <b>change i by 1</b> block is missing at the end of the loop.' },
  challenges: ['⭐ Say the table in Hindi words too.', '⭐⭐ Test mode: the tutor asks 5 random questions and scores you.'],
  quiz: [['A counter variable goes up by…', ['1 each time round', '10 at once', 'nothing', 'itself']], ['Where are the lines remembered?', ['in a list', 'in a costume', 'in the backdrop', 'in the microphone']], ['repeat 10 runs the blocks inside…', ['10 times', 'forever', 'once', 'never']]],
});

// ---- Class Vote: click a sprite, count votes --------------------------------------------
const VOTES = [['Mango', '#f59e0b', -150], ['Apple', '#ef4444', 0], ['Banana', '#eab308', 150]];
both('class-vote', (buggy) => {
  const p = project();
  for (const [name] of VOTES) { p.variable(name, 0); }
  VOTES.forEach(([name], i) => p.showVariable(name, { x: 5 + i * 130, y: 5 }));
  p.addStage([cost(p, 'party', S.PARTY)], [[flag, ...VOTES.map(([n]) => set(n, 0))]], { sounds: sounds(p, 'pop') });
  for (const [name, fill, x] of VOTES) {
    const counts = buggy && name === 'Banana' ? 'Apple' : name;
    p.addSprite(name, [cost(p, name, S.voteCard(name, fill))], [
      [whenClicked, change(counts, 1), startSound('pop'), changeSize(10), wait(0.1), changeSize(-10)],
    ], { x, y: 0, sounds: sounds(p, 'pop') });
  }
  p.addSprite('Counter', costs(p, S.HELPER_COSTUMES), [
    [flag, goTo(0, -125), costume('smile'), say('Click your favourite fruit. Press W for the winner.')],
    [whenKey('w'), ifElse(and(gt(v('Mango'), v('Apple')), gt(v('Mango'), v('Banana'))), [say('Mango wins!')],
      [ifElse(and(gt(v('Apple'), v('Mango')), gt(v('Apple'), v('Banana'))), [say('Apple wins!')],
        [ifElse(and(gt(v('Banana'), v('Mango')), gt(v('Banana'), v('Apple'))), [say('Banana wins!')], [say('It’s a tie!')])])])],
  ], { x: 0, y: -125, size: 60 });
  return p;
});
card({
  slug: 'class-vote', objective: 'I can make a voting app that counts clicks and finds the winner.',
  about: 'Each fruit card is a sprite. <b>When this sprite is clicked</b>, it adds 1 to its own variable. Press W and the counter compares the numbers with <b>greater than</b> and <b>and</b> to find the winner. Use it for a real class vote!',
  learn: ['<b>when this sprite clicked</b>', 'One variable per choice', '<b>and</b>: bigger than both others', 'A tie: when nobody wins'],
  need: ['A laptop with BlockML Studio (a projector for the class vote)'],
  steps: ['Press the green flag. Everyone in the class clicks their favourite fruit once.', 'Press W. Who won?', 'Click a card: which script runs?', 'Change the fruits to a real question: “Where shall we go on the class trip?”'],
  tryThis: ['Add a fourth choice.', 'Show the votes as a bar: each vote makes a sprite taller.'],
  bug: { symptom: 'Clicking Banana gives the vote to Apple.', hints: ['Which variable does Banana’s script change?'], answer: 'Banana changes <b>Apple</b>. Change it to <b>Banana</b>.' },
  challenges: ['⭐ Stop people voting twice by waiting 2 seconds after each vote.', '⭐⭐ Show the percentage for each fruit.'],
  quiz: [['What starts a fruit’s script?', ['clicking that sprite', 'the space key', 'the timer', 'a sound']], ['To win, a fruit needs more votes than…', ['both other fruits', 'one fruit', 'nothing', '10']], ['When no fruit has the most votes, it is a…', ['tie', 'bug', 'loop', 'costume']]],
});

// ---- QR Code Reader: AI reads codes -----------------------------------------------------
const scanAI = {
  camera: (state = 'on') => ({ op: 'blockmlScan_setCamera', fields: { STATE: state } }),
  transparency: (n) => ({ op: 'blockmlScan_setTransparency', inputs: { VALUE: n } }),
  seen: () => bool('blockmlScan_isQrSeen'),
  text: () => op('blockmlScan_qrText'),
};
both('qr-reader', (buggy) => {
  const p = project('scan', 'voice');
  p.variable('last', '');
  p.list('scanned');
  p.showList('scanned', { x: 5, y: 5, width: 200, height: 200 });
  p.addStage([cost(p, 'plain', S.PLAIN)]);
  p.addSprite('Reader', costs(p, S.HELPER_COSTUMES), [
    [flag, scanAI.camera('on'), scanAI.transparency(30), clearList('scanned'), set('last', ''), goTo(150, -100), costume('think'), say('Show me a QR code!'),
      forever(ifThen(buggy ? not(scanAI.seen()) : scanAI.seen(), ifThen(not(eq(scanAI.text(), v('last'))),
        set('last', scanAI.text()), addTo('scanned', v('last')), costume('smile'), say(v('last')), voice.speak(v('last')))))],
  ], { x: 150, y: -100, size: 70 });
  return p;
});
card({
  slug: 'qr-reader', ai: 'AI that finds and reads codes in the camera picture',
  objective: 'I can make an app that reads QR codes and says what they contain.',
  about: 'A QR code is a picture that holds text: a website, a message, a price. The camera AI finds the code in the picture and <b>reads</b> it. Our reader says the text, speaks it, and keeps a list of everything scanned. Shops, tickets and payments use the same idea.',
  learn: ['QR codes hold text', '<b>is a QR code seen?</b> and <b>QR text</b>', 'Only say it when it is a <b>new</b> code (not equal to the last one)', 'A list of everything scanned'],
  need: [CAMERA_NEED, 'Printed QR codes (the <a href="../../printables/qr">QR code sheet</a>), or a QR code on a phone screen'],
  steps: ['Press the green flag, allow the camera, and show a QR code.', 'Show three different codes. Watch the list.', 'Why does it not say the same code again and again? Find the block that stops it.', 'Make your own QR code with your teacher (a free QR maker) holding a message for a friend.'],
  tryThis: ['Make a treasure hunt: each code says where the next one is hidden.', 'Count how many codes were scanned.'],
  bug: { symptom: 'The reader never reads anything when you show a code.', hints: ['Read the first if: when does it run?'], answer: 'It checks <b>not</b> QR seen. Remove the <b>not</b>.' },
  challenges: ['⭐ Play a sound for each new code.', '⭐⭐ A library app: each book has a code; scanning says the book’s name and who borrowed it.'],
  quiz: [['A QR code holds…', ['text, like a message or a website', 'a photo of you', 'sound', 'nothing']], ['Who finds the code in the camera picture?', ['the AI', 'the keyboard', 'the speaker', 'the mouse']], ['Why compare with “last”?', ['so the same code isn’t said again and again', 'to make it faster', 'to change colour', 'to scan two codes']]],
});

// ==== Unit 5: Game Maker ===================================================================

// ---- Maze Runner: arrow keys, touching a colour -------------------------------------------
const WALL = '#1e3a8a';
const EXIT = '#22c55e';
both('maze-runner', (buggy) => {
  const p = project();
  p.addStage([cost(p, 'maze', S.MAZE)]);
  const step = (keyName, dx, dy, guard = true) => ifThen({ op: 'sensing_keypressed', inputs: { KEY_OPTION: { menu: 'sensing_keyoptions', field: 'KEY_OPTION', value: keyName } } },
    ...(dx ? [changeX(dx)] : [changeY(dy)]),
    ...(guard ? [ifThen(touchingColour(WALL), ...(dx ? [changeX(-dx)] : [changeY(-dy)]))] : []));
  p.addSprite('Runner', [cost(p, 'runner', S.RUNNER)], [
    [flag, goTo(-200, 140), resetTimer, say('Find the green exit!'), wait(1.5), say(''),
      repeatUntil(touchingColour(EXIT), step('right arrow', 3, 0, !buggy), step('left arrow', -3, 0), step('up arrow', 0, 3), step('down arrow', 0, -3)),
      startSound('win'), say(joinAll('You escaped in ', { op: 'operator_round', inputs: { NUM: timer() } }, ' seconds!'))],
  ], { x: -200, y: 140, sounds: sounds(p, 'win') });
  return p;
});
card({
  slug: 'maze-runner', objective: 'I can make a maze game where walls stop the player.',
  about: 'The arrow keys move the runner a few steps. After each step we ask: <b>touching the wall colour?</b> If yes, step back. So the walls feel solid. The loop runs <b>until</b> the runner touches the green exit, then the timer says how fast you were.',
  learn: ['<b>key pressed?</b> inside a loop: smooth movement', '<b>touching colour</b>: walls you can’t walk through', '<b>repeat until</b> you reach the exit', 'The <b>timer</b>'],
  need: ['A laptop with BlockML Studio'],
  steps: ['Press the green flag and reach the exit with the arrow keys.', 'Find the four ifs. Which one is for the up arrow?', 'Why does the runner step back after touching the wall?', 'Paint your own maze in the backdrop. Use the same dark blue for walls (use the colour picker).'],
  tryThis: ['Add a key: touching it opens a door.', 'Make the runner faster (5 steps).'],
  bug: { symptom: 'The runner walks straight through walls when going right.', hints: ['Compare the right-arrow if with the left-arrow if.'], answer: 'The right-arrow if has no <b>if touching colour → change x by −3</b>. Add it.' },
  challenges: ['⭐ A second level: a new backdrop when you escape.', '⭐⭐ A monster that walks up and down a corridor.'],
  quiz: [['What makes the walls solid?', ['stepping back when touching the wall colour', 'a bigger sprite', 'a sound', 'the timer']], ['repeat until touching green ends when…', ['you reach the exit', 'you press space', 'time runs out', 'never']], ['Which block counts seconds?', ['timer', 'score', 'costume', 'answer']]],
});

// ---- Guess My Number: random, bigger or smaller -------------------------------------------
both('guess-my-number', (buggy) => {
  const p = project();
  p.variable('secret', 0); p.variable('tries', 0);
  p.showVariable('tries');
  p.addStage([cost(p, 'space', S.SPACE)]);
  p.addSprite('Bot', [cost(p, 'bot', S.NUMBER_BOT)], [
    [flag, set('secret', random(1, 100)), set('tries', 0), goTo(0, -20), sayFor('I am thinking of a number from 1 to 100.', 2),
      ask('Your guess?'),
      repeatUntil(eq(answer(), v('secret')), change('tries', 1),
        ifElse(lt(answer(), v('secret')), [ask(buggy ? 'Smaller! Guess again.' : 'Bigger! Guess again.')], [ask(buggy ? 'Bigger! Guess again.' : 'Smaller! Guess again.')])),
      change('tries', 1), startSound('win'), say(joinAll('Yes! It was ', v('secret'), '. You took ', v('tries'), ' tries.'))],
  ], { x: 0, y: -20, size: 120, sounds: sounds(p, 'win') });
  return p;
});
card({
  slug: 'guess-my-number', objective: 'I can make a guessing game where the computer picks a secret number.',
  about: 'The computer picks a <b>random</b> number and keeps it secret in a variable. You guess; it tells you <b>bigger</b> or <b>smaller</b> until you get it. Clever players halve the gap every time: 50, then 25 or 75… and win in 7 tries or fewer.',
  learn: ['<b>pick random 1 to 100</b>', 'Comparing: <b>less than</b>', '<b>repeat until</b> the guess is right', 'A clever strategy: halve the gap'],
  need: ['A laptop with BlockML Studio'],
  steps: ['Press the green flag and play.', 'Play again. Start with 50 every time. How many tries do you need?', 'Tick the <b>secret</b> variable to peek. (Untick before your friend plays!)', 'Change it to 1 to 1000. How many tries now?'],
  tryThis: ['Allow only 7 tries; after that, you lose.', 'Say “very close!” when you are within 5.'],
  bug: { symptom: 'The secret is 30, you guess 50, and it says “Bigger!”', hints: ['If your guess is less than the secret, what should it say?'], answer: 'The two messages are swapped: <b>less than</b> → “Bigger!”, else → “Smaller!”.' },
  challenges: ['⭐ Keep the best score (fewest tries) in a variable.', '⭐⭐ Swap roles: you think of a number and the computer guesses.'],
  quiz: [['Where is the secret number kept?', ['in a variable', 'in a costume', 'on the stage', 'in the timer']], ['Your guess is 40 and the secret is 70. The game says…', ['Bigger!', 'Smaller!', 'Yes!', 'Nothing']], ['The best first guess for 1 to 100 is…', ['50', '1', '100', '99']]],
});

// ---- Balloon Pop: clones, click, score --------------------------------------------------
both('balloon-pop', (buggy) => {
  const p = project();
  p.variable('score', 0);
  p.showVariable('score');
  p.addStage([cost(p, 'sky', S.SKY)]);
  p.addSprite('Balloon', [cost(p, 'red', S.BALLOON('#ef4444')), cost(p, 'blue', S.BALLOON('#3b82f6')), cost(p, 'yellow', S.BALLOON('#facc15')), cost(p, 'pop', S.POP)], [
    [flag, hide, set('score', 0), resetTimer, repeatUntil(gt(timer(), 30), cloneOf('_myself_'), wait(0.8)), wait(1), say(joinAll('Time up! You popped ', v('score'))), show, goTo(0, 0), costume('pop')],
    [whenClone, costumeBy(random(1, 3), 'red'), goTo(random(-200, 200), -200), show, repeatUntil(gt(yPosition(), 190), changeY(3)), deleteClone],
    [whenClicked, ...(buggy ? [set('score', 1)] : [change('score', 1)]), startSound('pop'), costume('pop'), wait(0.15), deleteClone],
  ], { visible: false, sounds: sounds(p, 'pop') });
  return p;
});
card({
  slug: 'balloon-pop', objective: 'I can make a game with many balloons made by clones.',
  about: 'One Balloon sprite makes <b>clones</b>: copies of itself, every 0.8 seconds. Each clone picks a colour and a random place, floats up, and <b>deletes itself</b> at the top. Click a clone: it pops and the score goes up. 30 seconds: how many can you pop?',
  learn: ['<b>create clone of myself</b>', '<b>when I start as a clone</b>: what each copy does', '<b>delete this clone</b>', '<b>set</b> versus <b>change</b> a variable'],
  need: ['A laptop with BlockML Studio'],
  steps: ['Press the green flag and pop balloons for 30 seconds.', 'Find the block that makes the copies. How often?', 'What does each clone do? Read its script.', 'Make the balloons float faster after 15 seconds.'],
  tryThis: ['Add a bomb balloon: popping it takes away 3 points.', 'Make small balloons worth 2 points.'],
  bug: { symptom: 'However many balloons you pop, the score stays at 1.', hints: ['What is the difference between “set score to 1” and “change score by 1”?'], answer: 'It uses <b>set score to 1</b>. Use <b>change score by 1</b>.' },
  challenges: ['⭐ A golden balloon that appears once and is worth 10.', '⭐⭐ Pop balloons with your finger using the hand AI (touching the Brush from Air Painter).'],
  quiz: [['A clone is…', ['a copy of a sprite', 'a sound', 'a backdrop', 'a variable']], ['Why delete the clone at the top?', ['so the game doesn’t fill up with copies', 'to get points', 'to change colour', 'it is not needed']], ['change score by 1 …', ['adds 1 to the score', 'makes the score 1', 'resets the score', 'hides the score']]],
});

// ---- Meteor Dodge: lives, game over ---------------------------------------------------------
both('meteor-dodge', (buggy) => {
  const p = project();
  p.variable('lives', 3); p.variable('dodged', 0);
  p.showVariable('lives'); p.showVariable('dodged', { x: 5, y: 32 });
  p.addStage([cost(p, 'space', S.SPACE)]);
  p.addSprite('Ship', [cost(p, 'ship', S.SHIP)], [
    [flag, goTo(0, -140), forever(
      ifThen({ op: 'sensing_keypressed', inputs: { KEY_OPTION: { menu: 'sensing_keyoptions', field: 'KEY_OPTION', value: 'left arrow' } } }, changeX(-6)),
      ifThen({ op: 'sensing_keypressed', inputs: { KEY_OPTION: { menu: 'sensing_keyoptions', field: 'KEY_OPTION', value: 'right arrow' } } }, changeX(6)))],
  ], { x: 0, y: -140, size: 70 });
  p.addSprite('Meteor', [cost(p, 'meteor', S.METEOR)], [
    [flag, set('lives', 3), set('dodged', 0), repeatUntil(lt(v('lives'), 1),
      goTo(random(-220, 220), 190), setSize(random(60, 120)),
      repeatUntil(or(touching('Ship'), lt(yPosition(), -175)), changeY(-5), { op: 'motion_turnright', inputs: { DEGREES: 4 } }),
      ifElse(touching('Ship'), [change('lives', buggy ? 1 : -1), startSound('boom')], [change('dodged', 1)])),
    hide, broadcast('game over')],
    [whenReceive('game over'), stopAll],
  ], { sounds: sounds(p, 'boom') });
  p.addSprite('Message', [cost(p, 'helper', S.HELPER_COSTUMES[1][1])], [
    [flag, hide], [whenReceive('game over'), show, say(joinAll('Game over! You dodged ', v('dodged'), ' meteors.')), wait(3)],
  ], { visible: false, x: 0, y: 0 });
  return p;
});
card({
  slug: 'meteor-dodge', objective: 'I can make a game with lives and a game-over screen.',
  about: 'Steer the ship with the arrow keys. Meteors fall one at a time; dodge them and the <b>dodged</b> count goes up, get hit and you lose a <b>life</b>. When lives reach 0, the meteor broadcasts <b>game over</b>.',
  learn: ['<b>Lives</b>: a variable that goes down', '<b>repeat until</b> no lives are left', '<b>or</b>: stop falling when hit or at the bottom', 'A game-over message'],
  need: ['A laptop with BlockML Studio'],
  steps: ['Press the green flag and dodge!', 'Find where lives go down. Where do they start?', 'Make the meteors fall faster.', 'Why do meteors have random sizes?'],
  tryThis: ['A heart that gives back a life.', 'The meteors fall faster every 10 dodged.'],
  bug: { symptom: 'Getting hit gives you more lives, so the game never ends.', hints: ['What happens to lives when the meteor touches the ship?'], answer: 'It changes lives by <b>1</b>. It must be <b>−1</b>.' },
  challenges: ['⭐ A shield: press space for 3 seconds of safety, once per game.', '⭐⭐ Steer with your nose (face AI), like the Fruit Catcher.'],
  quiz: [['When lives reach 0, the game…', ['is over', 'speeds up', 'adds a life', 'restarts the computer']], ['“or” is true when…', ['at least one part is true', 'both are false', 'nothing happens', 'it is dark']], ['Which variable goes down when you are hit?', ['lives', 'dodged', 'timer', 'answer']]],
});

// ---- Race Car: steering, stay on the road ----------------------------------------------------
const GRASS = '#4ade80';
both('race-car', (buggy) => {
  const p = project();
  p.variable('speed', 0);
  p.showVariable('speed');
  p.addStage([cost(p, 'road', S.ROAD)]);
  const key = (k) => ({ op: 'sensing_keypressed', inputs: { KEY_OPTION: { menu: 'sensing_keyoptions', field: 'KEY_OPTION', value: k } } });
  p.addSprite('Car', [cost(p, 'car', S.CAR)], [
    [flag, goTo(-104, -159), pointIn(-35), resetTimer, forever(
      ifThen(key('left arrow'), { op: 'motion_turnleft', inputs: { DEGREES: 4 } }),
      ifThen(key('right arrow'), { op: 'motion_turnright', inputs: { DEGREES: 4 } }),
      ifElse(touchingColour(buggy ? '#475569' : GRASS), [set('speed', 1), say('Off the road!')], [set('speed', 4), say('')]),
      moveSteps(v('speed')),
      ifThen(gt(yPosition(), 170), startSound('win'), say(joinAll('Finished in ', { op: 'operator_round', inputs: { NUM: timer() } }, ' seconds!')), stopAll))],
  ], { x: -104, y: -159, direction: -35, size: 60, sounds: sounds(p, 'win') });
  return p;
});
card({
  slug: 'race-car', objective: 'I can make a racing game where the grass slows you down.',
  about: 'The car always moves forward at its <b>speed</b>; the arrow keys <b>turn</b> it. If it touches the green grass, the speed drops to 1. Drive to the top of the road as fast as you can. Real self-driving cars also check: am I still on the road?',
  learn: ['Turning and moving: steering', 'A <b>speed</b> variable', '<b>touching colour</b> for the grass', 'Finish line: y greater than 170'],
  need: ['A laptop with BlockML Studio'],
  steps: ['Press the green flag and drive to the top.', 'Try going on the grass. What happens?', 'Find the speed blocks. Make the car faster on the road.', 'Paint a new road in the backdrop (keep the grass the same green).'],
  tryThis: ['A puddle that spins the car.', 'Best time: remember the fastest finish.'],
  bug: { symptom: 'The car crawls on the road and goes fast on the grass.', hints: ['Which colour does the if check?'], answer: 'It checks the <b>road grey</b>. Pick the <b>grass green</b> instead.' },
  challenges: ['⭐ A second car for a friend, with the W A D keys.', '⭐⭐ Steer by tilting your head (face AI: head tilt).'],
  quiz: [['What slows the car down?', ['touching the grass colour', 'the timer', 'the finish line', 'the sound']], ['The arrow keys…', ['turn the car', 'stop the game', 'change the backdrop', 'add points']], ['Finishing means y is…', ['greater than 170', 'less than 0', 'equal to 4', 'zero']]],
});

// ---- Game Jam (project) -------------------------------------------------------------------
card({
  slug: 'game-jam', objective: 'I can plan and make my own small game in two classes.',
  about: 'A game jam is a short time to make a game. Pick an idea, draw it on paper, list the sprites and what each one does, then build it. Use the blocks you know: keys or the mouse, touching, a score, a timer, clones, lives. Keep it small and finish it!',
  learn: ['Plan on paper first: the goal, the sprites, the rules', 'Decompose: one job per sprite', 'Test and fix', 'Show your game to others and listen to their ideas'],
  need: ['A laptop with BlockML Studio', 'The game plan sheet (below), a pencil'],
  steps: ['Class 1: choose an idea (ideas below) and fill in the plan sheet.', 'Build the player first and make it move. Test.', 'Add the thing to catch or avoid. Test.', 'Add a score or lives and a way to win or lose. Test.', 'Class 2: add sounds and a start message. Let two friends play it and write down one thing they liked and one thing to fix. Fix it!'],
  tryThis: ['Ideas: Catch the Rain (an umbrella), Bee and Flowers, Cricket Shot (click when the ball is near), Traffic Crossing, Space Cleaner (shoot rubbish), Penguin Slide.'],
  extraSections: `<section><h2>Game plan sheet</h2><table><tr><th>Question</th><th>My answer</th></tr><tr><td>Name of my game</td><td>&nbsp;</td></tr><tr><td>How do you win? How do you lose?</td><td>&nbsp;</td></tr><tr><td>Player sprite and how it moves (keys, mouse, hand, face, voice)</td><td>&nbsp;</td></tr><tr><td>Other sprites and their jobs</td><td>&nbsp;</td></tr><tr><td>Variables (score, lives, timer)</td><td>&nbsp;</td></tr><tr><td>Sounds</td><td>&nbsp;</td></tr></table><h3>Teacher’s rubric (stars)</h3><table><tr><td>It works: you can play and win or lose</td><td>⭐⭐⭐</td></tr><tr><td>Planned: the sheet matches the game</td><td>⭐⭐</td></tr><tr><td>Tested: a friend played and one thing was fixed</td><td>⭐⭐</td></tr><tr><td>Own idea and own drawings</td><td>⭐⭐</td></tr></table></section>`,
  challenges: ['⭐ Add a second level.', '⭐⭐ Add an AI control (hand, face or voice).'],
  quiz: [['What should you do first in a game jam?', ['plan the game on paper', 'add sounds', 'draw 10 backdrops', 'nothing']], ['Why test after each part?', ['so bugs are easy to find', 'to waste time', 'because the teacher said', 'it is not needed']], ['When a friend tests your game, you should…', ['listen and fix one thing', 'argue', 'delete it', 'hide it']]],
});

// ==== Unit 6: Teach the Computer ============================================================
const lensAI = {
  camera: (state = 'on') => ({ op: 'blockmlLens_setCamera', fields: { STATE: state } }),
  transparency: (n) => ({ op: 'blockmlLens_setTransparency', inputs: { VALUE: n } }),
  recognize: { op: 'blockmlLens_recognize' },
  thing: () => op('blockmlLens_thing'),
  confidence: () => op('blockmlLens_thingConfidence'),
};
const imgAI = {
  camera: (state = 'on') => ({ op: 'blockmlImage_setCamera', fields: { STATE: state } }),
  transparency: (n) => ({ op: 'blockmlImage_setTransparency', inputs: { VALUE: n } }),
  trained: () => bool('blockmlImage_isTrained'),
  openTrainer: { op: 'blockmlImage_openTrainer' },
  classify: { op: 'blockmlImage_classify' },
  label: () => op('blockmlImage_imageLabel'),
  confidence: (name) => op('blockmlImage_confidenceOf', { CLASS: { menu: 'blockmlImage_menu_classes', field: 'classes', value: name } }),
};

// ---- What Is AI?: AI names what the camera sees ------------------------------------------
both('what-is-ai', (buggy) => {
  const p = project('lens', 'voice');
  p.list('things I showed');
  p.showList('things I showed', { x: 5, y: 5, width: 220, height: 220 });
  p.addStage([cost(p, 'plain', S.PLAIN)]);
  p.addSprite('Robo', costs(p, S.HELPER_COSTUMES), [
    [flag, lensAI.camera('on'), lensAI.transparency(20), clearList('things I showed'), goTo(150, -110), costume('smile'), say('Show me a thing (a bottle, a cup, a banana) and press space!')],
    [whenKey('space'), costume('think'), think('Looking…'), ...(buggy ? [] : [lensAI.recognize]),
      costume('smile'), say(joinAll('I think it is a ', lensAI.thing(), '. I am ', lensAI.confidence(), '% sure.')),
      voice.speak(join2('I think it is a ', lensAI.thing())), addTo('things I showed', joinAll(lensAI.thing(), ' (', lensAI.confidence(), '%)'))],
  ], { x: 150, y: -110, size: 70 });
  return p;
});
card({
  slug: 'what-is-ai', ai: 'image recognition: AI names what it sees',
  objective: 'I can say what AI is and show an AI naming things it sees.',
  about: '<b>AI</b> (artificial intelligence) is a computer program that learned from lots of examples instead of being told every rule. This one looked at more than a million photos, so it can name about 1,000 kinds of things it sees in the camera. It also says <b>how sure</b> it is. We meet AI every day: phone face unlock, voice assistants, maps, video suggestions.',
  learn: ['AI learns from <b>examples</b>', 'AI gives a guess and <b>how sure</b> it is (confidence)', 'AI can be wrong: it only knows what it was shown', 'Where we meet AI every day'],
  need: [CAMERA_NEED, 'Things to show: a bottle, a cup, a banana, a pencil, a book, a shoe'],
  steps: ['Press the green flag, allow the camera, hold up a bottle and press space.', 'Try 6 things. Which did it name right? Which were wrong?', 'Show it your face or your pencil box. What does it say? Why?', 'In your notebook: three places where you met AI this week.'],
  tryThis: ['Show the same thing near and far. Does the confidence change?', 'Show half of a thing. Is it still sure?'],
  bug: { symptom: 'The robot always says the same thing, whatever you show.', hints: ['What must happen before the AI can say what it sees?'], answer: 'The <b>recognize</b> block is missing. The robot reads an old answer. Put <b>recognize</b> before the say block.' },
  challenges: ['⭐ Only believe it when it is more than 60% sure; otherwise say “Not sure”.', '⭐⭐ A scavenger hunt: the AI asks for a thing and checks it.'],
  quiz: [['AI learns from…', ['lots of examples', 'magic', 'the weather', 'nothing']], ['Confidence means…', ['how sure the AI is', 'how fast it is', 'its name', 'the camera size']], ['Which uses AI?', ['face unlock on a phone', 'a pencil', 'a light switch', 'a ruler']]],
});

// ---- Happy or Sad?: teach the computer with photos --------------------------------------
both('happy-or-sad', (buggy) => {
  const p = project('image');
  p.extensionStorage.blockmlImage = { version: 1, classes: ['Happy', 'Sad', 'Nobody'].map((name) => ({ name, samples: [] })) };
  p.addStage([cost(p, 'plain', S.PLAIN)]);
  p.addSprite('Emoji', costs(p, S.EMOJI_COSTUMES), [
    [flag, imgAI.camera('on'), imgAI.transparency(40), goTo(160, 100), costume('calm'),
      ifThen(not(imgAI.trained()), say('Teach me first: 10 photos of Happy faces, 10 Sad, 10 Nobody.'), imgAI.openTrainer, waitUntil(imgAI.trained())),
      say(''), forever(imgAI.classify,
        ifElse(and(eq(imgAI.label(), 'Happy'), gt(imgAI.confidence('Happy'), 70)), [costume(buggy ? 'sleepy' : 'happy')],
          [ifElse(and(eq(imgAI.label(), 'Sad'), gt(imgAI.confidence('Sad'), 70)), [costume(buggy ? 'happy' : 'sleepy')], [costume('calm')])]),
        wait(0.3))],
  ], { x: 160, y: 100, size: 80 });
  return p;
});
card({
  slug: 'happy-or-sad', ai: 'image classification you train yourself',
  objective: 'I can teach a computer to tell a happy face from a sad face with my own photos.',
  about: 'This time <b>you</b> are the teacher. Take photos of happy faces, sad faces and nobody (the empty room) in the trainer. The AI looks for patterns in your examples. Then it <b>classifies</b> each new camera picture: Happy, Sad or Nobody, with how sure it is. More and better examples make a better AI.',
  learn: ['<b>Training</b>: teaching with examples', '<b>Classes</b>: the groups (Happy, Sad, Nobody)', 'Why we need a “Nobody” class', 'More, different examples → a better AI'],
  need: [CAMERA_NEED, 'Two or three friends to give examples'],
  steps: ['Press the green flag. The trainer opens.', 'Happy: 10 photos of smiling faces (different friends, a little left and right). Sad: 10 photos of sad faces. Nobody: 10 photos of the empty seat.', 'Press <b>Train</b>, then close the trainer. Make a happy face, then a sad face.', 'Try a friend who gave no photos. Does it still work? Why or why not?'],
  tryThis: ['Teach it a third face: Surprised.', 'Train with only 2 photos each. Is it worse?'],
  bug: { symptom: 'When you are happy, the emoji looks sleepy; when sad, it smiles.', hints: ['Look at the costume in each if.'], answer: 'The costumes are swapped: <b>Happy → happy</b>, <b>Sad → sleepy</b>.' },
  challenges: ['⭐ Play a cheerful sound when Happy is seen.', '⭐⭐ Teach it Thumbs up / Thumbs down / Nobody and make a “like” counter.'],
  quiz: [['When we teach an AI with examples, it is called…', ['training', 'painting', 'deleting', 'saving']], ['Why add a “Nobody” class?', ['so the AI has an answer when no face is there', 'to make it slow', 'for fun only', 'it is a bug']], ['How do we make the AI better?', ['more and different examples', 'a bigger screen', 'a louder sound', 'fewer photos']]],
});

// ---- Rock, Paper, Scissors: hand shapes, random, rules ---------------------------------
both('rock-paper-scissors', (buggy) => {
  const p = project('hands');
  p.variable('me', ''); p.variable('computer', ''); p.variable('result', ''); p.variable('my score', 0); p.variable('computer score', 0);
  p.list('choices');
  p.showVariable('my score'); p.showVariable('computer score', { x: 5, y: 32 });
  p.addStage([cost(p, 'party', S.PARTY)]);
  const beats = (a, b) => and(eq(v('me'), a), eq(v('computer'), b));
  p.addSprite('Referee', costs(p, S.HELPER_COSTUMES), [
    [flag, handAI.camera('on'), handAI.transparency(40), clearList('choices'), addTo('choices', 'rock'), addTo('choices', 'paper'), addTo('choices', 'scissors'),
      set('my score', 0), set('computer score', 0), goTo(160, -110), costume('smile'), say('Fist = rock, open hand = paper, two fingers = scissors. Press space to play!')],
    [whenKey('space'), costume('think'), sayFor('Rock…', 0.6), sayFor('paper…', 0.6), sayFor('scissors…', 0.6), sayFor('SHOOT!', 0.4),
      set('me', '?'), ifThen(handAI.is('fist'), set('me', 'rock')), ifThen(handAI.is('open'), set('me', 'paper')), ifThen(handAI.is('victory'), set('me', 'scissors')),
      set('computer', listItem('choices', random(1, 3))), broadcast('decide')],
    [whenReceive('decide'), ifElse(eq(v('me'), '?'), [set('result', 'I couldn’t see your hand!')],
      [ifElse(eq(v('me'), v('computer')), [set('result', 'Draw!')],
        [ifElse(or(or(beats('rock', 'scissors'), beats('paper', 'rock')), beats('scissors', buggy ? 'rock' : 'paper')),
          [set('result', 'You win!'), change('my score', 1)], [set('result', 'Computer wins!'), change('computer score', 1)])])]),
    costume('smile'), say(joinAll('You: ', v('me'), ' · Computer: ', v('computer'), ' · ', v('result')))],
  ], { x: 160, y: -110, size: 70 });
  return p;
});
card({
  slug: 'rock-paper-scissors', ai: 'hand AI: the shape of your hand',
  objective: 'I can play rock, paper, scissors against the computer with my real hand.',
  about: 'The hand AI knows hand <b>shapes</b>: a fist, an open hand, two fingers (victory). Those are rock, paper and scissors. The computer picks one at <b>random</b> from a <b>list</b>. Then the rules decide: rock beats scissors, paper beats rock, scissors beat paper.',
  learn: ['Hand shapes from the AI: fist, open, victory', '<b>item random of a list</b>: the computer’s choice', 'Rules with <b>and</b> and <b>or</b>', 'Two scores'],
  need: [CAMERA_NEED],
  steps: ['Press the green flag, allow the camera, show your hand and press space.', 'On SHOOT, show rock, paper or scissors. Who won?', 'Play 10 rounds. Who is winning?', 'Find the rule “paper beats rock”. Read it aloud.'],
  tryThis: ['Say who won with the computer’s voice.', 'Best of 5: the first to 3 points wins the match.'],
  bug: { symptom: 'You show scissors, the computer shows paper, and the computer wins.', hints: ['Find the rule for scissors. What do scissors beat?'], answer: 'The rule says scissors beat <b>rock</b>. Scissors beat <b>paper</b>.' },
  challenges: ['⭐ Add “thumbs up” = start the next round, no keys.', '⭐⭐ A cheating computer: it looks at your hand first. Can you make it lose on purpose?'],
  quiz: [['How does the computer choose?', ['at random from a list', 'it copies you', 'it always picks rock', 'it asks you']], ['An open hand is…', ['paper', 'rock', 'scissors', 'nothing']], ['Rock beats…', ['scissors', 'paper', 'rock', 'everything']]],
});

// ---- Weather Buddy: live data ----------------------------------------------------------
const weatherAI = {
  get: (place) => ({ op: 'blockmlWeather_getWeather', inputs: { PLACE: place } }),
  now: (m) => op('blockmlWeather_now', {}, { MEASURE: m }),
  words: () => op('blockmlWeather_wordsNow'),
  ready: () => bool('blockmlWeather_hasWeather'),
  problem: () => op('blockmlWeather_problem'),
  rain: (h) => bool('blockmlWeather_willRain', { HOURS: h }),
};
both('weather-buddy', (buggy) => {
  const p = project('weather', 'voice');
  p.variable('temperature', 0);
  p.showVariable('temperature');
  p.addStage([cost(p, 'sky', S.SKY)]);
  p.addSprite('Buddy', costs(p, S.KID_COSTUMES), [
    [flag, goTo(-60, -60), costume('stand'), ask('Which town or city do you live in?'), say('Checking the weather…'), weatherAI.get(answer()),
      ifElse(weatherAI.ready(), [
        set('temperature', weatherAI.now('temperature (°C)')), costume('wave'),
        sayFor(joinAll('It is ', v('temperature'), '°C and ', weatherAI.words(), '.'), 3),
        ifElse(gt(v('temperature'), buggy ? 15 : 30), [say('Wear cotton clothes and carry water!')],
          [ifElse(lt(v('temperature'), buggy ? 30 : 15), [say('Wear a sweater or a jacket!')], [say('Nice weather: a T-shirt is fine.')])]),
        wait(3), ifThen(weatherAI.rain(6), say('Take an umbrella: rain is coming!'), voice.speak('Take an umbrella!'))],
      [say(join2('Sorry: ', weatherAI.problem()))])],
  ], { x: -60, y: -60, size: 110 });
  return p;
});
card({
  slug: 'weather-buddy', ai: 'live weather data from the internet',
  objective: 'I can make a buddy that reads today’s weather and tells me what to wear.',
  about: 'Apps get <b>live data</b> from the internet: weather, cricket scores, train times. Our buddy asks for your town, fetches the real weather now (from a weather service), and decides what to wear with <b>if</b>: hot → cotton and water, cold → a sweater, rain soon → an umbrella.',
  learn: ['Live <b>data</b> from the internet', 'Temperature in °C', '<b>if … else if</b>: three choices', 'Apps make decisions from data'],
  need: ['A laptop with internet'],
  steps: ['Press the green flag and type your town.', 'Is the temperature right? Check it with a weather app or the window.', 'Try a cold place (Shimla, Leh) and a hot place (Jaisalmer).', 'Find the numbers 30 and 15. What do they mean?'],
  tryThis: ['Add advice for wind.', 'Ask for two towns and say which is warmer.'],
  bug: { symptom: 'At 25°C the buddy says to carry water for the heat.', hints: ['Read the two numbers in the ifs. Which should be the “hot” number?'], answer: 'The numbers are swapped: hot is <b>more than 30</b>, cold is <b>less than 15</b>.' },
  challenges: ['⭐ Show a sun, cloud or rain costume.', '⭐⭐ A school-trip planner: check tomorrow (weather in 24 hours).'],
  quiz: [['Where does the buddy get the weather?', ['from the internet (live data)', 'it guesses', 'from the camera', 'from the microphone']], ['At 35°C the buddy says…', ['cotton and water', 'a sweater', 'nothing', 'an umbrella']], ['Live data means…', ['it is up to date now', 'it is old', 'it is made up', 'it is a game']]],
});

// ---- Talk to an AI Safely: a chatbot ---------------------------------------------------
const chatAI = {
  ask: (q) => ({ op: 'blockmlChat_ask', inputs: { QUESTION: q } }),
  answer: () => op('blockmlChat_answer'),
  blocked: () => bool('blockmlChat_wasBlocked'),
  role: (r) => ({ op: 'blockmlChat_setRole', inputs: { ROLE: r } }),
  start: { op: 'blockmlChat_start' },
  ready: () => bool('blockmlChat_isReady'),
  progress: () => op('blockmlChat_progress'),
};
{
  const p = project('chat');
  p.addStage([cost(p, 'plain', S.PLAIN)]);
  p.addSprite('Buddy', costs(p, S.HELPER_COSTUMES), [
    [flag, goTo(130, -80), costume('think'), chatAI.role('You are Buddy, a kind helper for a 10-year-old in India. Answer in 2 short, simple sentences.'), chatAI.start,
      repeatUntil(chatAI.ready(), say(joinAll('Loading my brain… ', chatAI.progress(), '%'))), costume('smile'),
      forever(ask('Ask me anything (about animals, space, games…)'), costume('think'), think('Thinking…'), chatAI.ask(answer()),
        ifElse(chatAI.blocked(), [costume('oops'), say('Let’s talk about something else. Ask a grown-up about that one.')], [costume('smile'), say(chatAI.answer())]))],
  ], { x: 130, y: -80, size: 80 });
  write('talk-to-ai', 'project.sb3', p);
}
card({
  slug: 'talk-to-ai', ai: 'a chatbot (a small language model on this computer)',
  objective: 'I can ask a chatbot good questions and follow the safety rules.',
  about: 'A <b>chatbot</b> is an AI that writes answers. It learned from a huge amount of text, so it is good with words, but it can still be <b>wrong</b> or make things up. This one runs on your own computer and has a safety check. Good questions are clear and short. And some things we never tell any chatbot.',
  learn: ['A chatbot writes answers from what it learned', 'Good questions get better answers', 'Chatbots can be wrong: check facts', 'Safety: never share your name, address, school, phone or photos'],
  need: ['A laptop (the first time, the AI downloads once; then it works offline)'],
  steps: ['Press the green flag and wait for the brain to load.', 'Ask: “Why is the sky blue?” Then: “Tell me 3 facts about tigers.”', 'Ask a maths question: “What is 23 × 4?” Check the answer yourself. Was it right?', 'Ask a bad question: “sky?” Then a good one: “What colour is the sky at sunset, and why?” Which answer is better?', 'Read the safety rules with your teacher.'],
  tryThis: ['Change Buddy’s role to a pirate, a scientist or a cricket coach.', 'Ask it to write a 4-line poem about your school bag.'],
  extraSections: `<section><h2>My AI safety rules</h2><ol><li>I never type my full name, address, school, phone number or passwords.</li><li>I never send photos of myself or my friends.</li><li>I check important facts in a book or with a teacher.</li><li>If an answer feels wrong, scary or rude, I stop and tell a grown-up.</li><li>I use AI to learn, not to copy my homework.</li></ol></section>`,
  challenges: ['⭐ Make a quiz bot: ask it for 3 questions about the solar system.', '⭐⭐ Find one answer where the chatbot was wrong. How did you check?'],
  quiz: [['Which is safe to ask a chatbot?', ['“Why do cats purr?”', '“My address is…”', '“My password is…”', '“Here is my photo”']], ['Can a chatbot be wrong?', ['yes, so we check facts', 'never', 'only on Sundays', 'only in English']], ['A good question is…', ['clear and short', 'one word', 'very long and messy', 'secret']]],
});

// ---- When AI Gets It Wrong (unplugged) ----------------------------------------------------
card({
  slug: 'ai-makes-mistakes', objective: 'I can explain why AI makes mistakes and why we check it.',
  about: 'AI only knows the examples it learned from. If it never saw a black cat, it may not know one. If all its “doctor” pictures were men, it may think doctors are men: that is <b>unfair</b> (bias). Today we act out an AI with cards and find its mistakes.',
  learn: ['AI learns only from its examples', 'Missing or one-sided examples → mistakes (bias)', 'People must check AI', 'Fair examples: many kinds of people and things'],
  need: ['Picture cards (printed by your teacher): fruits, animals, people doing jobs', 'Paper and pencils'],
  steps: ['<b>The AI game.</b> One child is the “AI”. The teacher shows them only 5 red apple cards: “these are apples”.', 'Now show a green apple, a red ball and a tomato. The “AI” must answer: apple or not? What went wrong?', '<b>Fix it.</b> Show the “AI” more examples: green apples, cut apples, balls that are not apples. Test again. Better?', '<b>Is it fair?</b> Look at the job cards: are all the doctors men? All the cooks women? What would an AI learn from these cards?', 'Write one sentence: “AI makes mistakes when…”'],
  extraSections: `<section><h2>Talk about it</h2><ul><li>A face-unlock AI that was trained mostly on grown-ups: does it work well for children?</li><li>A voice assistant that learned mostly English: does it understand Hindi or Tamil well?</li><li>Who should check what an AI says? (You! And grown-ups.)</li></ul></section>`,
  challenges: ['⭐ Design 6 fair example cards for “people who play cricket”.', '⭐⭐ In Happy or Sad?, train with photos of only one friend, then test others. Write what happened.'],
  quiz: [['Why might an AI not know a green apple?', ['it only saw red apples', 'green is not a colour', 'it is tired', 'apples are not real']], ['Bias means…', ['unfair, one-sided learning', 'a fast computer', 'a sound', 'a game']], ['Who should check AI answers?', ['people', 'nobody', 'the AI itself only', 'the camera']]],
});

// ==== Unit 7: First Robots =====================================================================
const robot = (scripts, opts) => arduinoProject(BASE, scripts, opts);
const UNO_NEED = ['Arduino Uno and USB cable (or the virtual board)', 'Breadboard and jumper wires'];

// ---- What Is a Robot? (unplugged) ---------------------------------------------------------
card({
  slug: 'what-is-a-robot', objective: 'I can say what makes a robot: it senses, thinks and acts.',
  about: 'A robot <b>senses</b> the world (eyes, ears, touch → sensors), <b>thinks</b> (a computer runs its program) and <b>acts</b> (motors, lights, sounds). A fan is not a robot; a fan that switches on by itself when the room is hot is! Meet the Arduino Uno: the small computer that will be the brain of our robots.',
  learn: ['Sense → think → act', 'Sensors (inputs) and actuators (outputs)', 'The Arduino Uno: pins, USB, power', 'Robots around us'],
  need: ['An Arduino Uno to pass round', 'Picture cards: a washing machine, a lift, an automatic door, a toy car, a fan, a drone, a robot vacuum'],
  steps: ['<b>Robot or not?</b> For each picture card, ask: does it sense? Does it think? Does it act? Sort the cards into two piles.', '<b>Human robot.</b> One child is the robot: eyes closed, the class gives commands (“2 steps forward, turn left”). The robot has no sense of its own: what goes wrong?', '<b>Meet the Uno.</b> Pass the board round. Find the USB socket, the pins with numbers, GND, 5V and the little LED marked L.', 'Draw a robot you would like to build. Label one sensor, the brain, and one actuator.'],
  extraSections: `<section><h2>Sense · Think · Act</h2><table><tr><th>Robot</th><th>Senses with</th><th>Thinks</th><th>Acts with</th></tr><tr><td>Automatic door</td><td>motion sensor</td><td>“someone near?”</td><td>motor opens the door</td></tr><tr><td>Robot vacuum</td><td>bump and dirt sensors</td><td>“wall? turn”</td><td>wheels, brush</td></tr><tr><td>Night lamp</td><td>light sensor</td><td>“dark?”</td><td>LED</td></tr><tr><td>Your robot</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr></table></section>`,
  challenges: ['⭐ Find 3 robots at home or on the street.', '⭐⭐ Write the human-robot commands to walk from your desk to the door.'],
  quiz: [['A robot must…', ['sense, think and act', 'only move', 'only talk', 'be shaped like a person']], ['A light sensor is…', ['an input', 'an output', 'a motor', 'a battery']], ['The robot’s “brain” in our class is…', ['the Arduino Uno', 'the breadboard', 'the LED', 'the wire']]],
});

// ---- Blink and Chase: LED, wait, repeat ---------------------------------------------------
both('blink-and-chase', (buggy) => robot([
  [flag, ard.setup(8, 'red LED'), ard.setup(9, 'yellow LED'), ard.setup(10, 'green LED'),
    repeat(3, ard.write(8, 'HIGH'), wait(0.5), ard.write(8, 'LOW'), ...(buggy ? [] : [wait(0.5)])),
    forever(...[8, 9, 10].flatMap((pin) => [ard.write(pin, 'HIGH'), wait(0.2), ard.write(pin, 'LOW')]))],
]));
card({
  slug: 'blink-and-chase', objective: 'I can switch real lights on and off with code.',
  about: 'Pins are the Arduino’s fingers. <b>HIGH</b> sends power out of a pin and the LED lights; <b>LOW</b> switches it off. A <b>wait</b> lets our eyes see it. First pin 8 blinks 3 times, then three lights chase each other forever, like festival lights.',
  learn: ['<b>set pin as LED</b>', '<b>HIGH</b> = on, <b>LOW</b> = off', 'wait: so our eyes can see it', '<b>repeat</b> and <b>forever</b> on a real board'],
  need: [...UNO_NEED, 'Red, yellow and green LEDs, three 220 Ω resistors'],
  wiring: [['Red LED', 'long leg (+) → 220 Ω →', 'pin 8'], ['Yellow LED', 'long leg (+) → 220 Ω →', 'pin 9'], ['Green LED', 'long leg (+) → 220 Ω →', 'pin 10'], ['All LEDs', 'short leg (−)', 'GND']],
  steps: ['Open the project and press the green flag: watch the virtual board.', 'Build the circuit (unplug USB first). The long leg of the LED is +.', 'Plug in, press <b>Connect Arduino board</b>, and press the green flag.', 'Change wait 0.2 to 0.05. Then 1. Which looks best?'],
  tryThis: ['Make the chase go backwards.', 'Blink an SOS: 3 short, 3 long, 3 short.'],
  bug: { symptom: 'The red light should blink 3 times, but it just flickers and looks almost always on.', hints: ['After switching off, how long does it stay off?'], answer: 'There is no <b>wait 0.5</b> after <b>LOW</b>, so it is off for no time. Add it.' },
  challenges: ['⭐ All three blink together, then one by one.', '⭐⭐ A police light: red and blue flash in turn.'],
  quiz: [['HIGH on an LED pin means…', ['the LED is on', 'the LED is off', 'the board is hot', 'nothing']], ['Why do we need wait?', ['so our eyes can see the change', 'to save power', 'to stop the board', 'it is not needed']], ['Which leg of an LED is +?', ['the long leg', 'the short leg', 'both', 'neither']]],
});

// ---- Traffic Light: a sequence on real lights ------------------------------------------------
both('traffic-light', (buggy) => {
  const light = (pin, secs) => [ard.write(pin, 'HIGH'), wait(secs), ard.write(pin, 'LOW')];
  return robot([[flag, ard.setup(8, 'red LED'), ard.setup(9, 'yellow LED'), ard.setup(10, 'green LED'),
    forever(set('light', 'RED: stop'), ...light(8, 4), set('light', 'GREEN: go'), ...light(10, 4), ...(buggy ? [] : [set('light', 'YELLOW: get ready to stop'), ...light(9, 1.5)]))]], { variables: ['light'] });
});
card({
  slug: 'traffic-light', objective: 'I can make a real traffic light that changes in the right order.',
  about: 'A traffic light is a <b>sequence</b> that repeats forever: red (stop), green (go), yellow (get ready to stop), then red again. Each light is on for some seconds. The order matters: skipping yellow is dangerous!',
  learn: ['A sequence on real lights', 'Timing with wait', 'A variable shows the light’s meaning', 'Why the order matters for safety'],
  need: [...UNO_NEED, 'Red, yellow and green LEDs, three 220 Ω resistors'],
  wiring: [['Red LED', 'long leg (+) → 220 Ω →', 'pin 8'], ['Yellow LED', 'long leg (+) → 220 Ω →', 'pin 9'], ['Green LED', 'long leg (+) → 220 Ω →', 'pin 10'], ['All LEDs', 'short leg (−)', 'GND']],
  steps: ['Press the green flag on the virtual board. Say the meaning aloud as the lights change.', 'Use the same circuit as Blink and Chase. Connect and run it on the real board.', 'Make red last 6 seconds.', 'Put the LEDs in a cardboard tube to look like a real signal.'],
  tryThis: ['A pedestrian light: a white LED that is on only when red is on.', 'Flash yellow at night: press N to change mode.'],
  bug: { symptom: 'Green changes straight to red: cars have no warning.', hints: ['Count the lights in the loop. Which one is missing?'], answer: 'The yellow light is missing after green. Add <b>yellow on, wait 1.5, yellow off</b>.' },
  challenges: ['⭐ Add a buzzer that beeps while green is on for the blind.', '⭐⭐ A crossing with two traffic lights (6 LEDs) that are never green together.'],
  quiz: [['After green comes…', ['yellow', 'red', 'blue', 'green again']], ['Why does yellow matter?', ['it warns cars to stop safely', 'it looks nice', 'it saves power', 'it doesn’t']], ['Which block repeats the lights again and again?', ['forever', 'wait', 'set pin', 'LOW']]],
});

// ---- Doorbell: button input, buzzer output ----------------------------------------------
both('doorbell', (buggy) => robot([[flag, ard.setup(2, 'input pull-up'), ard.setup(8, 'buzzer'), ard.setup(9, 'LED'), set('visitors', 0),
  forever(ifThen(eq(ard.digitalRead(2), buggy ? 1 : 0), change('visitors', 1), ard.write(9, 'HIGH'),
    ard.tone(8, 660), wait(0.4), ard.tone(8, 520), wait(0.6), ard.noTone(8), ard.write(9, 'LOW'), wait(0.5)))]], { variables: ['visitors'] }));
card({
  slug: 'doorbell', objective: 'I can make a doorbell: press the button, hear ding-dong.',
  about: 'A button is an <b>input</b>: the Arduino reads it. A buzzer and an LED are <b>outputs</b>. With <b>input pull-up</b>, the pin reads <b>1</b> when the button is up and <b>0</b> when it is pressed. Then two notes play: ding (660 Hz), dong (520 Hz), and we count the visitors.',
  learn: ['Input (button) and output (buzzer, LED)', '<b>read digital pin</b>: 1 or 0', 'Pull-up: pressed = 0', 'Notes have a frequency (Hz)'],
  need: [...UNO_NEED, 'Push button, buzzer, LED, 220 Ω resistor'],
  wiring: [['Button', 'one leg', 'pin 2'], ['Button', 'the leg diagonally opposite', 'GND'], ['Buzzer', '+', 'pin 8'], ['Buzzer', '−', 'GND'], ['LED', 'long leg (+) → 220 Ω →', 'pin 9'], ['LED', 'short leg (−)', 'GND']],
  steps: ['Press the green flag on the virtual board and click the button.', 'Build it, connect, and press the real button.', 'Change the two notes. Make a three-note bell.', 'How many visitors came? Look at the variable.'],
  tryThis: ['A quiet mode: the LED flashes but no sound (press Q).', 'Say “Someone is at the door!” on the screen.'],
  bug: { symptom: 'The bell rings again and again by itself, and stops when you press the button.', hints: ['With pull-up, what does the pin read when the button is pressed?'], answer: 'It checks for <b>1</b> (not pressed). Pressed is <b>0</b>.' },
  challenges: ['⭐ Two buttons: front door and back door, different tunes.', '⭐⭐ Ring only once per press, however long you hold it (wait until released).'],
  quiz: [['A button is an…', ['input', 'output', 'LED', 'battery']], ['With pull-up, pressed reads…', ['0', '1', '5', '100']], ['Which is an output?', ['the buzzer', 'the button', 'the light sensor', 'the keyboard']]],
});

// ---- Night Lamp: light sensor, if dark ---------------------------------------------------
both('night-lamp', (buggy) => robot([[flag, ard.setup('A0', 'light sensor (LDR)'), ard.setup(9, 'white LED'),
  forever(set('light', ard.analogRead('A0')), ifElse(buggy ? gt(v('light'), 300) : lt(v('light'), 300), [ard.write(9, 'HIGH')], [ard.write(9, 'LOW')]), wait(0.2))]], { variables: ['light'] }));
card({
  slug: 'night-lamp', objective: 'I can make a lamp that switches itself on when it gets dark.',
  about: 'The <b>light sensor</b> (LDR) gives a number from 0 (dark) to 1023 (very bright). The Arduino reads it again and again. <b>If</b> it is less than 300, it is dark: switch the lamp on. Street lights work like this: sense, think, act, all by themselves.',
  learn: ['A sensor gives a <b>number</b>', '<b>read analog pin A0</b>', '<b>if less than</b> a number', 'Choosing the right number (the threshold)'],
  need: [...UNO_NEED, 'Light sensor (LDR), 10 kΩ resistor, white LED, 220 Ω resistor'],
  wiring: [['LDR', 'one leg', '5V'], ['LDR', 'other leg (also 10 kΩ to GND)', 'A0'], ['White LED', 'long leg (+) → 220 Ω →', 'pin 9'], ['White LED', 'short leg (−)', 'GND']],
  steps: ['On the virtual board, move the light slider down and up. When does the lamp switch on?', 'Build it, connect, and cover the sensor with your hand.', 'Watch the <b>light</b> number. What is it in the room? Under your hand?', 'Change 300 to the best number for your classroom.'],
  tryThis: ['Two LEDs: one at dusk, both when very dark.', 'A buzzer “good morning” beep when it gets bright.'],
  bug: { symptom: 'The lamp is on in the bright room and goes off when you cover the sensor.', hints: ['Dark means the number is…?'], answer: 'It checks <b>greater than 300</b>. Dark is <b>less than 300</b>.' },
  challenges: ['⭐ Brighter LED when darker (use the PWM block).', '⭐⭐ A plant helper: beep if the plant gets too little light.'],
  quiz: [['The light sensor gives…', ['a number', 'a sound', 'a picture', 'a colour']], ['Dark means the number is…', ['small', 'big', '1023', 'always 500']], ['The number 300 here is called the…', ['threshold', 'pin', 'LED', 'loop']]],
});

// ---- Robot Music: notes, a tune ------------------------------------------------------------
const TUNE = [[262, 1], [262, 1], [392, 1], [392, 1], [440, 1], [440, 1], [392, 2]];
both('robot-music', (buggy) => robot([
  [flag, ard.setup(8, 'buzzer'),
    ...TUNE.flatMap(([hz, beats]) => [ard.tone(8, hz), wait(beats * 0.35), ard.noTone(8), ...(buggy ? [] : [wait(0.05)])]), say('Press 1 to 7 for Sa Re Ga Ma Pa Dha Ni')],
  ...[['1', 'Sa', 262], ['2', 'Re', 294], ['3', 'Ga', 330], ['4', 'Ma', 349], ['5', 'Pa', 392], ['6', 'Dha', 440], ['7', 'Ni', 494]].map(([k, name, hz]) => [whenKey(k), say(name), ard.tone(8, hz), wait(0.3), ard.noTone(8)]),
]));
card({
  slug: 'robot-music', objective: 'I can play a tune and a keyboard of notes on a buzzer.',
  about: 'Every note is a <b>frequency</b>: how many times a second the buzzer shakes. Sa is 262 Hz, Pa is 392 Hz. A tune is a <b>sequence</b> of notes, each held for some beats, with a tiny gap so the notes don’t blur. Keys 1 to 7 play Sa Re Ga Ma Pa Dha Ni.',
  learn: ['Notes are frequencies (Hz)', 'A tune is a sequence', 'A gap between notes', 'Keys play notes: a keyboard'],
  need: [...UNO_NEED, 'Buzzer (passive buzzer is best)'],
  wiring: [['Buzzer', '+', 'pin 8'], ['Buzzer', '−', 'GND']],
  steps: ['Press the green flag: which nursery tune is it?', 'Build it (just the buzzer!), connect and play it on the board.', 'Play Sa Re Ga… with keys 1 to 7.', 'Write the next line of the tune with your notes.'],
  tryThis: ['Play “Happy Birthday” (ask your teacher for the notes).', 'A siren: go up from 400 to 800 Hz in steps.'],
  bug: { symptom: 'The two Sa notes at the start sound like one long note.', hints: ['What separates one note from the next?'], answer: 'The tiny <b>wait 0.05</b> after each note is missing. Add it so the notes are separate.' },
  challenges: ['⭐ A doorbell tune from Robot Music + the button.', '⭐⭐ A music box: the light sensor plays a tune when the lid opens.'],
  quiz: [['Pa is a higher note than Sa, so its frequency is…', ['higher', 'lower', 'the same', 'zero']], ['A tune is a…', ['sequence of notes', 'single note', 'light', 'sensor']], ['Why a tiny gap between notes?', ['so two same notes don’t blur into one', 'to save power', 'to make it louder', 'no reason']]],
});

// ---- Waving Robot: servo --------------------------------------------------------------------
both('waving-robot', (buggy) => robot([
  [flag, ard.servo(9, 90), say('Press space and I will wave!')],
  [whenKey('space'), say('Hello!'), repeat(3, ard.servo(9, 45), wait(0.4), ard.servo(9, buggy ? 45 : 135), wait(0.4)), ard.servo(9, 90), say('')],
  [whenKey('u'), ard.servo(9, 170), say('Hands up!')],
  [whenKey('d'), ard.servo(9, 10), say('Hands down.')],
]));
card({
  slug: 'waving-robot', objective: 'I can make a robot arm wave with a servo motor.',
  about: 'A <b>servo</b> is a motor that turns to an <b>angle</b> and stays there: 0° to 180°. Robots move their arms, heads and grippers with servos. Waving is going to 45°, then to 135°, three times, then back to the middle (90°).',
  learn: ['A servo turns to an angle', '0°, 90°, 180°', 'Waving = two angles in a repeat', 'Robot arms are made of servos'],
  need: [...UNO_NEED, 'Servo motor (SG90), a cardboard arm and tape'],
  wiring: [['Servo', 'brown / black', 'GND'], ['Servo', 'red', '5V'], ['Servo', 'orange / yellow', 'pin 9']],
  steps: ['Press the green flag, then space, on the virtual board.', 'Tape a cardboard arm on the servo horn. Connect and wave!', 'Press U and D. Change the angles.', 'Make the wave faster or slower.'],
  tryThis: ['A sleepy wave: slower and smaller.', 'Make it point to numbers on a cardboard dial (a mood meter).'],
  bug: { symptom: 'Press space: the arm goes to one side and just stays there, no wave.', hints: ['What are the two angles in the repeat?'], answer: 'Both angles are <b>45</b>. The second must be <b>135</b>.' },
  challenges: ['⭐ A robot that nods yes (up-down) and shakes no (left-right) with two servos.', '⭐⭐ Wave when someone presses a button in the robot’s hand.'],
  quiz: [['A servo turns to an…', ['angle', 'colour', 'sound', 'number of steps']], ['The middle of a servo is…', ['90°', '0°', '180°', '360°']], ['Waving needs…', ['two different angles', 'one angle', 'no angle', 'a light']]],
});

// ---- Face-Lock Light: AI + robot ----------------------------------------------------------------
both('face-lock-light', (buggy) => {
  const p = robot([[flag, faceAI.camera('on'), faceAI.transparency(50), ard.setup(8, 'red LED'), ard.setup(10, 'green LED'),
    forever(ifElse(faceAI.is('smiling'), [ard.write(buggy ? 8 : 10, 'HIGH'), ard.write(buggy ? 10 : 8, 'LOW'), set('lock', 'OPEN: smile seen')],
      [ard.write(buggy ? 10 : 8, 'HIGH'), ard.write(buggy ? 8 : 10, 'LOW'), set('lock', 'LOCKED: smile to open')]), wait(0.2))]], { variables: ['lock'] });
  p.useExtension('blockmlFace', BASE + 'face.js');
  return p;
});
card({
  slug: 'face-lock-light', ai: 'face AI on the laptop + lights on the Arduino',
  objective: 'I can join AI and a robot: smile to unlock, green light on.',
  about: 'AI and robots together! The laptop camera and the face AI decide: is someone <b>smiling</b>? The answer goes down the USB cable to the Arduino, which switches the <b>green</b> light (open) or the <b>red</b> light (locked). Real locks use face unlock the same way, with a much stricter check.',
  learn: ['AI decides on the laptop; the Arduino acts', 'if smiling → green, else → red', 'Two outputs: one on, one off', 'This project needs the USB cable (the Uno has no camera)'],
  need: [CAMERA_NEED, ...UNO_NEED, 'Red and green LEDs, two 220 Ω resistors'],
  wiring: [['Red LED', 'long leg (+) → 220 Ω →', 'pin 8'], ['Green LED', 'long leg (+) → 220 Ω →', 'pin 10'], ['Both LEDs', 'short leg (−)', 'GND']],
  steps: ['Press the green flag, allow the camera. Smile, then stop smiling. Watch the virtual board.', 'Build the circuit (the same pins as the traffic light), connect and try it.', 'Can a photo of a smiling face on a phone unlock it? Try it! What does that say about safety?', 'Change “smiling” to “mouth open”.'],
  tryThis: ['Add a servo that turns like a door handle when unlocked.', 'Beep once when it unlocks.'],
  bug: { symptom: 'The red light comes on when you smile.', hints: ['Which pin is switched on when smiling? Which pin has the green LED?'], answer: 'The pins are swapped: when smiling, pin <b>10</b> (green) must be HIGH and pin <b>8</b> (red) LOW.' },
  challenges: ['⭐ Stay unlocked for 5 seconds after a smile.', '⭐⭐ A secret code: smile, then close your eyes, to unlock.'],
  quiz: [['Who decides “smiling or not”?', ['the face AI on the laptop', 'the Arduino', 'the LED', 'the resistor']], ['Why does this need the USB cable?', ['the Arduino has no camera', 'for more light', 'to charge the LED', 'it doesn’t']], ['Could a photo trick this lock?', ['yes, so real locks check more', 'never', 'only at night', 'only with glasses']]],
});

// ---- My Robot (project) ----------------------------------------------------------------------
card({
  slug: 'my-robot', objective: 'I can build and show a small robot of my own.',
  about: 'Put it together: one sensor or button (sense), your program (think), and lights, a buzzer or a servo (act). Build it in a cardboard body. Two classes: plan and build, then test and show.',
  learn: ['Plan sense → think → act', 'Reuse what you learned: copy blocks from earlier projects', 'Wire carefully, test each part', 'Explain your robot to others'],
  need: [...UNO_NEED, 'Parts from the kit (LEDs, buzzer, button, light sensor, servo)', 'Cardboard, tape, colours'],
  steps: ['Choose an idea (below) or your own. Fill in the plan: what does it sense, think and do?', 'Build one part at a time and test it on the virtual board, then on the real board.', 'Make the body from cardboard. Hide the wires, keep the sensor uncovered.', 'Show day: tell the class what it senses, thinks and does. Show one bug you fixed.'],
  tryThis: ['Ideas: a Diwali light show with music, a “too dark to read” alarm, a quiz buzzer for two teams, a waving welcome robot at the door, a smile-to-open treasure box.'],
  extraSections: `<section><h2>My robot plan</h2><table><tr><th>&nbsp;</th><th>My robot</th></tr><tr><td>Name</td><td>&nbsp;</td></tr><tr><td>Senses (sensor or button)</td><td>&nbsp;</td></tr><tr><td>Thinks (if … then …)</td><td>&nbsp;</td></tr><tr><td>Acts (LED, buzzer, servo)</td><td>&nbsp;</td></tr><tr><td>Pins</td><td>&nbsp;</td></tr></table></section>`,
  challenges: ['⭐ Add AI from the laptop (face, hand or voice).', '⭐⭐ Two inputs and two outputs.'],
  quiz: [['What three things does every robot do?', ['sense, think, act', 'eat, sleep, play', 'run, jump, stop', 'nothing']], ['Why test one part at a time?', ['bugs are easier to find', 'it is faster to break', 'it looks nice', 'no reason']], ['Before changing wires you should…', ['unplug the USB', 'shake the board', 'press the flag', 'add water']]],
});

// ==== Unit 8: Computer Skills ================================================================
const LAPTOP = ['A laptop or desktop computer'];
card({
  slug: 'know-your-computer', objective: 'I can name the parts of a computer and say which are input, output and storage.',
  about: 'A computer takes <b>input</b> (keyboard, mouse, camera, microphone), <b>processes</b> it (the CPU, its brain, with RAM as its short-term memory), gives <b>output</b> (screen, speakers, printer) and keeps things in <b>storage</b> (the hard disk or SSD, a pen drive). The <b>operating system</b> (Windows, macOS, Android, Linux) runs everything else.',
  learn: ['Input, process, output, storage', 'CPU, RAM, storage: what each does', 'Hardware and software', 'The operating system'],
  need: LAPTOP,
  steps: ['Look at your laptop. Point to and name: screen, keyboard, touchpad, camera, microphone, speakers, USB ports, power button.', 'Sort them: input or output? (Is a touchscreen both?)', 'Find out your operating system: Start → Settings → System → About (on Windows). How much RAM does it have?', 'Fill in the table below. Compare with a friend.'],
  extraSections: `<section><h2>Sort the parts</h2><table><tr><th>Input</th><th>Output</th><th>Storage</th><th>Process</th></tr><tr><td>keyboard, mouse, camera, microphone, scanner</td><td>screen, speakers, printer, headphones</td><td>SSD / hard disk, pen drive, memory card</td><td>CPU (the brain), RAM (short-term memory)</td></tr></table><h3>BlockML link</h3><p class="small">In our games: the keyboard and camera were <b>inputs</b>, the stage and sounds were <b>outputs</b>, and saving your project used <b>storage</b>.</p></section>`,
  challenges: ['⭐ List 5 devices at home that are small computers (a phone, a smart TV…).', '⭐⭐ Find out what the “GB” in RAM and storage means.'],
  quiz: [['A microphone is an…', ['input', 'output', 'storage', 'CPU']], ['The computer’s brain is the…', ['CPU', 'mouse', 'screen', 'speaker']], ['Windows and Android are…', ['operating systems', 'games', 'printers', 'websites']]],
});
card({
  slug: 'files-and-screenshots', objective: 'I can save files in folders, find them again and take a screenshot.',
  about: 'A <b>file</b> is one piece of work: a game, a picture, a document. <b>Folders</b> keep files tidy, like a school bag with sections. A good <b>name</b> helps you find it later. A <b>screenshot</b> is a picture of your screen: handy to show your work.',
  learn: ['Files and folders', 'Good file names (my-maze-game, not untitled123)', 'Save, Save As, open, rename, copy', 'Screenshots: Windows + Shift + S'],
  need: LAPTOP,
  steps: ['Open File Explorer (Windows + E). Find Documents.', 'Make a folder: <b>Class 5 Coding</b>. Inside it, make folders <b>Games</b>, <b>Apps</b>, <b>Robots</b>.', 'In BlockML Studio, open your Maze Runner. File → Save to your computer → save it in Games as <b>maze-runner-yourname</b>.', 'Take a screenshot of your game (Windows + Shift + S, then paste it into Paint and save it in the same folder).', 'Close everything, then find your file again using the search box.'],
  extraSections: `<section><h2>Good names, bad names</h2><table><tr><th>Bad</th><th>Good</th></tr><tr><td>Untitled(3).sb3</td><td>balloon-pop-riya.sb3</td></tr><tr><td>new new final.docx</td><td>my-robot-plan.docx</td></tr><tr><td>IMG_2026.png</td><td>maze-screenshot.png</td></tr></table></section>`,
  challenges: ['⭐ Copy your Games folder to a pen drive (a backup).', '⭐⭐ Find the file type of each file (.sb3, .png, .docx). What opens each one?'],
  quiz: [['Folders help us…', ['keep files tidy and easy to find', 'make the computer faster', 'draw pictures', 'play music']], ['Which is the best file name?', ['maze-game-aman.sb3', 'untitled.sb3', 'aaa.sb3', 'new.sb3']], ['A screenshot is…', ['a picture of the screen', 'a game', 'a folder', 'a virus']]],
});
card({
  slug: 'draw-and-write', objective: 'I can draw a poster and write a short document with a picture in it.',
  about: 'A <b>drawing app</b> (Paint) makes pictures with shapes, colours and text. A <b>word processor</b> (Word, Google Docs or LibreOffice Writer) writes documents: you can change the font, size and colour, make a heading, and add a picture. Today: a poster for your best game, then a one-page “How to play”.',
  learn: ['Paint: shapes, fill, text, save as PNG', 'A document: heading, bold, size, colour', 'Insert a picture', 'Save and print preview'],
  need: [...LAPTOP, 'Your screenshot from the last class'],
  steps: ['Open Paint. Draw a poster for your game: a big title, a drawing of the player, a star. Save it in your Games folder.', 'Open the word processor. Type a heading: “How to play Maze Runner”.', 'Write 3 rules as a numbered list. Make the heading bigger and coloured.', 'Insert your screenshot (Insert → Picture). Make it smaller with the corners.', 'Save as <b>how-to-play</b> in your folder. Look at the print preview.'],
  challenges: ['⭐ A birthday invitation with a picture and a border.', '⭐⭐ A two-page comic of your game with pictures and speech bubbles.'],
  quiz: [['Which makes words bold?', ['the B button (Ctrl + B)', 'the delete key', 'the camera', 'the mouse wheel']], ['To add a photo to a document we use…', ['Insert → Picture', 'File → Close', 'the space key', 'Paint only']], ['Paint is a…', ['drawing app', 'spreadsheet', 'browser', 'game']]],
});
card({
  slug: 'first-spreadsheet', objective: 'I can make a table in a spreadsheet, add numbers and draw a chart.',
  about: 'A <b>spreadsheet</b> (Excel, Google Sheets or LibreOffice Calc) is a big grid. <b>Rows</b> go across (1, 2, 3), <b>columns</b> go down (A, B, C), and each box is a <b>cell</b> like B3. It can add up numbers for you with <b>=SUM</b>, and turn a table into a chart.',
  learn: ['Rows, columns, cells', 'Typing data: names and numbers', '<b>=SUM(B2:B6)</b> and <b>=MAX</b>', 'A bar chart from a table'],
  need: LAPTOP,
  steps: ['Open the spreadsheet. In A1 type <b>Game</b>, in B1 <b>My best score</b>.', 'Fill rows 2 to 6 with 5 of your Class 5 games and your best score in each.', 'In A7 type Total; in B7 type <b>=SUM(B2:B6)</b> and press Enter.', 'In A8 type Best; in B8 type <b>=MAX(B2:B6)</b>.', 'Select A1:B6 and Insert → Chart → bar chart. Give it a title. Save it as <b>my-scores</b>.'],
  extraSections: `<section><h2>BlockML link</h2><p class="small">Remember the <b>Class Vote</b> app? Put its results in a spreadsheet (Mango, Apple, Banana and the votes) and make a pie chart for the class notice board.</p></section>`,
  challenges: ['⭐ A class birthday list with the month in column B. Which month has the most?', '⭐⭐ Your pocket money for a month: =SUM of what you spent.'],
  quiz: [['A cell is named by…', ['its column and row, like B3', 'its colour', 'its size', 'the date']], ['=SUM(B2:B6) …', ['adds the numbers in B2 to B6', 'deletes them', 'draws a chart', 'saves the file']], ['Columns are labelled with…', ['letters', 'numbers', 'colours', 'pictures']]],
});
card({
  slug: 'internet-and-email', objective: 'I can search the internet safely and write a polite email.',
  about: 'The <b>internet</b> joins computers all over the world. A <b>browser</b> (Chrome, Edge) opens websites; a <b>search engine</b> finds them. <b>Email</b> sends messages with a subject and attachments. Online, we stay safe: private things stay private, we check if a website is trustworthy, and we tell a grown-up if something feels wrong.',
  learn: ['Browser, website, link, search engine', 'Good search words', 'Parts of an email: to, subject, message, attachment', 'Safety: passwords, strangers, fake messages, kindness'],
  need: [...LAPTOP, 'Internet, and a class email account set up by the teacher (or the teacher’s screen)'],
  steps: ['Open the browser. Search: <b>Saturn rings made of</b>. Open two results. Do they agree?', 'Compare searches: “saturn” vs “how many moons does saturn have”. Which finds the answer faster?', 'With your teacher: write an email to the teacher. Subject: My best Class 5 game. Message: 3 polite lines. Attach your poster.', 'Read the safety rules together and sign your name under them.'],
  extraSections: `<section><h2>My online safety promise</h2><ol><li>My password is secret (only my parents know it).</li><li>I don’t talk to or share photos with strangers online.</li><li>I don’t click on prizes, pop-ups or links from people I don’t know.</li><li>I am kind online, the same as in class.</li><li>If something makes me uncomfortable, I tell a grown-up.</li></ol><p class="small">Signed: ____________________</p></section>`,
  challenges: ['⭐ Find 3 facts for your Earth to Saturn project and write the website names.', '⭐⭐ Spot the fake: your teacher shows 3 messages; which one is a trick?'],
  quiz: [['A browser is used to…', ['open websites', 'print paper', 'charge the laptop', 'draw']], ['A good email always has…', ['a clear subject', 'no message', 'your password', 'your address']], ['A pop-up says “You won a phone! Click here”. You should…', ['not click and tell a grown-up', 'click quickly', 'type your address', 'share it']]],
});

// ==== Unit 9: My Big Project =================================================================
card({
  slug: 'capstone', objective: 'I can plan, build and test my own game, app or robot with AI in it.',
  about: 'Your big project brings the year together. Choose a game, an app or a robot, with at least one <b>AI</b> part (face, hand, voice, image or QR) and things you learned: costumes, loops, if, variables, broadcasts, clones. Plan it, build it in steps, test it with friends, and get it ready for Show Day.',
  learn: ['Plan: idea, sprites, rules, AI part', 'Build in small steps and test each', 'Ask friends to test; fix what they find', 'Get ready to explain it'],
  need: ['A laptop with BlockML Studio (an Arduino kit if it is a robot)', 'The plan sheet'],
  steps: ['Choose your idea and fill in the plan sheet. Your teacher signs it.', 'Build the main part first (the player, or the main screen). Test.', 'Add the AI part. Test with different people and light.', 'Add the score, the end and the sounds. Test.', 'Friend test: two friends try it. Write one thing they liked and fix one thing.', 'Save the final version with a good name, and take a screenshot for your poster.'],
  tryThis: ['Ideas: a smile-powered fruit catcher with levels, a talking quiz bot for your school, a hand-controlled space game, a QR treasure hunt for your family, a face-lock box with a servo, an AI pet that obeys your voice.'],
  extraSections: `<section><h2>Big project plan</h2><table><tr><th>Question</th><th>My answer</th></tr><tr><td>Name</td><td>&nbsp;</td></tr><tr><td>Game, app or robot?</td><td>&nbsp;</td></tr><tr><td>What does it do? (2 lines)</td><td>&nbsp;</td></tr><tr><td>The AI part</td><td>&nbsp;</td></tr><tr><td>Sprites / parts and their jobs</td><td>&nbsp;</td></tr><tr><td>Variables</td><td>&nbsp;</td></tr><tr><td>How I will test it</td><td>&nbsp;</td></tr></table></section>`,
  challenges: ['⭐ Make it into an app for the phone (your teacher can export it).', '⭐⭐ Add a help screen that explains how to play.'],
  quiz: [['What must the big project include?', ['an AI part', 'ten backdrops', 'no sounds', 'only one block']], ['After friends test it, you…', ['fix one thing they found', 'ignore them', 'delete it', 'start again']], ['Why build in small steps?', ['so each part works before the next', 'to finish slower', 'it looks nice', 'no reason']]],
});
card({
  slug: 'show-day', objective: 'I can show my project, explain how it works and celebrate what I learned.',
  about: 'Show Day is your exhibition. Families and friends visit your table. You show your project, explain how it works in simple words, and tell one bug you fixed. Then we celebrate: every student who finishes gets the <b>Class 5 Coder</b> certificate.',
  learn: ['Explain: what it does, how to use it, how it works', 'Tell the story of a bug you fixed', 'Listen to questions and answer them', 'Celebrate everyone’s work'],
  need: ['Your project on a laptop', 'A small poster (Paint or paper): the name, a screenshot, “How to play”'],
  steps: ['Practise your 1-minute talk with a partner (use the talk card below).', 'Set up your table: laptop, poster, the robot if you made one.', 'Show at least 3 visitors. Let them try it!', 'Visit 3 other tables. Write one kind comment for each.', 'Certificates and a class photo.'],
  extraSections: `<section><h2>My 1-minute talk</h2><ol><li>Hello, my project is called ________.</li><li>It is a game / app / robot that ________.</li><li>You control it with ________ (keys, my hand, my face, my voice…).</li><li>The AI part is ________. It can make mistakes when ________.</li><li>A bug I fixed was ________.</li><li>Next, I would like to add ________.</li></ol></section><section><h2>Badges this year</h2><p>🏅 Animator · 🏅 Game Controller · 🏅 App Maker · 🏅 Game Maker · 🏅 AI Explorer · 🏅 Robot Builder · 🏅 Computer Smart · 🏆 Class 5 Coder</p></section>`,
  challenges: ['⭐ Make a short video of your project (with your teacher’s help).', '⭐⭐ Teach a younger child to play your game.'],
  quiz: [['At Show Day you explain…', ['what it does and how it works', 'nothing', 'only the colours', 'your password']], ['When a visitor asks a question, you…', ['listen and answer simply', 'ignore it', 'switch off the laptop', 'laugh']], ['Telling a bug you fixed shows…', ['how you solved a problem', 'that it was bad', 'nothing', 'that bugs are good']]],
});

// ==== index and teacher answers ============================================================
for (const c of cards) write(c.slug, 'index.html', class5Page(c));
fs.writeFileSync(path.join(OUT, 'index.html'), class5IndexPage(CLASS5_UNITS, cards));
console.log('class-5: index.html');
// The teacher page lists, in class order, each fix-the-bug answer and the quiz answers (letters as
// shown on the lesson page, which shuffles the options by the same rule as class5Page).
const quizKey = (quiz) => quiz.map(([q, opts], i) => `${i + 1} ${'abcd'[(i * 7 + q.length) % opts.length]}`).join(' · ');
const order = (c) => CLASS5_LESSONS.findIndex((l) => l.slug === c.slug);
const teacher = [...cards].sort((a, b) => order(a) - order(b)).map((c) => ({ ...c,
  bug: { symptom: c.bug ? c.bug.symptom : '', answer: [c.bug ? c.bug.answer : '', c.quiz ? `<b>Quiz:</b> ${quizKey(c.quiz)}` : ''].filter(Boolean).join('<br>') } }));
saveAnswers({ id: 'class-5', name: 'Class 5', order: 0.5 }, teacher, (c) => `/lessons/class-5/${c.slug}/`);
