// Builds CODE AI Level 2, Stage 2A (Class 7 by default) into ../gui/static/lessons/stage-2a/
// (published at /lessons/stage-2a/): a 32-session plan that puts the existing Intermediate
// Robotics weeks (Weeks 3-17) and AI 12-18 in teaching order, plus four new lessons:
//   Simon Says, Buzz Wire  the first projects (new to Level 2: no traffic light again)
// and two where the AI the children train drives real parts:
//   Mood Lamp            the Mood Reader's label → an RGB light and a servo mouth
//   Talk to Your Smart Home   (end-of-stage project) everyday sentences → the Smart Home Hub
// Those two run on the laptop (the text AI is in Studio). Level 2 is blocks only: the weeks link to the
// blocks-only copies that build-advanced.mjs writes next to this page (stage-2a/<week>/).
// The projects ship with starter example sentences, so they work at once; children add their own.
//
// Extension URLs point at the production site by default; set STARTER_BASE to test locally.
import fs from 'node:fs';
import path from 'node:path';
import { v, op, bool } from './sb3.mjs';
import { roboticsPage, roboticsIndexPage } from './lesson-pages.mjs';
import { saveAnswers } from './teacher-answers.mjs';
import { flag, forever, ifThen, ifElse, set, change, say, wait, waitUntil, repeatUntil, eq, lt, gt, and, or, not, join2, whenKey, random, addTo, sub, div, round } from './blocks.mjs';
import { ard, repeat, define, call, arg, arduinoProject } from './arduino-blocks.mjs';

const BASE = process.env.STARTER_BASE || 'https://studio.blockml.codeai.ltd/extensions/';
const OUT = path.join('..', 'gui', 'static', 'lessons', 'stage-2a');

const project = (scripts, opts) => arduinoProject(BASE, scripts, opts);
function write(slug, file, content) {
  const dir = path.join(OUT, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, file), typeof content === 'string' ? content : content.toSb3('BlockML Studio Stage 2A builder'));
  console.log('stage-2a:', `${slug}/${file}`);
}

const ask = (q) => ({ op: 'sensing_askandwait', inputs: { QUESTION: q } });
const answer = () => op('sensing_answer');
const joinAll = (...parts) => parts.reduceRight((acc, part) => (acc === null ? part : join2(part, acc)), null);
const textAI = {
  openTrainer: { op: 'blockmlText_openTrainer' },
  train: { op: 'blockmlText_train' },
  trained: () => bool('blockmlText_isTrained'),
  label: (t) => op('blockmlText_labelOf', { TEXT: t }),
  confidence: (t, cls) => op('blockmlText_confidenceOf', { TEXT: t, CLASS: { reporter: cls, shadow: { menu: 'blockmlText_menu_classes', field: 'classes', value: 'Happy' } } }),
};
/** A project with the Text AI and starter examples: { class: [sentences] }. */
function withText(p, examples) {
  p.useExtension('blockmlText', BASE + 'text.js');
  p.extensionStorage.blockmlText = { version: 1, features: '', classes: Object.entries(examples).map(([name, list]) => ({ name, examples: list })) };
  return p;
}
// Train on the starter examples (or the children's own); T opens the trainer to add more.
const trainFirst = [say('Learning from the example sentences…'), textAI.train, waitUntil(textAI.trained()), say('')];
const trainerKey = [whenKey('t'), textAI.openTrainer];

const FOOTER = 'Part of CODE AI Level 2, Stage 2A, built with BlockML Studio. <a href="../">Stage 2A</a> · <a href="../../">All lessons</a>';
const LAPTOP_NOTE = `<section><h2>Why this one stays on the laptop</h2><p>The text AI runs in BlockML Studio on the laptop, and only the lights, servo and fan are on the Arduino. So this project needs the USB cable: <b>Save to board</b> can't take it. Big products work the same way: a smart speaker sends what you said to a computer, and only a small signal comes back to switch the light.</p></section>`;
const connect = 'Plug in the Arduino Uno and press <b>Connect Arduino board</b>. The first time on a board, press <b>Prepare board</b> when Studio asks.';
const cards = [];

