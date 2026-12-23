// Builds CODE AI Level 2, Stage 2B (Class 8 by default) into ../gui/static/lessons/stage-2b/
// (published at /lessons/stage-2b/): a session plan over the rest of Intermediate Robotics
// (Weeks 18-36), AI 6, 19 and 20, plus three new lessons where AI controls a robot, each also
// teaching one Stage 2B coding idea:
//   Hand-Follow Camera   hand AI → two servos; map + proportional smoothing (gain)
//   Voice-Driven Rover   voice AI → the car; a state machine with millis safety timers
//   Card-Coded Rover     AprilTag cards → a list the rover records, then runs
// All three need the laptop (the AI is in Studio). Level 2 is blocks only: the weeks link to the
// blocks-only copies that build-advanced.mjs writes next to this page (stage-2b/<week>/).
// The car uses the Stage 1B / Intermediate Week 16-17 wiring.
//
// Extension URLs point at the production site by default; set STARTER_BASE to test locally.
import fs from 'node:fs';
import path from 'node:path';
import { v, op, bool } from './sb3.mjs';
import { roboticsPage, roboticsIndexPage } from './lesson-pages.mjs';
import { saveAnswers } from './teacher-answers.mjs';
import { flag, forever, ifThen, ifElse, set, change, say, wait, waitUntil, eq, lt, gt, and, or, not, join2, sub, add, mul, round, addTo } from './blocks.mjs';
import { ard, repeat, define, call, arg, arduinoProject } from './arduino-blocks.mjs';

const BASE = process.env.STARTER_BASE || 'https://studio.blockml.codeai.ltd/extensions/';
const OUT = path.join('..', 'gui', 'static', 'lessons', 'stage-2b');

const project = (scripts, opts) => arduinoProject(BASE, scripts, opts);
const withExt = (p, id, file) => { p.useExtension(id, BASE + file); return p; };
function write(slug, file, content) {
  const dir = path.join(OUT, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, file), typeof content === 'string' ? content : content.toSb3('BlockML Studio Stage 2B builder'));
  console.log('stage-2b:', `${slug}/${file}`);
}
const joinAll = (...parts) => parts.reduceRight((acc, part) => (acc === null ? part : join2(part, acc)), null);
const item = (list, index) => op('data_itemoflist', { INDEX: index }, { LIST: list });
const lengthOf = (list) => op('data_lengthoflist', {}, { LIST: list });
const clearList = (list) => ({ op: 'data_deletealloflist', fields: { LIST: list } });

const FOOTER = 'Part of CODE AI Level 2, Stage 2B, built with BlockML Studio. <a href="../">Stage 2B</a> · <a href="../../">All lessons</a>';
const LAPTOP_NOTE = (what) => `<section><h2>Why this one stays on the laptop</h2><p>The ${what} runs in BlockML Studio on the laptop; only the motors, servos and lights are on the Arduino. So this project needs the USB cable: <b>Save to board</b> can't take it. For the car, use a long USB cable, drive slowly, and test first with the wheels lifted off the table.</p></section>`;
const connect = 'Plug in the Arduino Uno and press <b>Connect Arduino board</b>. The first time on a board, press <b>Prepare board</b> when Studio asks.';
const cards = [];

// The car (Stage 1B / Intermediate Week 16-17): motor A left (EN 11, IN 6/7), motor B right (EN 3, IN 5/4), HC-SR04 Trig 9 Echo 10.
const carSetup = [ard.setupMotor('A', 11, 6, 7), ard.setupMotor('B', 3, 5, 4)];
const drive = (left, right) => {
  const side = (m, s) => (s === 0 ? ard.motor(m, 'stop', 0) : ard.motor(m, s > 0 ? 'forward' : 'backward', Math.abs(s)));
  return [side('A', left), side('B', right)];
};
const carWiring = [['L298N', 'ENA / IN1 / IN2 (left motor)', 'pin 11 / 6 / 7'], ['L298N', 'ENB / IN3 / IN4 (right motor)', 'pin 3 / 5 / 4'], ['L298N', '12V / GND', 'battery + / battery − and Arduino GND']];
const carKit = ['Your robot car from Stage 1B or Week 17 (2 motors, L298N, battery pack)', 'Arduino Uno + a long USB cable', 'Laptop'];

