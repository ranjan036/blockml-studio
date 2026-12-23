// Builds CODE AI Level 2, Stage 2A (Class 7 by default) into ../gui/static/lessons/stage-2a/
// (published at /lessons/stage-2a/): a 32-session plan that puts the existing Intermediate
// Robotics weeks (Bridge 1-3, Weeks 1-17) and AI 12-18 in teaching order, plus two new
// lessons where the AI the children train drives real parts:
//   Mood Lamp            the Mood Reader's label → an RGB light and a servo mouth
//   Talk to Your Smart Home   (end-of-stage project) everyday sentences → the Smart Home Hub
// Both run on the laptop (the text AI is in Studio). Level 2 is blocks only: the weeks link to the
// blocks-only copies that build-advanced.mjs writes next to this page (stage-2a/<week>/).
// The projects ship with starter example sentences, so they work at once; children add their own.
//
// Extension URLs point at the production site by default; set STARTER_BASE to test locally.
import fs from 'node:fs';
import path from 'node:path';
import { v, op, bool } from './sb3.mjs';
import { roboticsPage, roboticsIndexPage } from './lesson-pages.mjs';
import { saveAnswers } from './teacher-answers.mjs';
import { flag, forever, ifThen, ifElse, set, say, wait, waitUntil, eq, lt, gt, and, not, join2, whenKey } from './blocks.mjs';
import { ard, arduinoProject } from './arduino-blocks.mjs';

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
  'Light off': ['switch off the light', 'turn the lamp off', 'it is too bright', 'I am going to sleep', 'lights off please', 'no more light', 'the light hurts my eyes', 'make it dark'],
  'Fan on': ['turn on the fan', 'it is so hot in here', 'I am sweating', 'I need some air', 'fan please', 'it is very warm today', 'cool the room down', 'start the fan'],
  'Fan off': ['turn off the fan', 'I am feeling cold', 'stop the fan', 'it is too windy', 'fan off please', 'it is freezing', 'switch the fan off', 'too much air'],
  Auto: ['you decide', 'automatic mode', 'do it yourself', 'use the sensors', 'go back to auto', 'smart mode please', 'you choose', 'back to normal'],
};
{
  // Script 1: the hub. Each device is "auto" (the sensors decide, as in Week 13) or set by voice to "on" / "off".
  const device = (mode, pin, autoRule) => ifElse(eq(v(mode), 'auto'), autoRule, [ifElse(eq(v(mode), 'on'), [ard.write(pin, 'HIGH')], [ard.write(pin, 'LOW')])]);
  const hub = [flag, ard.setup(8, 'LED'), ard.setup(9, 'LED'), ard.setup('A0', 'light sensor (LDR)'), ard.setup('A1', 'thermistor'),
    set('light mode', 'auto'), set('fan mode', 'auto'), set('fan on', 0),
    forever(
      set('light', ard.analogRead('A0')), set('temp', ard.analogRead('A1')),
      device('light mode', 8, [ifElse(lt(v('light'), 400), [ard.write(8, 'HIGH')], [ard.write(8, 'LOW')])]),
      ifThen(and(eq(v('fan on'), 0), gt(v('temp'), 550)), set('fan on', 1)),
      ifThen(and(eq(v('fan on'), 1), lt(v('temp'), 500)), set('fan on', 0)),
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
    kit: ['Your Smart Home Hub from Week 13 (LDR on A0, thermistor on A1, light LED on pin 8, fan LED or fan on pin 9)', 'Laptop with the project', 'A test table on paper: sentence / expected / what happened'],
    wiring: [['LDR (light sensor)', 'divider with 10 kΩ', 'A0'], ['Thermistor', 'divider with 10 kΩ', 'A1'], ['Light LED', '+ → 220 Ω →', 'pin 8'], ['Fan (LED, or a motor through the driver)', 'signal', 'pin 9']],
    say: 'Hook: say “I am cold” to your partner. Your partner must do something useful without asking a question. That is what our home must learn.',
    steps: [
      '<b>Session 1, plan:</b> open the project and press the green flag. Try the starter sentences. Then, in your team, write 10 new sentences for each command (5 commands), the way people in your family really talk. Include Hindi or Assamese if you like.',
      'Press <b>T</b>, add your sentences, train, and press Done. Read the two scripts: which one is the hub, which one listens? What are <b>light mode</b> and <b>fan mode</b>?',
      '<b>Session 2, build:</b> wire the hub (or reuse Week 13). ' + connect + ' Cover the light sensor and warm the thermistor: in auto mode the hub still works by itself.',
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
    troubleshoot: ['Everything is “not understood”: add more varied sentences and train again (T).', 'Commands work but the light ignores the sensor: the mode is still on/off. Say “you decide” to go back to auto.', 'Fan flickers on and off: check the two temperature numbers (550 and 500); the gap stops flickering.'],
    footer: FOOTER,
  });
}

for (const c of cards) write(c.slug, 'index.html', roboticsPage(c));

// ---- The Stage 2A plan: 32 sessions -------------------------------------------------------
const adv = (w, title) => ({ href: `${w}/`, title });
const ai = (d, title) => ({ href: `../ai/${d}/`, title });
const own = (slug) => ({ href: `${slug}/`, title: cards.find((c) => c.slug === slug).title });
const MODULES = [
  ['Programs that grow', 'Plan before you build, repeat instead of copying, and the electricity behind every circuit.', [adv('bridge-1', 'Bridge 1: Traffic Light: Plan It, Build It'), adv('bridge-2', 'Bridge 2: Traffic Light + Buzzer Alarm'), adv('bridge-3', 'Bridge 3: Automatic Boom Barrier'), adv('week-01', 'Week 1: Your First Circuit, Your First Program (Ohm\'s law, multimeter)')]],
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
<p class="small"><b>Came from Level 1?</b> You already know the traffic light, the motor driver and the car: Week 2 is skipped, and Weeks 15 and 16 are one session. <b>New to CODE AI?</b> Do <a href="week-02/">Week 2: Traffic Light Sequencer</a> after Week 1, and Weeks 15 and 16 as two sessions (use the catch-up session). Lessons keep their Intermediate Robotics week numbers.</p>
<p class="small">No board? Every robotics project runs on the virtual board. With a board: Arduino Uno on USB, Chrome or Edge, <b>Connect Arduino board</b>. Unplug USB before changing wires; every LED gets a 220 Ω resistor.</p></section>`;
fs.writeFileSync(path.join(OUT, 'index.html'), roboticsIndexPage(entries, intro, {
  title: 'Stage 2A', kicker: 'BlockML Studio · CODE AI Level 2 (Creator) · Stage 2A (Class 7)', h1: 'Stage 2A: programs that solve problems',
  objective: '“My code solves real problems.” Bigger block programs, sensors for farms, health and homes, chat AI and sentiment, and AI that controls real parts.',
}));
console.log('stage-2a: index.html');

saveAnswers({ id: 'stage-2a', name: 'Stage 2A AI + robot (Level 2)', order: 2.8 }, cards, (c) => `/lessons/stage-2a/${c.slug}/`);