// ---- Mood Lamp ---------------------------------------------------------------------------
const MOODS = {
  Happy: ['I am so happy today', 'This is the best day ever', 'I love my new bicycle', 'We won the match!', 'My friends came to my party', 'I got full marks in maths', 'What a beautiful morning', 'I feel great', 'Yay, holidays are here', 'That joke was so funny'],
  Sad: ['I feel very sad', 'My best friend moved away', 'I lost my favourite pen', 'Nobody played with me today', 'I miss my grandmother', 'My kite got torn', 'I failed the test', 'I feel lonely', 'It is raining and I cannot go out', 'My puppy is sick'],
  Angry: ['I am so angry', 'Stop taking my things!', 'That is not fair at all', 'He broke my toy on purpose', 'I hate waiting in this long line', 'Why does nobody listen to me', 'Leave me alone!', 'They cheated in the game', 'I am furious with my brother', 'This is so annoying'],
};
{
  const rgb = (r, g, b) => [ard.pwm(3, r), ard.pwm(5, g), ard.pwm(6, b)];
  const lamp = (bugSure) => [flag, ard.setup(3, 'red LED'), ard.setup(5, 'green LED'), ard.setup(6, 'blue LED'), ard.servo(9, 90), ...rgb(0, 0, 0),
    ...trainFirst,
    forever(
      ask('How are you feeling? Type a sentence:'),
      set('mood', textAI.label(answer())),
      set('sure', textAI.confidence(answer(), v('mood'))),
      ard.print(joinAll(v('mood'), ' (', v('sure'), '% sure): ', answer())),
      ifElse(bugSure ? gt(v('sure'), 60) : lt(v('sure'), 60),
        [...rgb(120, 120, 120), ard.servo(9, 90), say('I am not sure how you feel. Tell me more?')],
        [ifElse(eq(v('mood'), 'Happy'), [...rgb(255, 160, 0), ard.servo(9, 150), say('Happy! Sunshine yellow.')],
          [ifElse(eq(v('mood'), 'Sad'), [...rgb(0, 0, 255), ard.servo(9, 30), say('Sad. A calm blue light. Want to talk?')],
            [...rgb(255, 0, 0), ard.servo(9, 90), say('Angry. Red light: take three deep breaths.')])])]),
      wait(1))];
  const make = (bug) => withText(project([lamp(bug), trainerKey], { variables: ['mood', 'sure'] }), MOODS);
  write('mood-lamp', 'project.sb3', make(false));
  write('mood-lamp', 'fix-the-bug.sb3', make(true));
  cards.push({
    number: 1, slug: 'mood-lamp', kicker: 'Stage 2A · AI + robot', title: 'Mood Lamp', session: 'One session',
    objective: 'I can connect a text AI I trained to real parts: my sentence picks the colour of a lamp and the shape of a mouth.',
    about: 'In AI 12 the Mood Reader showed a face on the screen. Now the same kind of AI controls hardware. You type how you feel; the AI guesses <b>Happy</b>, <b>Sad</b> or <b>Angry</b> and how sure it is. Happy: a yellow light and a smile (servo up). Sad: a calm blue light and a frown. Angry: red, and a reminder to breathe. If the AI is less than 60% sure, the lamp goes white and asks for more: <b>a careful machine says when it does not know</b>.',
    learn: ['From label to action: the AI only gives a word and a number; your <b>if / else</b> decides what the lamp does', 'Confidence as a safety check: act only when the AI is sure', 'PWM colour mixing with an RGB LED (Stage 1A, now with three pins of your choice)', 'Training data: the project starts with 10 examples per mood. Add your own and train again (press T)', 'Why the servo and the RGB pins are chosen carefully (see the wiring)'],
    applied: 'Mood lighting, smart toys for young children, apps that notice when someone is upset.',
    realLife: 'Customer-service tools colour each message by mood, so an angry customer gets help first.',
    funFact: 'Words are only part of how people show feelings: much of it is in the voice and the face, which this AI cannot see.',
    kit: ['Arduino Uno + USB cable, laptop', 'Breadboard', 'RGB LED (common cathode) + 3 × 220 Ω', 'SG90 servo with a card mouth', 'Jumper wires', 'A paper cup or tracing paper as a lampshade'],
    wiring: [['RGB LED', 'red leg → 220 Ω →', 'pin 3'], ['RGB LED', 'green leg → 220 Ω →', 'pin 5'], ['RGB LED', 'blue leg → 220 Ω →', 'pin 6'], ['RGB LED', 'long leg (common)', 'GND'], ['Servo (mouth)', 'signal (orange)', 'pin 9'], ['Servo', 'red / brown', '5V / GND']],
    say: 'Hook: show three faces without words: happy, sad, angry. Which colour would you give each one? Why?',
    steps: [
      'Open the project and press the green flag. The AI learns from the starter sentences (a few seconds), then asks how you feel.',
      'Type sentences and watch the virtual board: three PWM pins and the servo. Read the Serial Monitor: the mood and how sure the AI is.',
      'Make it fail: “I am not happy”, “great, more homework”, “my dog died but I got a new one”. When does the lamp go white?',
      'Press <b>T</b>: the trainer opens. Add 5 sentences of your own to each mood (in your own words, even in Hindi or Assamese), train, and test again. Did it get better?',
      'Wiring rule: the Servo library uses the timer behind pins 9 and 10, so <b>analog write</b> does not work on them while a servo runs. That is why the light is on pins 3, 5 and 6.',
      connect + ' Build the lamp: the RGB LED under a paper cup, the servo mouth on the front.',
    ],
    cpp: null,
    extraSections: LAPTOP_NOTE,
    bug: {
      symptom: 'The lamp says “I am not sure” even when the AI is 95% sure, and it only shows colours when the AI is guessing.',
      hints: ['Watch <b>sure</b> on the stage. When is it high?', 'Read the first <b>if</b>: which way round is the comparison?'],
      answer: 'The check is <b>sure &gt; 60</b>, so a sure AI gives the white “not sure” light. It should be <b>sure &lt; 60</b>: white only when the AI is unsure.',
    },
    challenges: ['Add a fourth mood, <b>Calm</b>, with a soft green light.', 'Fade between colours instead of jumping: change each colour 10 steps at a time.', 'Count the moods of the class in variables and print a mood report.'],
    troubleshoot: ['The colour is wrong: check which leg is red, green and blue; the long leg goes to GND (common cathode).', 'Servo jitters: use the 5V pin and a short ground wire; do not use pins 9 or 10 for the LED.', 'The AI is always unsure: give it more and more different examples, then train again.'],
    footer: FOOTER,
  });
}