// ---- Hand-Follow Camera ------------------------------------------------------------------
{
  const hands = {
    camera: [{ op: 'blockmlHands_setCamera', fields: { STATE: 'on' } }, { op: 'blockmlHands_setTransparency', inputs: { VALUE: 60 } }, { op: 'blockmlHands_setOverlay', fields: { MODE: 'points' } }],
    seen: () => gt(op('blockmlHands_numberOfHands'), 0),
    wrist: (axis) => op('blockmlHands_handPoint', { INDEX: 1 }, { AXIS: axis, POINT: 'wrist' }),
  };
  const follow = (gain) => [flag, ard.servo(9, 90), ard.servo(10, 90), ard.setup(7, 'red LED'), ...hands.camera,
    set('pan', 90), set('tilt', 90), set('gain', gain),
    forever(
      ifElse(hands.seen(),
        [set('target pan', ard.map(hands.wrist('x'), -240, 240, 180, 0)), set('target tilt', ard.map(hands.wrist('y'), -180, 180, 30, 150)), ard.write(7, 'HIGH')],
        [set('target pan', 90), set('target tilt', 90), ard.write(7, 'LOW')]),
      // Move part of the way to the target each time: gain 0.3 = 30% of the gap.
      change('pan', mul(v('gain'), sub(v('target pan'), v('pan')))),
      change('tilt', mul(v('gain'), sub(v('target tilt'), v('tilt')))),
      ard.servo(9, round(v('pan'))), ard.servo(10, round(v('tilt'))),
      wait(0.05))];
  const make = (gain) => withExt(project([follow(gain)], { variables: ['pan', 'tilt', 'gain'], hidden: ['target pan', 'target tilt'] }), 'blockmlHands', 'hands.js');
  write('hand-follow-camera', 'project.sb3', make(0.3));
  write('hand-follow-camera', 'fix-the-bug.sb3', make(2.2));
  cards.push({
    number: 1, slug: 'hand-follow-camera', kicker: 'Stage 2B · AI controls a robot', title: 'Hand-Follow Camera', session: 'One session',
    objective: 'I can make a pan-tilt head follow my hand smoothly, using the hand AI, map, and a gain that decides how fast it catches up.',
    about: 'Two servos make a <b>pan-tilt head</b> (left-right and up-down), like a security camera or a robot\'s neck. The hand AI tells us where your wrist is on the stage; <b>map</b> turns that position into servo angles. If the head jumped straight there it would jerk, so each step it moves only part of the way: <b>30% of the gap</b> (the <b>gain</b>). Too small and it is lazy; too big and it overshoots and shakes. This is <b>proportional control</b>, the same idea the Mars Rover uses to follow a line.',
    learn: ['<b>map</b>: stage x −240…240 → servo 180…0°, stage y → 30…150°', 'Proportional control: move = gain × (target − now)', 'Tuning a gain: too low is slow, too high overshoots and oscillates', 'A safe default: no hand → back to the middle, light off', 'Two outputs from one AI: x and y'],
    applied: 'Security cameras that follow movement, camera gimbals that keep a phone steady, robot heads that look at the person speaking.',
    realLife: 'Video-call cameras that turn to keep the speaker in the picture, and phone gimbals for smooth videos.',
    funFact: 'A camera gimbal corrects hundreds of times a second, with three motors, so the picture stays still while your hand shakes.',
    kit: ['Arduino Uno + USB cable, laptop with a webcam', 'Two SG90 servos and a pan-tilt bracket (or two servos taped together: one flat, one on its side)', 'A red LED + 220 Ω (the “eye”)', 'A card “face” or a small torch on the top servo'],
    wiring: [['Pan servo (left-right)', 'signal (orange)', 'pin 9'], ['Tilt servo (up-down)', 'signal (orange)', 'pin 10'], ['Both servos', 'red / brown', '5V / GND'], ['Red LED (eye)', '+ → 220 Ω →', 'pin 7']],
    say: 'Hook: follow your partner\'s finger with your eyes only, then with your whole head. Do you jump, or glide?',
    steps: [
      'Open the project and allow the camera. Move your hand: watch the two servo cards and the <b>pan</b> and <b>tilt</b> numbers.',
      'Read the loop: where is the target made (map)? Where does the head move only part of the way?',
      'Experiment with <b>gain</b>: set it to 0.05, 0.3, 0.8 and 1. Move your hand quickly from one side to the other. Which is lazy? Which is smooth? Which jumps?',
      'Hide your hand: the head goes back to the middle and the eye goes out.',
      connect + ' Build the head: pan servo flat on the table, tilt servo on its horn, a face or torch on top. If it turns the wrong way, swap 180 and 0 in the map.',
      'Challenge your partner: can the head follow you around the room?',
    ],
    cpp: null,
    extraSections: LAPTOP_NOTE('hand AI (on the camera)'),
    bug: {
      symptom: 'The head shakes wildly from side to side and never settles, even when your hand is still.',
      hints: ['Hold your hand still and watch <b>pan</b>: is it getting closer to the target each time, or jumping past it?', 'What is the gain? What happens if you move 220% of the gap?'],
      answer: 'The gain is <b>2.2</b>: each step jumps more than twice the gap, past the target and back, further each time. A gain below 1 (like 0.3) moves part of the way and settles.',
    },
    challenges: ['Add a “lock on” light: green when the head is within 5° of the target.', 'Follow your nose instead of your hand (Face AI): a robot that looks at you.', 'Find the biggest gain that still does not shake. Why is it near 1?'],
    troubleshoot: ['Servos buzz and jitter: power them from a separate 5 V supply (share GND).', 'Goes the wrong way: swap 180 and 0 (pan) or 30 and 150 (tilt) in the map.', 'Loses the hand: good light, hand open, facing the camera.'],
    footer: FOOTER,
  });
}

// ---- Voice-Driven Rover ------------------------------------------------------------------
{
  const voice = {
    listenFor: (w) => ({ op: 'blockmlVoice_listenFor', inputs: { WORDS: w } }),
    heard: (w) => bool('blockmlVoice_heardWord', { WORD: w }),
    what: () => op('blockmlVoice_whatIHeard'),
    clear: { op: 'blockmlVoice_clearHeard' },
  };
  const start = (state, resetTimer = true) => [set('state', state), ...(resetTimer ? [set('since', ard.millis())] : [])];
  const rover = (forgetTimer) => [flag, ...carSetup, voice.listenFor('forward back left right stop'), ...start('stopped'),
    say('Say: forward, back, left, right or stop'),
    forever(
      // 1. Listen: a word changes the state and restarts its timer.
      ifThen(not(eq(voice.what(), '')),
        ard.print(joinAll('heard: ', voice.what())),
        ifThen(voice.heard('forward'), ...start('forward', !forgetTimer)),
        ifThen(voice.heard('back'), ...start('back')),
        ifThen(voice.heard('left'), ...start('left')),
        ifThen(voice.heard('right'), ...start('right')),
        ifThen(voice.heard('stop'), ...start('stopped')),
        voice.clear),
      set('time', sub(ard.millis(), v('since'))),
      // 2. Safety: the ultrasonic sensor brakes, whatever was said.
      set('distance', ard.distance(9, 10)),
      ifThen(and(eq(v('state'), 'forward'), and(gt(v('distance'), 0), lt(v('distance'), 15))), ...start('stopped'), say('Something in front: stopped')),
      // 3. Act, each state with its own time limit.
      ifElse(eq(v('state'), 'forward'), [...drive(150, 150), ifThen(gt(v('time'), 3000), ...start('stopped'), say('3 seconds without a new word: stopped for safety'))],
        [ifElse(eq(v('state'), 'back'), [...drive(-130, -130), ifThen(gt(v('time'), 1000), ...start('stopped'))],
          [ifElse(eq(v('state'), 'left'), [...drive(-110, 110), ifThen(gt(v('time'), 350), ...start('stopped'))],
            [ifElse(eq(v('state'), 'right'), [...drive(110, -110), ifThen(gt(v('time'), 350), ...start('stopped'))],
              drive(0, 0))])])]),
      wait(0.05))];
  const make = (bug) => withExt(project([rover(bug)], { variables: ['state', 'time', 'distance'], hidden: ['since'], car: true }), 'blockmlVoice', 'voice.js');
  write('voice-rover', 'project.sb3', make(false));
  write('voice-rover', 'fix-the-bug.sb3', make(true));
  cards.push({
    number: 2, slug: 'voice-rover', kicker: 'Stage 2B · AI controls a robot', title: 'Voice-Driven Rover', session: 'Two sessions',
    objective: 'I can drive my robot car by voice, safely: a state machine with timers stops it if the AI mishears or nobody speaks.',
    about: 'Say <b>forward</b>, <b>back</b>, <b>left</b>, <b>right</b> or <b>stop</b> and the car obeys. But a voice AI can mishear “stop” in a noisy classroom, so the car must be safe on its own. The program is a <b>state machine</b>: the car is always in one state (stopped, forward, back, left, right). A word changes the state and starts a timer with the <b>millis</b> block. Every state has a time limit: a turn lasts 0.35 s, going back 1 s, and forward stops by itself after 3 s without a new word. The distance sensor brakes in front of anything, whatever was said.',
    learn: ['A <b>state machine</b>: one state at a time, words are the events that change it (Sentinel, Week 19, did the same with a keypad)', '<b>millis</b> timers: time = millis − since; no wait blocks, so the car keeps listening', 'Layers of safety: a timeout, an obstacle brake, and stop as the default', 'Speech recognition with a short word list is more reliable than any words', 'Testing safety: what if the AI hears nothing? the wrong word?'],
    applied: 'Voice control in cars and wheelchairs; any machine people control must be safe when the command is lost.',
    realLife: 'Trains have a “dead man\'s switch”: if the driver stops pressing it, the train brakes by itself. Our 3-second timeout is the same idea.',
    funFact: 'The voice AI here runs on the laptop with no internet: it knows only the five words you give it, which makes it far more accurate.',
    kit: [...carKit, 'HC-SR04 on the front of the car', 'A quiet corner and a clear floor'],
    wiring: [...carWiring, ['HC-SR04', 'Trig / Echo', 'pin 9 / pin 10']],
    say: 'Hook: one child is the car, eyes closed, walking slowly. The “driver” gives voice commands. What should the car do if it stops hearing the driver?',
    steps: [
      'Open the project. The virtual car is on the stage. Allow the microphone, say “forward”, and watch the <b>state</b> and <b>time</b> on the stage.',
      'Say nothing for 3 seconds: the car stops by itself. Say “left”: it turns a little and stops. Find the time limit of each state in the code.',
      'Draw the state machine on paper: five circles (states), arrows labelled with words or “time is up”.',
      'Drive the virtual car towards the wall: the distance sensor stops it, even if you keep saying “forward”.',
      '<b>Session 2:</b> ' + connect + ' Lift the car first (wheels in the air) and test every word. Then drive on the floor with a long USB cable.',
      'Safety test, like an engineer: say a word that is not on the list; clap; talk to a friend. Does the car do anything unsafe? Write down what happened.',
    ],
    cpp: null,
    extraSections: LAPTOP_NOTE('voice AI (on the microphone)'),
    bug: {
      symptom: '“Left”, “right” and “back” work, but “forward” only makes the car twitch and stop at once.',
      hints: ['Say “forward” and watch <b>time</b> on the stage. Does it start from 0?', 'Compare what happens when the car hears “forward” and when it hears “left”.'],
      answer: 'For “forward” the program changes the state but does not reset <b>since</b> to millis, so <b>time</b> is already more than 3000 and the safety timer stops the car at once. Every state change must restart its timer.',
    },
    challenges: ['Add “faster” and “slower” words that change a speed variable.', 'Turn by degrees: “left” turns 90° (tune the time on your car).', 'Add a horn: “beep” flashes an LED (no buzzer tone on the car: tone() and the motor speed share a timer).'],
    troubleshoot: ['It hears nothing: check the microphone permission and speak clearly; a quiet room helps.', 'It hears the wrong word: words that sound alike confuse it; you can change the list (for example “go” instead of “forward”).', 'The car stops after 3 s: that is the safety timer working. Say “forward” again to keep going.'],
    footer: FOOTER,
  });
}