// ---- Talk to Your Smart Home (end-of-stage project) --------------------------------------
const COMMANDS = {
  'Light on': ['switch on the light', 'it is too dark in here', 'I cannot see anything', 'lights please', 'turn the lamp on', 'make the room bright', 'I need light to read', 'it is dark'],
  'Light off': ['switch off the light', 'turn the lamp off', 'it is too bright', 'I am going to sleep', 'lights off please', 'no more light', 'the light hurts my eyes', 'make it dark', 'turn off the lights please', 'please switch the lamp off', 'switch the light off', 'lights off'],
  'Fan on': ['turn on the fan', 'it is so hot in here', 'I am sweating', 'I need some air', 'fan please', 'it is very warm today', 'cool the room down', 'start the fan'],
  'Fan off': ['turn off the fan', 'I am feeling cold', 'stop the fan', 'it is too windy', 'fan off please', 'it is freezing', 'switch the fan off', 'too much air'],
  Auto: ['you decide', 'automatic mode', 'do it yourself', 'use the sensors', 'go back to auto', 'smart mode please', 'you choose', 'back to normal'],
};
{
  // Script 1: the hub. Each device is "auto" (the sensors decide, as in Week 13) or set by voice to "on" / "off".
  const device = (mode, pin, autoRule) => ifElse(eq(v(mode), 'auto'), autoRule, [ifElse(eq(v(mode), 'on'), [ard.write(pin, 'HIGH')], [ard.write(pin, 'LOW')])]);
  const hub = [flag, ard.setup(8, 'LED'), ard.setup(9, 'LED'), ard.setup('A0', 'light sensor (LDR)'),
    set('light mode', 'auto'), set('fan mode', 'auto'), set('fan on', 0),
    forever(
      set('light', ard.analogRead('A0')), set('temp', ard.dht(4)),
      device('light mode', 8, [ifElse(lt(v('light'), 400), [ard.write(8, 'HIGH')], [ard.write(8, 'LOW')])]),
      ifThen(and(eq(v('fan on'), 0), gt(v('temp'), 30)), set('fan on', 1)),
      ifThen(and(eq(v('fan on'), 1), lt(v('temp'), 28)), set('fan on', 0)),
      device('fan mode', 9, [ifElse(eq(v('fan on'), 1), [ard.write(9, 'HIGH')], [ard.write(9, 'LOW')])]),
      wait(0.3))];
  // Script 2: listen. The AI's label changes a mode; when it is unsure, nothing changes.
  const talk = (typo) => [flag, ...trainFirst,
    forever(
      ask('Talk to your home (light, fan, or "you decide"):'),
      set('command', textAI.label(answer())),
      set('sure', textAI.confidence(answer(), v('command'))),
      ard.print(joinAll('"', answer(), '" → ', v('command'), ' (', v('sure'), '%)')),
      ifElse(lt(v('sure'), 70), [say('Sorry, I did not understand. Say it another way?')],
        [ifThen(eq(v('command'), 'Light on'), set('light mode', 'on')),
          ifThen(eq(v('command'), typo ? 'Lights off' : 'Light off'), set('light mode', 'off')),
          ifThen(eq(v('command'), 'Fan on'), set('fan mode', 'on')),
          ifThen(eq(v('command'), 'Fan off'), set('fan mode', 'off')),
          ifThen(eq(v('command'), 'Auto'), set('light mode', 'auto'), set('fan mode', 'auto')),
          say(joinAll('OK: ', v('command'), '. Light: ', v('light mode'), ', fan: ', v('fan mode')))]))];
  const make = (typo) => withText(project([hub, talk(typo), trainerKey], { variables: ['command', 'sure', 'light mode', 'fan mode'], hidden: ['light', 'temp', 'fan on'] }), COMMANDS);
  write('talk-to-smart-home', 'project.sb3', make(false));
  write('talk-to-smart-home', 'fix-the-bug.sb3', make(true));
  cards.push({
    number: 2, slug: 'talk-to-smart-home', kicker: 'Stage 2A · End-of-stage project', title: 'Talk to Your Smart Home', session: 'Three sessions: plan, build, test and show',
    objective: 'I can upgrade my Smart Home Hub so that people control it with everyday sentences, using a small AI I trained, and test it like an engineer.',
    about: 'Your Smart Home Hub (Week 13) switches the light and the fan by itself, from a light sensor and a temperature sensor. Now people can talk to it in their own words: “it is so hot in here” turns the fan on, “I am going to sleep” switches the light off, “you decide” gives control back to the sensors. A small text AI that you train on your own sentences (a <b>little brain</b>, like AI 18) turns each sentence into one of five commands. If it is less than 70% sure, the home does nothing and asks again.',
    learn: ['Two scripts at once: one runs the hub (sense → decide → act), one listens and changes the <b>mode</b>', '<b>Modes</b> (auto / on / off): a simple state machine, ready for Stage 2B', 'Designing training data: many different ways to say the same thing', 'Testing like an engineer: a test table of sentences, expected command, what happened', 'Little brain (fast, private, offline, small) vs big brain (chat AI: flexible, needs more power)'],
    applied: 'Smart speakers, voice control in cars, homes for older people or people who cannot reach a switch.',
    realLife: 'Smart speakers turn a sentence into an “intent” (like Light on) and a device, exactly like the five commands here.',
    funFact: 'People say the same thing in many ways: one study of smart-speaker commands found dozens of ways to ask for the same song.',
    kit: ['Your Smart Home Hub from Week 13 (LDR on A0, DHT11 on pin 4, light LED on pin 8, fan LED or fan on pin 9)', 'Laptop with the project', 'A test table on paper: sentence / expected / what happened'],
    wiring: [['LDR (light sensor)', 'divider with 10 kΩ', 'A0'], ['DHT11 (temperature + humidity)', 'out (data); + to 5V, − to GND', 'pin 4'], ['Light LED', '+ → 220 Ω →', 'pin 8'], ['Fan (LED, or a motor through the driver)', 'signal', 'pin 9']],
    say: 'Hook: say “I am cold” to your partner. Your partner must do something useful without asking a question. That is what our home must learn.',
    steps: [
      '<b>Session 1, plan:</b> open the project and press the green flag. Try the starter sentences. Then, in your team, write 10 new sentences for each command (5 commands), the way people in your family really talk. Include Hindi or Assamese if you like.',
      'Press <b>T</b>, add your sentences, train, and press Done. Read the two scripts: which one is the hub, which one listens? What are <b>light mode</b> and <b>fan mode</b>?',
      '<b>Session 2, build:</b> wire the hub (or reuse Week 13). ' + connect + ' Cover the light sensor and warm the DHT11 in your hand: in auto mode the hub still works by itself.',
      'Talk to it: “it is too bright”, “I am sweating”, “you decide”. Watch the modes on the stage and the parts on the board.',
      '<b>Session 3, test and show:</b> a different team gives your home 20 sentences it has never seen. Fill in the test table. Score: how many right out of 20? Which commands get mixed up?',
      'Improve: add examples for the mistakes, train again, test again with 10 new sentences. Did the score go up? Show your home and your test table to the class.',
    ],
    cpp: null,
    extraSections: LAPTOP_NOTE + `<section><h2>Test table (copy it)</h2><table><tr><th>#</th><th>Sentence (from another team)</th><th>Expected</th><th>AI said (and % sure)</th><th>Right?</th></tr>${[1, 2, 3, 4, 5].map((n) => `<tr><td>${n}</td><td></td><td></td><td></td><td></td></tr>`).join('')}</table><p class="small">Keep going to 20. Count the right answers before and after you improve the training sentences.</p></section>`,
    bug: {
      symptom: '“Switch off the light” shows the command <b>Light off</b> on the stage, but the light stays on.',
      hints: ['The AI did its job: the label is right. So look at what the code does with the label.', 'Compare the words in the <b>if</b> with the class name, letter by letter.'],
      answer: 'The if checks for <b>Lights off</b> (with an s), but the class is called <b>Light off</b>, so it never matches. The label and the text in the if must be exactly the same.',
    },
    challenges: ['Add a sixth command: <b>Night mode</b> (light off and fan on, for sleeping).', 'Speak instead of type: use the Voice extension (AI 8) to turn your words into text first.', 'Compare with the big brain: ask the chat AI (AI 13) to choose one of the five commands for each test sentence. Which is right more often? Which is faster? Which works without internet?'],
    troubleshoot: ['Everything is “not understood”: add more varied sentences and train again (T).', 'Commands work but the light ignores the sensor: the mode is still on/off. Say “you decide” to go back to auto.', 'Fan flickers on and off: check the two temperatures (on above 30 °C, off below 28 °C); the gap stops flickering.'],
    footer: FOOTER,
  });
}