// ---- Card-Coded Rover --------------------------------------------------------------------
{
  const tags = {
    camera: [{ op: 'blockmlScan_setCamera', fields: { STATE: 'on' } }, { op: 'blockmlScan_setTransparency', inputs: { VALUE: 50 } }, { op: 'blockmlScan_setOverlay', fields: { MODE: 'boxes' } }],
    count: () => op('blockmlScan_numberOfTags'),
    first: () => op('blockmlScan_tagValue', { INDEX: 1 }, { PROPERTY: 'number' }),
  };
  const STEP = 'do step %s';
  const doStep = define(STEP, ['card'],
    ifElse(eq(arg('card'), 1), [...drive(140, 140), wait(0.8)],
      [ifElse(eq(arg('card'), 2), [...drive(-100, 100), wait(0.3)],
        [ifElse(eq(arg('card'), 3), [...drive(100, -100), wait(0.3)],
          [...drive(-130, -130), wait(0.8)])])]),
    ...drive(0, 0), wait(0.3));
  const blink = [ard.write(12, 'HIGH'), wait(0.15), ard.write(12, 'LOW')];
  const recorder = (waitsForCardGone) => [flag, ...carSetup, ard.setup(12, 'LED'), ...tags.camera, clearList('program'),
    say('Show me cards: 1 forward, 2 left, 3 right, 4 back. Card 5 runs, card 6 clears.'),
    forever(
      ifThen(gt(tags.count(), 0),
        set('card', tags.first()),
        ifElse(eq(v('card'), 5),
          [say(joinAll('Running ', lengthOf('program'), ' steps')), set('step', 1),
            repeat(lengthOf('program'), ard.print(joinAll('step ', v('step'), ': card ', item('program', v('step')))), call(STEP, { card: item('program', v('step')) }), change('step', 1)),
            say('Done! Card 6 clears the program.')],
          [ifElse(eq(v('card'), 6), [clearList('program'), say('Program cleared')],
            [ifThen(and(gt(v('card'), 0), lt(v('card'), 5)), addTo('program', v('card')), ...blink, say(joinAll('Steps: ', lengthOf('program'))))])]),
        ...(waitsForCardGone ? [waitUntil(eq(tags.count(), 0))] : [])),
      wait(0.1))];
  const make = (ok) => {
    const p = withExt(project([recorder(ok), doStep], { variables: ['card', 'step'], car: true }), 'blockmlScan', 'scan.js');
    p.list('program');
    p.showList('program', { x: 5, y: 70, width: 110, height: 200 });
    return p;
  };
  write('card-coded-rover', 'project.sb3', make(true));
  write('card-coded-rover', 'fix-the-bug.sb3', make(false));
  const cardStyle = 'display:inline-flex;flex-direction:column;align-items:center;justify-content:center;box-sizing:border-box;width:140px;height:86px;margin:4px;border:2px dashed #0b3d91;border-radius:10px;font-weight:800';
  const tagCards = [['1', '⬆️ forward'], ['2', '↪️ left'], ['3', '↩️ right'], ['4', '⬇️ back'], ['5', '▶️ RUN'], ['6', '🗑️ CLEAR']]
    .map(([n, t]) => `<span style="${cardStyle}"><span style="font-size:13px;color:#64748b">AprilTag ${n}</span><span style="font-size:18px">${t}</span></span>`).join('');
  cards.push({
    number: 3, slug: 'card-coded-rover', kicker: 'Stage 2B · AI controls a robot', title: 'Card-Coded Rover', session: 'Two sessions',
    objective: 'I can program a rover by showing it cards: the camera reads each AprilTag, the steps go into a list, and the rover runs the list.',
    about: 'In Stage 1A you were the robot and followed command cards. Now the robot reads the cards itself. Hold an AprilTag card up to the camera: tag 1 means forward, 2 left, 3 right, 4 back. Each card is added to a <b>list</b> called <b>program</b>. Card 5 runs the program step by step; card 6 clears it. The rover waits until each card is taken away before it reads the next one, so one card is one step.',
    learn: ['A <b>list</b>: add items, count them (length), read item number i', 'Loop over a list: repeat length times, step = 1, 2, 3…', 'A My Block with an input: <b>do step (card)</b>', 'Fiducial markers: AprilTags are built to be read quickly and reliably by cameras', 'Waiting for an event to end (card gone) so it counts once'],
    applied: 'Warehouse robots read markers on the floor; drones land on marker pads; museum guides react to marker cards.',
    realLife: 'Some warehouse robots drive over a grid of floor stickers, reading each one to know exactly where they are.',
    funFact: 'AprilTags were invented at the University of Michigan for robots; they still read correctly when the card is tilted or far away.',
    kit: [...carKit, 'Webcam, pointing at the place where you hold the cards', 'Printed AprilTag cards 1–6 (from AI 6, the AprilTag tracker, or your teacher)'],
    wiring: [...carWiring, ['LED (step beep)', '+ → 220 Ω →', 'pin 12']],
    say: 'Hook: remember the human robot game in Stage 1A? Today the robot reads the command cards itself.',
    steps: [
      'Open the project and allow the camera. Show card 1, take it away, card 1 again, card 2. Watch the <b>program</b> list on the stage fill up.',
      'Show card 5: the virtual car runs your steps. The Serial Monitor says which step it is doing.',
      'Read the code: where is the card added to the list? Where does the rover read item number <b>step</b>?',
      'Plan a route on paper (a square? to the treasure and back?), then program it with cards.',
      '<b>Session 2:</b> ' + connect + ' Tune <b>do step</b> on your car so that left and right are 90° and forward is one floor tile.',
      'Race: teams get a route; who programs it with the fewest cards? (Hint: what would a REPEAT card need?)',
    ],
    cpp: null,
    extraSections: LAPTOP_NOTE('tag reader (on the camera)') + `<section><h2>The cards</h2><p>Print AprilTags 1–6 (family 36h11, as in AI 6) and write the meaning under each.</p><div>${tagCards}</div></section>`,
    bug: {
      symptom: 'Holding up card 1 for a couple of seconds adds “1” to the program again and again: five, six, seven times.',
      hints: ['How many times does the forever loop run while you hold up one card?', 'What should the rover wait for before it reads the next card?'],
      answer: 'The <b>wait until number of tags seen = 0</b> is missing, so the loop adds the same card every 0.1 s while it is in view. Wait until the card is gone before reading another.',
    },
    challenges: ['Add card 7: REPEAT the whole program twice.', 'Show the program as arrows on the stage (a sprite that stamps one arrow per step).', 'Undo: card 8 deletes the last step (delete item length of program).'],
    troubleshoot: ['A card is not read: hold it flat, well lit, fully in view; print it bigger.', 'Turns are too big or small: change the wait in <b>do step</b> for your car.', 'Two cards in view: only the first (leftmost) is read; show one at a time.'],
    footer: FOOTER,
  });
}