// ---- New first projects (2026-12-24): Level 2 starts where Level 1 ends ---------------------
// Simon Says replaces the traffic light of the Bridge weeks (built in Level 1 already), and the
// Buzz Wire game replaces Blink and SOS in Week 1, so Level 2 opens with projects that are new.
const pressedPin = (pin) => eq(ard.digitalRead(pin), 0);
const item = (list, index) => op('data_itemoflist', { INDEX: index }, { LIST: list });
const listLength = (list) => op('data_lengthoflist', {}, { LIST: list });
const clearList = (list) => ({ op: 'data_deletealloflist', fields: { LIST: list } });

// ---- Simon Says: plan, repeat, My Blocks and a list ------------------------------------------
{
  const LED = [3, 4, 5, 6], BUTTON = [8, 9, 10, 11], NOTE = [262, 330, 392, 523];
  // My Block "flash (colour)": colour 1-4 lights its LED and plays its note.
  const flash = define('flash %s', ['colour'], ...LED.map((pin, i) => ifThen(eq(arg('colour'), i + 1),
    ard.write(pin, 'HIGH'), ard.tone(12, NOTE[i]), wait(0.35), ard.write(pin, 'LOW'), ard.noTone(12))), wait(0.15));
  // My Block "wait for a press": sets "pressed" to the button's colour, then waits for it to be let go.
  const waitPress = define('wait for a press', [], set('pressed', 0),
    repeatUntil(gt(v('pressed'), 0), ...BUTTON.map((pin, i) => ifThen(pressedPin(pin), set('pressed', i + 1)))),
    call('flash %s', { colour: v('pressed') }),
    waitUntil(and(and(eq(ard.digitalRead(8), 1), eq(ard.digitalRead(9), 1)), and(eq(ard.digitalRead(10), 1), eq(ard.digitalRead(11), 1)))));
  // The main loop is the flowchart; each box is a My Block.
  const setupBoard = define('set up the board', [], ...LED.map((p) => ard.setup(p, 'LED')), ...BUTTON.map((p) => ard.setup(p, 'input pull-up')), ard.setup(12, 'buzzer'));
  const playPattern = define('play the pattern', [], set('step', 1), repeat(listLength('sequence'), call('flash %s', { colour: item('sequence', v('step')) }), change('step', 1)));
  const checkPlayer = (checkAll) => define('check the player', [], set('step', 1), set('right', 1),
    repeatUntil(or(gt(v('step'), checkAll ? listLength('sequence') : 1), eq(v('right'), 0)),
      call('wait for a press'),
      ifThen(not(eq(v('pressed'), item('sequence', v('step')))), set('right', 0)),
      change('step', 1)));
  const game = [flag, call('set up the board'), clearList('sequence'), set('score', 0), ard.print('Simon Says! Watch, then copy.'), wait(1),
    forever(
      addTo('sequence', random(1, 4)),
      call('play the pattern'),
      call('check the player'),
      ifElse(eq(v('right'), 1),
        [set('score', listLength('sequence')), ard.print(join2('Well done! Score: ', v('score'))), wait(0.6)],
        [ard.tone(12, 110), wait(1), ard.noTone(12), ard.print(join2('Game over. Score: ', v('score'))), clearList('sequence'), set('score', 0), wait(2)]))];
  const make = (checkAll) => project([game, setupBoard, playPattern, checkPlayer(checkAll), flash, waitPress], { variables: ['score', 'step', 'pressed'], hidden: ['right'] });
  write('simon-says', 'project.sb3', (() => { const p = make(true); p.list('sequence'); return p; })());
  write('simon-says', 'fix-the-bug.sb3', (() => { const p = make(false); p.list('sequence'); return p; })());
  cards.push({
    number: 3, slug: 'simon-says', kicker: 'Stage 2A · Programs that grow', title: 'Simon Says Memory Game', session: 'Two sessions',
    objective: 'I can plan a game on paper, then build it with My Blocks, a repeat and a list: four lights play a pattern that grows, and I copy it with four buttons.',
    about: 'In Level 1 you built a traffic light: one fixed pattern. Simon Says is a pattern that <b>grows</b>: each round the board adds one random colour, plays the whole pattern, and you copy it with the buttons. One mistake and the game is over. It is a real arcade game, and it is too big to build without a plan, so you plan it first, as engineers do: a flowchart, then My Blocks (<b>flash (colour)</b>, <b>wait for a press</b>, <b>play the pattern</b>, <b>check the player</b>), then a short main loop that reads like the flowchart.',
    learn: ['Plan before you build: a flowchart of one round', 'A <b>list</b> remembers the pattern: add one random colour each round', 'A <b>repeat</b> plays every colour in the list, with a counter <b>step</b>', 'My Blocks keep the main loop short: it reads like the flowchart', 'Comparing what you pressed with item <b>step</b> of the list'],
    applied: 'Memory games and toys, pattern locks, training games used by doctors for memory.',
    realLife: 'Simon was an electronic toy from 1978 with four coloured buttons; it became one of the best-selling toys of its time.',
    funFact: 'Most people can remember about 7 things in a row. Can you beat 7 in Simon Says?',
    kit: ['Arduino Uno + USB cable', 'Breadboard', '4 LEDs (red, green, blue, yellow) + 4 × 220 Ω', '4 push buttons', 'Buzzer', 'Jumper wires'],
    wiring: [['LEDs red, green, blue, yellow', 'long leg → 220 Ω →', 'pins 3, 4, 5, 6'], ['Buttons 1-4', 'one leg / other leg', 'pins 8, 9, 10, 11 / GND'], ['Buzzer', '+ / −', 'pin 12 / GND']],
    say: 'Hook: play Simon Says with your voice: I say a colour, you repeat; I say two, you repeat… How long before someone gets it wrong? Now let a board be Simon.',
    steps: ['Plan first: draw the flowchart of one round (add a colour → play the list → check each press → right? next round : game over).', 'Open the project. With no board, it runs on the virtual board: press the green flag, watch the lights, then click the buttons on the panel in the same order.', 'Find the My Blocks. Read <b>flash (colour)</b>: why four ifs? Then read the main loop: it is the flowchart.', 'Unplug USB and wire 4 LEDs, 4 buttons and the buzzer (each button to GND; the board\'s pull-up does the rest).', connect + ' Play! Then <b>Save to board</b> and play from a power bank.', 'Tournament: highest score in the class, and the score printed on the Serial Monitor as proof.'],
    bug: {
      symptom: 'You can press anything after the first colour and still win every round.',
      hints: ['How many presses does the program check each round?', 'Read the <b>repeat until</b> in <b>check the player</b>: when does it stop?'],
      answer: 'The check stops when <b>step &gt; 1</b>, so only the first colour is checked. It should stop when <b>step &gt; length of sequence</b> (or at the first mistake).',
    },
    challenges: ['Speed up: make the flash shorter every 5 rounds.', 'A high score that stays even after a game over (a second variable).', 'Two-player mode: players take turns adding one colour each, with no random.'],
    troubleshoot: ['A button lights the wrong colour: check which pin it is on; buttons are 8, 9, 10, 11 in the order red, green, blue, yellow.', 'One press counts twice: the program waits for every button to be let go; check no button is stuck.', 'The pattern gets too long: the board\'s lists hold 20 colours. Score 20 and you have won the game!'],
  });
}

// ---- Buzz Wire: a circuit closes when metal touches -------------------------------------------
{
  const game = (waitsForRelease) => [flag, ard.setup(2, 'input pull-up'), ard.setup(3, 'input pull-up'), ard.setup(4, 'input pull-up'),
    ard.setup(9, 'red LED'), ard.setup(10, 'green LED'), ard.setup(8, 'buzzer'),
    forever(
      ard.print('Rest the wand on the start post.'), set('touches', 0), ard.write(10, 'LOW'),
      waitUntil(pressedPin(3)), waitUntil(eq(ard.digitalRead(3), 1)), set('start', ard.millis()), ard.print('Go!'),
      repeatUntil(pressedPin(4),
        ifThen(pressedPin(2), change('touches', 1), ard.write(9, 'HIGH'), ard.tone(8, 150), wait(0.15), ard.noTone(8), ard.write(9, 'LOW'),
          ...(waitsForRelease ? [waitUntil(eq(ard.digitalRead(2), 1))] : []))),
      set('time', round(div(sub(ard.millis(), v('start')), 100))),
      ard.write(10, 'HIGH'), ard.tone(8, 880), wait(0.3), ard.noTone(8),
      ard.print(join2('Finished! Tenths of a second: ', v('time'))), ard.print(join2('Touches: ', v('touches'))), wait(3))];
  write('buzz-wire', 'project.sb3', project([game(true)], { variables: ['touches', 'time'], hidden: ['start'] }));
  write('buzz-wire', 'fix-the-bug.sb3', project([game(false)], { variables: ['touches', 'time'], hidden: ['start'] }));
  cards.push({
    number: 4, slug: 'buzz-wire', kicker: 'Stage 2A · Electricity', title: 'Buzz Wire Game', session: 'Two sessions (with Measuring Electricity)',
    objective: 'I can build a steady-hand buzz wire game, explain it as a circuit that closes when metal touches, and check it with a multimeter.',
    about: 'A bent bare wire, a wand with a metal loop, and a steady hand: guide the loop from start to finish without touching the wire. Every touch closes a circuit: the buzzer buzzes, a red light flashes and the board counts it. The board also times you. Before you play, you check every part with the multimeter: continuity (beep), the LED\'s current, and why it needs 220 Ω.',
    learn: ['A switch is just two pieces of metal that touch: the wire and the wand', 'The board\'s <b>pull-up</b>: an open circuit reads 1, a touch to GND reads 0', 'Timing a game with the <b>millis</b> block (in tenths of a second)', 'Counting each touch <b>once</b>: wait until the wand lets go', 'Using the multimeter: continuity beep, volts across the LED, current in mA'],
    applied: 'Fair games at funfairs, quality tests in factories (does this wire connect?), alarm loops on doors and windows.',
    realLife: 'Electricians use the multimeter\'s continuity beep every day to find which wire goes where.',
    funFact: 'Surgeons practise steady hands on games like this, because some operations need movements smaller than a millimetre.',
    kit: ['Arduino Uno + USB cable', 'Breadboard', '1 m of thick bare copper or aluminium wire', 'A wand: a pen with a small wire loop on its end', '2 bolts or foil pads (start and finish posts)', 'Red and green LEDs + 2 × 220 Ω', 'Buzzer', 'Multimeter', 'Jumper wires, a cardboard base'],
    wiring: [['The wand', 'its loop', 'GND'], ['The bent wire', 'one end', 'pin 2'], ['Start post', 'foil or bolt', 'pin 3'], ['Finish post', 'foil or bolt', 'pin 4'], ['Red LED / green LED', '+ → 220 Ω →', 'pin 9 / pin 10'], ['Buzzer', '+ / −', 'pin 8 / GND']],
    say: 'Hook: try to draw a line between two close lines with your eyes shut… now with a shaking hand. A buzz wire turns a steady hand into a score.',
    steps: ['Measure first: multimeter on the continuity (beep) setting. Touch the wand to the wire: beep! Apart: silence. That is the whole circuit.', 'Open the project. On the virtual board, click pin 3 (start), then pin 2 a few times (touches), then pin 4 (finish). Read the Serial Monitor.', 'Bend the wire into a wiggly path and fix both ends in the cardboard base. Add the start and finish posts.', 'Unplug USB. Wire the wand to GND, the wire to pin 2, the posts to pins 3 and 4, and the LEDs and buzzer.', connect + ' Play: who finishes with the fewest touches? Fastest time breaks a tie.', 'Measure again with the game running: the volts across the red LED and the current through it (Ohm\'s law check).'],
    bug: {
      symptom: 'One touch of the wire adds 10 or 20 touches to the score.',
      hints: ['How long does a touch last, compared with how fast the loop runs?', 'What does the program do after counting a touch?'],
      answer: 'After counting, the program goes straight round again while the wand is still touching, so one touch counts many times. Add <b>wait until digital read pin 2 = 1</b> (the wand let go) after the buzz.',
    },
    challenges: ['Three lives: the third touch ends the game with a sad tune.', 'A harder level: a second, tighter wire section that counts double.', 'Show the time on the Serial Monitor in seconds with one decimal (time ÷ 10).'],
    troubleshoot: ['It buzzes all the time: the wand is touching the wire, or the wand is not on GND (check the wire to GND).', 'It never counts: the bent wire must be bare metal where it touches; scrape any coating off.', 'It never starts: rest the wand on the start post, then lift it: the timer starts when you leave the start.'],
  });
}