// ---- Dry/Wet Waste Sorter (2026-12-24): replaces the touchless lid of Weeks 21 and 23 ------
// (Level 1 already built a smart dustbin lid.) Week 22's gas sensor stays: it tells the sorter
// when the wet bin needs emptying.
{
  const tip = define('tip flap to %s', ['angle'], ard.servo(11, arg('angle')), wait(0.8), ard.servo(11, 90), wait(0.5));
  const sorter = (wetIsHigh) => [flag, ard.setup('A1', 'soil moisture sensor'), ard.setup('A0', 'gas sensor (MQ)'),
    ard.setup(5, 'green LED'), ard.setup(6, 'blue LED'), ard.setup(8, 'red LED'), ard.setup(7, 'buzzer'),
    ard.servo(11, 90), set('wet', 0), set('dry', 0),
    forever(
      set('distance', ard.distance(9, 10)),
      ifThen(and(gt(v('distance'), 0), lt(v('distance'), 8)),
        wait(1), set('moisture', ard.analogRead('A1')),
        ifElse(wetIsHigh ? gt(v('moisture'), 400) : lt(v('moisture'), 400),
          [ard.write(5, 'HIGH'), call('tip flap to %s', { angle: 20 }), change('wet', 1), ard.write(5, 'LOW'), ard.print(join2('WET waste. Wet total: ', v('wet')))],
          [ard.write(6, 'HIGH'), call('tip flap to %s', { angle: 160 }), change('dry', 1), ard.write(6, 'LOW'), ard.print(join2('DRY waste. Dry total: ', v('dry')))])),
      set('gas', ard.analogRead('A0')),
      ifElse(gt(v('gas'), 400), [ard.write(8, 'HIGH'), ard.write(7, 'HIGH')], [ard.write(8, 'LOW'), ard.write(7, 'LOW')]),
      wait(0.2))];
  write('waste-sorter', 'project.sb3', project([sorter(true), tip], { variables: ['wet', 'dry', 'moisture', 'distance', 'gas'] }));
  write('waste-sorter', 'fix-the-bug.sb3', project([sorter(false), tip], { variables: ['wet', 'dry', 'moisture', 'distance', 'gas'] }));
  cards.push({
    number: 4, slug: 'waste-sorter', kicker: 'Stage 2B · Project 7: Clean City', title: 'Dry/Wet Waste Sorter', session: 'Two sessions: build, then test and improve',
    objective: 'I can build a machine that senses whether a piece of waste is wet or dry and tips it into the right bin, counts each kind, and warns when the wet bin smells.',
    about: 'Cities ask us to put wet waste (food, peels) and dry waste (paper, plastic) in different bins, because wet waste becomes compost and dry waste can be recycled. People forget. Your sorter does not: drop the waste on the flap, the distance sensor sees it, two moisture probes under the flap feel whether it is wet, and a servo tips the flap left (wet bin) or right (dry bin). It counts both, and the gas sensor from Week 22 sounds the alarm when the wet bin starts to smell.',
    learn: ['A sorting machine is sense → decide → act, again and again', 'The moisture probes: wet waste lets electricity through, so the number goes up', 'Choosing a threshold (400) by testing real waste, not guessing', 'A My Block <b>tip flap to (angle)</b>: one job, used for both bins', 'Two counters and a report on the Serial Monitor'],
    applied: 'Municipal waste sorting, recycling plants, smart bins in housing societies and schools.',
    realLife: 'Big recycling plants sort waste with air jets, magnets and cameras; Indian cities like Indore became famous for strict wet/dry separation at home.',
    funFact: 'More than half of the waste from Indian homes is wet waste. Composted, it becomes food for plants instead of a smelly landfill.',
    kit: ['Arduino Uno + USB cable', 'Breadboard', 'HC-SR04 distance sensor', 'Soil moisture sensor (its two probes go under the flap)', 'MQ gas sensor (from Week 22)', 'SG90 servo (the flap)', 'Green, blue and red LEDs + 3 × 220 Ω', 'Buzzer', 'Jumper wires', 'Two small boxes (bins), a cardboard flap, test waste: a wet peel, a damp tissue, paper, a plastic wrapper'],
    wiring: [['Distance sensor', 'Trig / Echo', 'pins 9 / 10'], ['Moisture sensor', 'signal', 'A1'], ['Gas sensor', 'signal', 'A0'], ['Flap servo', 'signal (orange)', 'pin 11'], ['Green (wet) / blue (dry) LED', '+ → 220 Ω →', 'pins 5 / 6'], ['Red LED / buzzer (smell alarm)', '+', 'pins 8 / 7']],
    say: 'Hook: tip a mixed bag of clean pretend waste on the table. Sort it into wet and dry with your eyes shut, by touch only. That is what the machine does.',
    steps: ['Test first: open the project, put the moisture probes on a dry paper, then a wet peel. Write the numbers on the Serial Monitor (or the variable). Choose a threshold between them.', 'On the virtual board: move the distance slider under 8 cm and the A1 slider above or below 400; watch the flap servo tip and the counters.', 'Build: a flap on the servo horn over two bins, the probes taped under the flap, the distance sensor looking down at the flap.', 'Unplug USB and wire it (the table above).', connect + ' Then <b>Save to board</b>: the sorter works without the laptop.', 'Sort 10 pieces of test waste. How many went in the right bin? Change the threshold or the probes until it is 10 out of 10.'],
    bug: {
      symptom: 'The wet peel goes in the dry bin, and the dry paper goes in the wet bin.',
      hints: ['Is the moisture number big or small for wet waste?', 'Read the question in the <b>if</b>.'],
      answer: 'The question is <b>moisture &lt; 400</b>, but wet waste gives a <b>big</b> number. It should be <b>moisture &gt; 400</b>.',
    },
    challenges: ['A third bin for metal: add a reed switch or a magnet sensor and tip the flap straight down.', 'Report: every 10 pieces, print the percentage that was wet.', 'Bin full: a second distance sensor in each bin; when it is full, flash the bin\'s LED and stop sorting into it.'],
    troubleshoot: ['Everything is “dry”: the probes must touch the waste; put them on top of the flap, close together.', 'Everything is “wet”: the probes are still wet from the last piece; wipe them, or wait a little longer before reading.', 'The flap tips too far and the board resets: power the servo from a separate 5 V supply with a shared GND.'],
  });
}