for (const c of cards) write(c.slug, 'index.html', roboticsPage(c));

// ---- The Stage 2A plan: 32 sessions -------------------------------------------------------
const adv = (w, title) => ({ href: `${w}/`, title });
const ai = (d, title) => ({ href: `../ai/${d}/`, title });
const own = (slug) => ({ href: `${slug}/`, title: cards.find((c) => c.slug === slug).title });
const MODULES = [
  ['Programs that grow', 'Plan before you build, a memory game that grows with a list, and the electricity behind every circuit (Ohm\'s law, the multimeter).', [{ ...own('simon-says'), sessions: 2 }, { ...own('buzz-wire'), sessions: 2 }]],
  ['Project 1: Blink & Beat', 'Read a button reliably (pull-down, debouncing) and build a reaction-time arcade game.', [adv('week-03', 'Week 3: Press-to-Play: Reading a Button Reliably'), adv('week-04', 'Week 4: PROJECT 1 BUILD: The Reaction-Time Arcade Game')]],
  ['Project 2: AgriBot', 'Analog input and a real soil sensor: a self-watering system.', [adv('week-05', 'Week 5: Analog Input'), adv('week-06', 'Week 6: Sensing Real Soil'), adv('week-07', 'Week 7: PROJECT 2 BUILD: AgriBot')]],
  ['AI: words and chat', 'Train a sentiment AI, then meet a chat AI: what it can do, and where it goes wrong.', [ai('ai12-mood-reader', 'AI 12: Mood Reader, Train Your Own Sentiment AI'), ai('ai13-ask-the-chatbot', 'AI 13: Ask a ChatGPT-Style Chatbot Anything'), ai('ai14-translator', 'AI 14: Chatbot Translator')]],
  ['Project 3: Health Guard', 'Tilt sensing and timing without freezing: the millis block runs two jobs at once.', [adv('week-08', 'Week 8: Detecting a Fall'), adv('week-09', 'Week 9: The Medicine Reminder: Timing Without Freezing'), adv('week-10', 'Week 10: PROJECT 3 BUILD: Health Guard')]],
  ['Project 4: Smart Home Hub', 'Light and temperature sensing, and hysteresis so the fan does not flicker.', [adv('week-11', 'Week 11: Automatic Room Light'), adv('week-12', 'Week 12: Sensing Temperature'), adv('week-13', 'Week 13: PROJECT 4 BUILD: Smart Home Hub')]],
  ['AI: personalities and two brains', 'Chat AI with roles, and big brain vs little brain for pictures and words.', [ai('ai15-emoji-storyteller', 'AI 15: Emoji Storyteller'), ai('ai16-personalities', 'AI 16: Meet the Personalities'), ai('ai17-big-little-vision', 'AI 17: Big Brain vs Little Brain: Vision'), ai('ai18-big-little-words', 'AI 18: Big Brain vs Little Brain: Words')]],
  ['Project 5: Park Assist', 'Measure distance with sound and build a car that brakes by itself.', [adv('week-14', 'Week 14: Measuring Distance With Sound'), adv('week-15', 'Week 15: Real Power: Motors and Motor Drivers'), { ...adv('week-16', 'Week 16: Building the Car: Chassis and Drivetrain'), shared: true }, adv('week-17', 'Week 17: PROJECT 5 BUILD: Park Assist, Auto-Brake Car')]],
  ['AI + robot', 'The AI you train controls real parts; the stage ends with a home you can talk to.', [own('mood-lamp'), { ...own('talk-to-smart-home'), sessions: 3 }]],
];
let n = 0;
const entries = [];
for (const [i, [name, , lessons]] of MODULES.entries()) {
  for (const l of lessons) {
    const k = l.shared ? 0 : l.sessions || 1;
    const s = l.shared ? `Session ${n} (with Week 15)` : k > 1 ? `Sessions ${n + 1}–${n + k}` : `Session ${n + 1}`;
    n += k;
    const objective = l.shared ? 'Came from Stage 1B? You built a car already: do Weeks 15 and 16 together in one session. New to the car? Take two sessions.' : MODULES[i][1];
    entries.push({ href: l.href, kicker: `Stage 2A · ${s} · Module ${i + 1}: ${name}`, title: l.title, objective });
  }
}
if (n !== 29) throw new Error(`Stage 2A plan has ${n} sessions, expected 29 (+3 for catch-up, check and showcase)`);
const intro = `<section><h2>Stage 2A: 32 sessions, one school year</h2>
<p>Level 2 builds <b>bigger programs with blocks</b>: plan first, use repeat, variables and your own My Blocks, and test like an engineer. Projects solve real problems (farming, health, homes, cars) and the AI lessons go deeper into words and chat. The stage ends with a home you can talk to.</p>
<ul><li><b>Sessions 1–29:</b> the lessons below, in order.</li><li><b>Session 30:</b> catch-up and portfolio (photos, saved projects, journal).</li><li><b>Session 31:</b> Stage 2A check (practical: build and explain one small project).</li><li><b>Session 32:</b> showcase for parents.</li></ul>
<p class="small"><b>Came from Level 1?</b> You already know the traffic light, the motor driver and the car: Week 2 is skipped, and Weeks 15 and 16 are one session. <b>New to CODE AI?</b> Do <a href="week-01/">Week 1: Your First Circuit</a> and <a href="week-02/">Week 2: Traffic Light Sequencer</a> before Simon Says, and Weeks 15 and 16 as two sessions (use the catch-up session). Lessons keep their Intermediate Robotics week numbers.</p>
<p class="small">No board? Every robotics project runs on the virtual board. With a board: Arduino Uno on USB, Chrome or Edge, <b>Connect Arduino board</b>. Unplug USB before changing wires; every LED gets a 220 Ω resistor.</p></section>`;
fs.writeFileSync(path.join(OUT, 'index.html'), roboticsIndexPage(entries, intro, {
  title: 'Stage 2A', kicker: 'BlockML Studio · CODE AI Level 2 (Creator) · Stage 2A (Class 7)', h1: 'Stage 2A: programs that solve problems',
  objective: '“My code solves real problems.” Bigger block programs, sensors for farms, health and homes, chat AI and sentiment, and AI that controls real parts.',
}));
console.log('stage-2a: index.html');

saveAnswers({ id: 'stage-2a', name: 'Stage 2A AI + robot (Level 2)', order: 2.8 }, cards, (c) => `/lessons/stage-2a/${c.slug}/`);