for (const c of cards) write(c.slug, 'index.html', roboticsPage(c));

// ---- The Stage 2B plan -------------------------------------------------------------------
const adv = (w, title, sessions = 1) => ({ href: `${w}/`, title, sessions });
const ai = (d, title) => ({ href: `../ai/${d}/`, title });
const own = (slug, sessions = 1) => ({ href: `${slug}/`, title: cards.find((c) => c.slug === slug).title, sessions });
const MODULES = [
  ['Project 6: Sentinel', 'Motion sensing and your first state machine: armed or disarmed.', [adv('week-18', 'Week 18: Detecting Motion: the PIR Sensor'), adv('week-19', 'Week 19: Armed or Disarmed: Your First State Machine'), adv('week-20', 'Week 20: PROJECT 6 BUILD: Sentinel')]],
  ['AI controls a robot (1)', 'The camera AI moves real parts: a head that follows your hand, and tags the camera can read.', [own('hand-follow-camera'), ai('ai06-apriltag-tracker', 'AI 6: AprilTag Tracker')]],
  ['Project 7: Clean City', 'An air-quality sensor, then a machine that sorts wet and dry waste into the right bins.', [adv('week-22', 'Week 22: Sensing the Air'), { ...own('waste-sorter'), sessions: 2 }]],
  ['Project 8: Guide Bot', 'An assistive cane: distance turned into vibration with map.', [adv('week-24', 'Week 24: Haptic Feedback'), adv('week-25', 'Week 25: Distance-to-Vibration Mapping'), adv('week-26', 'Week 26: PROJECT 8 BUILD: Guide Bot')]],
  ['Project 9: Rescue Alert', 'A flood early-warning device with alerts that escalate.', [adv('week-27', 'Week 27: Sensing Rising Water'), adv('week-28', 'Week 28: Escalating Alerts'), adv('week-29', 'Week 29: PROJECT 9 BUILD: Rescue Alert')]],
  ['AI words and responsibility', 'The AI vocabulary check, then a deeper look at fairness, privacy and safety, now with robots.', [ai('ai19-vocabulary-checkpoint', 'AI 19: Vocabulary Checkpoint'), ai('ai20-responsible-ai', 'AI 20: Responsible AI Reflection')]],
  ['Project 10: Mars Rover Challenge', 'Line sensors in an array, obstacle avoiding, proportional steering, and mission day.', [adv('week-30', 'Week 30: Following the Path: Line-Sensing Array'), adv('week-31', 'Week 31: Avoiding Craters'), adv('week-32', 'Week 32: Smoother Driving: Proportional Path Correction'), adv('week-33', 'Week 33: PROJECT 10 BUILD & MISSION DAY', 2)]],
  ['AI controls a robot (2)', 'The car obeys your voice and reads a program from cards.', [own('voice-rover', 2), own('card-coded-rover', 2)]],
  ['Capstone: your own invention', 'Pick a real problem, plan, build and show your own invention. Using AI is welcome.', [adv('week-34', 'Week 34: Pick Your Problem'), adv('week-35', 'Week 35: Build Your Invention', 3), adv('week-36', 'Week 36: FINAL SHOWCASE')]],
];
let n = 0;
const entries = [];
for (const [i, [name, about, lessons]] of MODULES.entries()) {
  for (const l of lessons) {
    const k = l.sessions || 1;
    const s = k > 1 ? `Sessions ${n + 1}–${n + k}` : `Session ${n + 1}`;
    n += k;
    entries.push({ href: l.href, kicker: `Stage 2B · ${s} · Module ${i + 1}: ${name}`, title: l.title, objective: about });
  }
}
if (n !== 30) throw new Error(`Stage 2B plan has ${n} sessions, expected 30 (+2 for catch-up and the Level 2 check)`);
const intro = `<section><h2>Stage 2B: 32 sessions, one school year</h2>
<p>The second half of Level 2: state machines, timers with the millis block, map and lists, in projects for safety, cities, health and rescue, the Mars Rover mission, and new lessons where <b>AI controls a robot</b>. It ends with your own invention and the Level 2 certificate.</p>
<ul><li><b>Sessions 1–30:</b> the lessons below, in order.</li><li><b>Plus one catch-up session</b> after the Mars Rover (portfolio, unfinished builds).</li><li><b>Plus the Level 2 check</b> (practical: build and explain a small project) before the final showcase.</li></ul>
<p class="small">The car lessons use the robot car from Stage 1B or Week 17. Lessons keep their Intermediate Robotics week numbers. No board? Every project runs on the virtual board and the virtual car. Unplug USB before changing wires; lift the car for the first test of every program.</p></section>`;
fs.writeFileSync(path.join(OUT, 'index.html'), roboticsIndexPage(entries, intro, {
  title: 'Stage 2B', kicker: 'BlockML Studio · CODE AI Level 2 (Creator) · Stage 2B (Class 8)', h1: 'Stage 2B: robots that decide',
  objective: '“My robot is safe, smart and mine.” State machines and timers, the Mars Rover mission, AI that controls robots, and your own invention.',
}));
console.log('stage-2b: index.html');

saveAnswers({ id: 'stage-2b', name: 'Stage 2B AI controls a robot (Level 2)', order: 2.9 }, cards, (c) => `/lessons/stage-2b/${c.slug}/`);
