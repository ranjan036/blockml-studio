// Builds the new Stage 1A robotics lessons (CODE AI Level 1, Stage A, Class 5 by default)
// into ../gui/static/lessons/stage-1a/<slug>/ (published at /lessons/stage-1a/): a project, a
// fix-the-bug version and a lesson card each, plus the Stage 1A robotics index, which also
// links the Fundamental Robotics lessons this stage reuses (R1 LED, R2 traffic light, R4 servo,
// R7 street light). Three modules: inputs and outputs, moving parts, AI + robot.
//
// Extension URLs point at the production site by default; set STARTER_BASE to test against
// a local build.
import fs from 'node:fs';
import path from 'node:path';
import { v, op, bool } from './sb3.mjs';
import { lessonPage, aiSessionPage, roboticsPage, roboticsIndexPage, unpluggedPage } from './lesson-pages.mjs';
import { stage1aGames } from './stage1a-games.mjs';
import { stage1aAI } from './stage1a-ai.mjs';
import { stage1aCircuits } from './stage1a-circuits.mjs';
import { saveAnswers } from './teacher-answers.mjs';
import { flag, forever, ifThen, ifElse, set, change, say, wait, whenKey, waitUntil, eq, lt, gt, and, mul, add, join2, random, face } from './blocks.mjs';
import { ard, repeat, define, call, arg, arduinoProject } from './arduino-blocks.mjs';

const BASE = process.env.STARTER_BASE || 'https://studio.blockml.codeai.ltd/extensions/';
const OUT = path.join('..', 'gui', 'static', 'lessons', 'stage-1a');

const project = (scripts, opts) => arduinoProject(BASE, scripts, opts);
const withExt = (p, id, file) => { p.useExtension(id, BASE + file); return p; };

function write(slug, file, content) {
  const dir = path.join(OUT, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, file), typeof content === 'string' ? content : content.toSb3('BlockML Studio Stage 1A builder'));
  console.log('stage-1a:', `${slug}/${file}`);
}

const common = {
  first: 'Open the project. With no board connected, it runs on the <b>virtual board</b> (the Arduino panel): press the green flag and watch.',
  connect: 'Plug in the Arduino Uno and press <b>Connect Arduino board</b> (in the Arduino blocks). The first time on a board, press <b>Prepare board</b> when Studio asks (about 3 seconds).',
};
const FOOTER = 'Part of CODE AI Level 1, Stage 1A (robotics), built with BlockML Studio. <a href="../">Stage 1A robotics</a> · <a href="../../">All lessons</a>';
// AI and weather projects need the laptop: they can't be saved to the board, and their C++ has no AI.
const LAPTOP_NOTE = (what) => `<section><h2>Why this one stays on the laptop</h2><p>The ${what} runs in BlockML Studio on the laptop; only the lights and motors are on the Arduino. So this project needs the USB cable: <b>Save to board</b> can't take it (the Arduino has no camera, microphone or internet). Real products work the same way: a smart speaker's light is switched by a computer that listens.</p></section>`;

const cards = [];
const card = (c) => cards.push({ footer: FOOTER, ...c });
// "pressed" for a button wired to GND with the board's own pull-up resistor (no resistor needed).
const pressed = (pin) => eq(ard.digitalRead(pin), 0);

// ===== Module 1: inputs and outputs ======================================================

// The five first-circuit projects made for Level 1 (see stage1a-circuits.mjs).
for (const { card: c, files } of stage1aCircuits(BASE)) {
  for (const [file, p] of Object.entries(files)) write(c.slug, file, p);
  card(c);
}

// ---- Push Button: the first input --------------------------------------------------------
{
  const button = (pressedIs) => [flag, ard.setup(2, 'input pull-up'), ard.setup(8, 'LED'), set('presses', 0),
    forever(ifElse(eq(ard.digitalRead(2), pressedIs), [ard.write(8, 'HIGH')], [ard.write(8, 'LOW')]))];
  const counter = [whenKey('c'), set('presses', 0), say('Counting! Press the button.'),
    forever(waitUntil(pressed(2)), change('presses', 1), say(v('presses')), waitUntil(eq(ard.digitalRead(2), 1)))];
  const p = project([button(0), counter], { variables: ['presses'] });
  write('push-button', 'project.sb3', p);
  write('push-button', 'fix-the-bug.sb3', project([button(1), counter], { variables: ['presses'] }));
  card({
    number: 1, slug: 'push-button', kicker: 'Stage 1A · Inputs and outputs', title: 'Push Button', session: 'One session',
    objective: 'Press a button and a light comes on: my robot can feel a touch.',
    about: 'Until now the Arduino only <b>acted</b> (lights). Today it <b>senses</b> for the first time: a push button is the simplest sensor there is. Pressed or not pressed, 0 or 1.',
    learn: ['Input vs output: the button tells, the LED does', '<b>digital read</b>: the board reads a pin and gets 0 or 1', 'The board\'s own pull-up resistor: the button connects pin 2 to GND, so <b>pressed = 0</b>, not pressed = 1', '<b>if / else</b>: the decision between sensing and acting', '<b>wait until</b>: count one press only once'],
    applied: 'Every keyboard, lift button, doorbell and game controller is a set of buttons read by a computer.',
    realLife: 'The doorbell at home: press = ring, let go = quiet.',
    funFact: 'A computer keyboard has over 100 buttons, but the computer checks them one row at a time, more than a thousand times a second.',
    kit: ['Arduino Uno + USB cable', 'Breadboard', '1 push button', '1 LED + 220 Ω resistor', 'Jumper wires'],
    wiring: [['Button', 'one leg', 'pin 2'], ['Button', 'the leg diagonally opposite', 'GND'], ['LED', 'long leg (+) → 220 Ω →', 'pin 8'], ['LED', 'short leg (−)', 'GND']],
    say: 'Hook: is a light switch an input or an output? And the bulb? Sort ten things in the room into “tells” and “does”.',
    steps: [common.first + ' On the board panel, click the button card (<b>not pressed</b> → <b>pressed</b>): the LED comes on.', 'Watch the number under the button: <b>reads 1</b> when not pressed, <b>reads 0</b> when pressed. Why is it that way round? (The board pulls pin 2 up to 1; the button joins it to GND, 0.)', 'Unplug USB. Put the button across the middle gap of the breadboard, then wire it and the LED.', common.connect, 'Press the real button: the real LED lights.', 'Press <b>C</b> on the keyboard and count 5 presses. Find the <b>wait until</b> blocks: what would happen without the second one?', 'Exit question: name three machines at home that have buttons.'],
    bug: {
      symptom: 'The light is ON all the time, and goes OFF when you press the button.',
      hints: ['Look at the number under the button on the board panel: what does it read when pressed?', 'Which number does the <b>if</b> check?'],
      answer: 'The if checks <b>digital read pin 2 = 1</b>, but with the pull-up a pressed button reads <b>0</b>. Change 1 to 0.',
    },
    challenges: ['Doorbell: add a buzzer on pin 6 that sounds while the button is pressed.', 'Toggle: press once for ON, press again for OFF (you need a variable that remembers).', 'Reaction game: the LED comes on after a random wait; press as fast as you can and say the timer.'],
    troubleshoot: ['Nothing happens: the button must sit across the middle gap, and its two wires must be on diagonally opposite legs.', 'Light flickers when nobody presses: pin 2 must be set up as <b>input pull-up</b>.', 'Counter jumps by 2 or 3: real buttons “bounce” for a few milliseconds. Add <b>wait 0.05</b> after counting.'],
  });
}

// ---- Colour Mixer: an RGB LED ------------------------------------------------------------
{
  const colourBlock = define('colour red %s green %s blue %s', ['red', 'green', 'blue'],
    ard.pwm(9, arg('red')), ard.pwm(10, arg('green')), ard.pwm(11, arg('blue')));
  const colour = (r, g, b) => call('colour red %s green %s blue %s', { red: r, green: g, blue: b });
  const show = (name, r, g, b) => [colour(r, g, b), say(name), wait(1)];
  const rainbow = (yellow) => [flag, ard.setup(9, 'red LED'), ard.setup(10, 'green LED'), ard.setup(11, 'blue LED'),
    forever(...show('red', 255, 0, 0), ...show('yellow', ...yellow), ...show('green', 0, 255, 0), ...show('cyan', 0, 255, 255),
      ...show('blue', 0, 0, 255), ...show('purple', 255, 0, 255), ...show('white', 255, 255, 255))];
  const keys = [[whenKey('r'), colour(255, 0, 0)], [whenKey('g'), colour(0, 255, 0)], [whenKey('b'), colour(0, 0, 255)],
    [whenKey('o'), colour(255, 60, 0), say('orange')], [whenKey('space'), colour(0, 0, 0), say('off')]];
  const p = project([rainbow([255, 255, 0]), colourBlock, ...keys]);
  write('colour-mixer', 'project.sb3', p);
  write('colour-mixer', 'fix-the-bug.sb3', project([rainbow([255, 0, 255]), colourBlock, ...keys]));
  card({
    number: 2, slug: 'colour-mixer', kicker: 'Stage 1A · Inputs and outputs', title: 'Colour Mixer', session: 'One session',
    objective: 'I can mix red, green and blue light to make any colour, and use numbers from 0 to 255 to choose how bright.',
    about: 'An RGB LED is three tiny lights in one: <b>R</b>ed, <b>G</b>reen and <b>B</b>lue. Mixing light is not like mixing paint: red + green light makes <b>yellow</b>! With <b>analog write</b> each colour can be any brightness from 0 to 255.',
    learn: ['<b>analog write</b> (PWM): 0 = off, 255 = full, numbers in between = dimmer', 'Only the <b>~</b> pins (3, 5, 6, 9, 10, 11) can do analog write', 'Light mixing: red + green = yellow, green + blue = cyan, red + blue = purple, all three = white', 'A <b>My Block</b> with inputs: <b>colour red () green () blue ()</b> saves writing three blocks every time', 'Each screen pixel is the same trick: three tiny lights'],
    applied: 'Screens, stage lights, LED strips, traffic-light clusters.',
    realLife: 'Look at a phone screen through a drop of water or a magnifier: you will see tiny red, green and blue dots.',
    funFact: 'A computer screen can show about 16.7 million colours: 256 × 256 × 256 mixes of red, green and blue.',
    kit: ['Arduino Uno + USB cable', 'Breadboard', '1 RGB LED (common cathode: the longest leg goes to GND)', '3 × 220 Ω resistors', 'Jumper wires', 'A white paper cup or tissue to spread the light'],
    wiring: [['RGB LED', 'red leg → 220 Ω →', 'pin 9'], ['RGB LED', 'longest leg (−)', 'GND'], ['RGB LED', 'green leg → 220 Ω →', 'pin 10'], ['RGB LED', 'blue leg → 220 Ω →', 'pin 11']],
    say: 'Hook: shine a red and a green torch on the same spot of white paper (or show a photo): what colour do you see? Then predict: what will red + blue make?',
    steps: [common.first + ' The three LEDs on the panel are the three colours inside the RGB LED.', 'Before you press, write down your guess for red + green, green + blue, red + blue.', 'Press R, G, B, O and space. Find the <b>colour red () green () blue ()</b> My Block: how does it work?', 'Unplug USB. Wire the RGB LED: longest leg to GND, the other three through resistors.', common.connect, 'Put a paper cup over the LED and watch the rainbow. Were your guesses right?', 'Make your own colour: change the numbers for orange (255, 60, 0) until it looks right to you.'],
    bug: {
      symptom: 'When the LED says “yellow”, it shows purple.',
      hints: ['Which two lights make yellow?', 'Read the three numbers in the yellow colour block.'],
      answer: 'Yellow is red + green: <b>colour red 255 green 255 blue 0</b>. The bug has red + blue (255, 0, 255), which is purple.',
    },
    challenges: ['Breathing light: fade blue from 0 to 255 and back with <b>repeat</b>.', 'Mood lamp: press 1 for calm (blue), 2 for happy (yellow), 3 for party (fast colours).', 'Fire flicker: red 255, green a random number from 20 to 80, wait 0.1, forever.', 'Make the colour of your school uniform.'],
    troubleshoot: ['Only one colour works: check that the longest leg is on GND and each colour has its own resistor.', 'Colours are swapped: your LED\'s legs may be in another order; swap the wires, not the code.', 'Nothing at all: you may have a common <b>anode</b> LED (longest leg to 5V, and 0 = full, 255 = off). Ask your teacher.'],
  });
}

// ---- Buzzer Piano ------------------------------------------------------------------------
{
  const notes = [['a', 'C', 262], ['s', 'D', 294], ['d', 'E', 330], ['f', 'F', 349], ['g', 'G', 392], ['h', 'A', 440], ['j', 'B', 494], ['k', 'high C', 523]];
  const noteBlock = define('play %s Hz for %s beats', ['Hz', 'beats'], ard.tone(8, arg('Hz')), wait(mul(arg('beats'), 0.3)), ard.noTone(8), wait(0.05));
  const n = (hz, beats = 1) => call('play %s Hz for %s beats', { Hz: hz, beats });
  const [C, D, E, F, G, A] = [262, 294, 330, 349, 392, 440];
  const twinkle = [flag, ard.setup(8, 'buzzer'), ard.setup(2, 'input pull-up'), say('Twinkle, twinkle…'),
    n(C), n(C), n(G), n(G), n(A), n(A), n(G, 2), n(F), n(F), n(E), n(E), n(D), n(D), n(C, 2), say(''),
    forever(ifThen(pressed(2), n(E), n(C, 2)))]; // the real button is a doorbell: ding-dong
  const keys = (stuck) => notes.map(([key, name, hz]) => [whenKey(key), ard.tone(8, hz), say(name), wait(0.3), ...(stuck === key ? [] : [ard.noTone(8)])]);
  const p = project([twinkle, noteBlock, ...keys(null)]);
  write('buzzer-piano', 'project.sb3', p);
  write('buzzer-piano', 'fix-the-bug.sb3', project([twinkle, noteBlock, ...keys('g')]));
  card({
    number: 3, slug: 'buzzer-piano', kicker: 'Stage 1A · Inputs and outputs', title: 'Buzzer Piano', session: 'One session',
    objective: 'I can make music with a buzzer: every note is a number of vibrations per second.',
    about: 'A buzzer makes sound by shaking very fast. <b>play tone 262 Hz</b> shakes it 262 times a second: that is the note C. Higher numbers make higher notes. The keyboard becomes a piano, and the real button becomes a doorbell.',
    learn: ['Sound is vibration; <b>Hz</b> (hertz) = vibrations per second', 'Higher frequency = higher note (C 262, D 294, E 330 … high C 523)', '<b>play tone</b> keeps sounding until <b>stop tone</b>', 'A My Block with two inputs: <b>play () Hz for () beats</b>', 'A melody is an <b>algorithm</b>: notes in order, each with a length'],
    applied: 'Microwave beeps, alarm clocks, toys, ringtones and the start-up sound of machines.',
    realLife: 'The beep-beep of a microwave when the food is ready is a tone from a tiny buzzer like this one.',
    funFact: 'High C (523 Hz) is exactly double the C below it (262 Hz). Doubling the vibrations always gives the same note, one octave higher.',
    kit: ['Arduino Uno + USB cable', 'Breadboard', 'Passive buzzer (open bottom, no sticker)', '1 push button', 'Jumper wires'],
    wiring: [['Buzzer', '+', 'pin 8'], ['Buzzer', '−', 'GND'], ['Button', 'one leg', 'pin 2'], ['Button', 'diagonal leg', 'GND']],
    say: 'Hook: put your fingers on your throat and hum a low note, then a high one. What changes? (Faster shaking = higher note.)',
    steps: [common.first + ' It plays “Twinkle, Twinkle”. Find the notes in the script.', 'Play the keys A S D F G H J K: a piano! Which key is the highest note?', 'Unplug USB. Wire the buzzer and the button.', common.connect, 'Press the real button: ding-dong, a doorbell.', 'Compose: change the green flag melody into a tune you know (Happy Birthday starts C C D C F E).'],
    bug: {
      symptom: 'After you press G, the note never stops, even when you play other keys.',
      hints: ['Compare the G script with the A script, block by block.', 'Which block makes a tone stop?'],
      answer: 'The G script has no <b>stop tone on pin 8</b> at the end, so G keeps sounding. A tone plays until something stops it.',
    },
    challenges: ['Add the rest of “Twinkle, Twinkle” (G G F F E E D, G G F F E E D, then the first line again).', 'A siren: go from 400 Hz up to 800 Hz in steps of 20, then back down.', 'Two buttons, two notes: build a tiny two-key piano on the breadboard.'],
    troubleshoot: ['Only clicks, no notes: you have an <b>active</b> buzzer (sticker, sealed bottom); it can only beep one note. Ask for a passive one.', 'Very quiet: that\'s normal for a small buzzer; cover half of it with a paper cone to make it louder.', 'Never stops: something played a tone without <b>stop tone</b>. Press the red stop sign.'],
  });
}

// ---- Knob Dimmer: a potentiometer --------------------------------------------------------
{
  const dimmer = (reversed) => [flag, ard.setup('A0', 'potentiometer'), ard.setup(9, 'LED'),
    forever(
      set('knob', ard.analogRead('A0')),
      set('brightness', reversed ? ard.map(v('knob'), 0, 1023, 255, 0) : ard.map(v('knob'), 0, 1023, 0, 255)),
      ard.pwm(9, v('brightness')),
      ard.print(join2('knob ', join2(v('knob'), join2(' -> brightness ', v('brightness'))))),
      wait(0.05))];
  const p = project([dimmer(false)], { variables: ['knob', 'brightness'] });
  write('knob-dimmer', 'project.sb3', p);
  write('knob-dimmer', 'fix-the-bug.sb3', project([dimmer(true)], { variables: ['knob', 'brightness'] }));
  card({
    number: 4, slug: 'knob-dimmer', kicker: 'Stage 1A · Inputs and outputs', title: 'Knob Dimmer', session: 'One session',
    objective: 'I can turn a knob to make a lamp brighter or dimmer, and change one range of numbers into another.',
    about: 'A button only says yes or no. A <b>knob</b> (potentiometer) says <b>how much</b>: <b>analog read</b> gives a number from 0 to 1023. The LED wants a number from 0 to 255, so <b>map</b> changes one range into the other, like changing rupees into paise.',
    learn: ['Digital input (0 or 1) vs analog input (0 to 1023)', 'Analog pins A0–A5', '<b>map</b>: 0–1023 becomes 0–255 (the middle, 512, becomes about 128)', 'Variables you can watch on the stage: <b>knob</b> and <b>brightness</b>', 'The Serial Monitor shows the numbers the board sees'],
    applied: 'Volume knobs, fan regulators, light dimmers, the throttle of a scooter.',
    realLife: 'The fan regulator on the wall at home: turn it and the fan goes faster.',
    funFact: '“Potentiometer” means “power-measurer”. Inside is a strip the knob slides along, like a slide on a ladder.',
    kit: ['Arduino Uno + USB cable', 'Breadboard', '1 potentiometer (10 kΩ)', '1 LED + 220 Ω resistor', 'Jumper wires'],
    wiring: [['Potentiometer', 'left leg', 'GND'], ['Potentiometer', 'middle leg', 'A0'], ['Potentiometer', 'right leg', '5V'], ['LED', 'long leg (+) → 220 Ω →', 'pin 9'], ['LED', 'short leg (−)', 'GND']],
    say: 'Hook: a light switch vs a fan regulator. Which one has only two answers? Which has many?',
    steps: [common.first + ' Slide the potentiometer on the panel. Watch <b>knob</b> and <b>brightness</b> on the stage.', 'Fill in the table: knob 0 → brightness ?, knob 512 → ?, knob 1023 → ?', 'Unplug USB. Wire the knob (three legs) and the LED.', common.connect, 'Turn the real knob slowly. Watch the Serial Monitor.', 'Exit question: why can\'t we just send the knob number straight to the LED?'],
    bug: {
      symptom: 'Turning the knob to the right makes the lamp darker, not brighter.',
      hints: ['Read the five numbers in the <b>map</b> block. Where does knob 0 go? Where does 1023 go?'],
      answer: 'The map says <b>0–1023 → 255–0</b>, which turns the range upside down. It should be <b>0–1023 → 0–255</b>. (Upside-down maps are useful too: a night light that gets brighter as the room gets darker.)',
    },
    challenges: ['Knob-controlled servo: map 0–1023 to 0–180 and move a servo on pin 3 (Stage 1A moving parts).', 'Knob piano: map the knob to 200–800 Hz and play it on a buzzer.', 'Light bar: three LEDs; one lights for a low number, two for middle, three for high.'],
    troubleshoot: ['Numbers jump about: check the middle leg goes to A0 and the outer legs to 5V and GND.', 'Bright only at one end: swap the two outer legs, or swap the map.', 'LED never dims: it must be on a ~ pin (9 is one).'],
  });
}

// ===== Module 2: moving parts ============================================================

// ---- Waving Cardboard Robot --------------------------------------------------------------
{
  const waveBlock = (fast) => define('wave %s times', ['times'],
    repeat(arg('times'), ard.servo(9, 45), ...(fast ? [] : [wait(0.3)]), ard.servo(9, 135), ...(fast ? [] : [wait(0.3)])), ard.servo(9, 90));
  const robot = [flag, ard.setup(2, 'input pull-up'), ard.servo(9, 90),
    forever(waitUntil(pressed(2)), say('Hello! Nice to meet you!'), call('wave %s times', { times: 3 }), say(''))];
  const highFive = [whenKey('h'), ard.servo(9, 180), say('High five!'), wait(1), ard.servo(9, 90), say('')];
  const p = project([robot, waveBlock(false), highFive]);
  write('waving-robot', 'project.sb3', p);
  write('waving-robot', 'fix-the-bug.sb3', project([robot, waveBlock(true), highFive]));
  card({
    number: 5, slug: 'waving-robot', kicker: 'Stage 1A · Moving parts', title: 'Waving Cardboard Robot', session: 'One session',
    objective: 'I can build a cardboard robot that waves when I shake its hand.',
    about: 'Build a robot from a cardboard box. Its arm is a servo; its “hand” hides a push button. Shake its hand (press the button) and it waves hello three times. Sense → think → act, in cardboard.',
    learn: ['A servo turns to an angle and holds it: 45° and 135° make a wave', 'Why every move needs a <b>wait</b>: a servo needs time to get there', 'A My Block <b>wave () times</b>: write the wave once, use it anywhere', 'Building: fix the servo with a rubber band or glue, the arm on the servo horn', 'Sense (button) → think (wait until) → act (servo)'],
    applied: 'Robot greeters in shops and airports, animatronic toys.',
    realLife: 'Waving toy cats in shop windows (they use a small motor too).',
    funFact: 'The first robot arm in a factory, in 1961, was called Unimate. It lifted hot metal parts, a dangerous job for people.',
    kit: ['Arduino Uno + USB cable', 'SG90 servo with a horn (arm)', '1 push button', 'Jumper wires', 'A small cardboard box, an ice-cream stick for the arm, glue or tape, markers'],
    wiring: [['Servo', 'brown / black', 'GND'], ['Servo', 'red', '5V'], ['Servo', 'orange / yellow', 'pin 9'], ['Button (in the hand)', 'one leg / diagonal leg', 'pin 2 / GND']],
    say: 'Hook: wave at your partner. Now do it like a robot: what exactly does your arm do, step by step? Write the steps.',
    steps: [common.first + ' Click the button card on the panel (that is shaking hands): the servo waves.', 'Find the <b>wave () times</b> My Block. Change 45 and 135: a big wave? a small shy wave?', 'Build: decorate the box, tape the servo inside a hole in its side, stick the ice-cream-stick arm to the horn. Put the button where its hand is.', 'Unplug USB, wire the servo and the button.', common.connect, 'Shake its hand! Press H for a high five.'],
    bug: {
      symptom: 'When you shake its hand, the arm only twitches a little instead of waving.',
      hints: ['Look inside the <b>wave () times</b> My Block.', 'How long does the servo have to get from 45° to 135°?'],
      answer: 'The <b>wait 0.3 seconds</b> blocks after each servo move are missing. The servo is told 45°, then 135° a millionth of a second later, so it never gets anywhere. Every move needs time.',
    },
    challenges: ['Make it wave faster when you press the button twice (two quick presses).', 'Add LED eyes that blink while it waves.', 'Give it a second arm (servo on pin 10) and make it clap.', 'Add the buzzer and make it say “beep-boop” with two tones.'],
    troubleshoot: ['Servo shakes or the board resets: the servo takes power; use a good USB port or a powered hub.', 'Arm slips: tighten the small screw in the horn, or use a hot-glue dot (teacher).', 'Waves without a handshake: pin 2 must be <b>input pull-up</b>, and the button\'s two wires on diagonal legs.'],
  });
}

// ---- Animatronic Face --------------------------------------------------------------------
{
  const faceBlock = (mouthPin) => define('face brows %s mouth %s eyes %s', ['brows', 'mouth', 'eyes'],
    ard.servo(9, arg('brows')), ard.servo(mouthPin, arg('mouth')), set('eye glow', arg('eyes')), ard.pwm(5, v('eye glow')), ard.pwm(6, v('eye glow')));
  const face = (brows, mouth, eyes) => call('face brows %s mouth %s eyes %s', { brows, mouth, eyes });
  // Alive: the eyes blink every 3 seconds, at whatever brightness the mood gave them.
  const start = [flag, ard.setup(5, 'red LED'), ard.setup(6, 'red LED'), face(90, 90, 60), say('Press 1 happy, 2 angry, 3 surprised, 4 sleepy'),
    forever(wait(3), ard.pwm(5, 0), ard.pwm(6, 0), wait(0.15), ard.pwm(5, v('eye glow')), ard.pwm(6, v('eye glow')))];
  const moods = (bugPin) => [
    [whenKey('1'), face(110, 140, 120), say('happy')],
    [whenKey('2'), bugPin === 9 ? call('angry') : face(50, 50, 255), say('angry')],
    [whenKey('3'), face(150, 170, 200), say('surprised')],
    [whenKey('4'), face(80, 90, 10), say('sleepy')],
  ];
  // The bug: the angry face sets the mouth with a block aimed at pin 9 (the brows).
  const angryBug = define('angry', [], ard.servo(9, 50), ard.servo(9, 50), set('eye glow', 255), ard.pwm(5, 255), ard.pwm(6, 255));
  const p = project([start, faceBlock(10), ...moods(null)], { hidden: ['eye glow'] });
  write('animatronic-face', 'project.sb3', p);
  write('animatronic-face', 'fix-the-bug.sb3', project([start, faceBlock(10), ...moods(9), angryBug], { hidden: ['eye glow'] }));
  card({
    number: 6, slug: 'animatronic-face', kicker: 'Stage 1A · Moving parts', title: 'Animatronic Face', session: 'One session',
    objective: 'I can make a cardboard face show feelings with two servos and two LED eyes.',
    about: 'Film studios and theme parks build “animatronic” faces: motors move the eyebrows and mouth to show feelings. Ours has a servo for the eyebrows, a servo for the mouth and two LED eyes. Each mood is just three numbers.',
    learn: ['Two servos on two pins, each with its own job', 'A feeling = a set of numbers (brows, mouth, eyes): this is how computers store expressions', 'A My Block with three inputs', 'Linkage: a paper strip from the servo arm lifts a cardboard eyebrow', 'Eyes that glow brighter with <b>analog write</b>, and blink by themselves every 3 seconds (a <b>forever</b> loop)'],
    applied: 'Animatronic characters in films and theme parks, social robots, expressive robot pets.',
    realLife: 'Robot toys and pets whose eyes change shape on a small screen to show they are happy or sleepy.',
    funFact: 'Your face has more than 40 muscles. Engineers who build robot faces study them to choose where to put each motor.',
    kit: ['Arduino Uno + USB cable', 'Breadboard', '2 × SG90 servos', '2 red LEDs + 2 × 220 Ω', 'Jumper wires', 'Card, paper strips, glue, split pins, markers'],
    wiring: [['Eyebrow servo', 'signal (orange)', 'pin 9'], ['Mouth servo', 'signal (orange)', 'pin 10'], ['Both servos', 'red / brown', '5V / GND'], ['Left eye LED', '+ → 220 Ω →', 'pin 5'], ['Right eye LED', '+ → 220 Ω →', 'pin 6']],
    say: 'Hook: make a happy face, then an angry face. What did your eyebrows do? Your mouth? Now describe it in numbers.',
    steps: [common.first + ' Press 1, 2, 3, 4 and watch the two servo dials and the eye LEDs.', 'Design a fifth mood (confused? excited?) on paper: brows ?, mouth ?, eyes ?. Add it on key 5.', 'Build the face: draw it on card, cut the eyebrow and the jaw, join them to the servo arms with paper strips (a lever).', 'Unplug USB, wire the two servos and the two eye LEDs.', common.connect, 'Act a short scene: your partner says a sentence, you press the mood that fits.'],
    bug: {
      symptom: 'When you press 2 (angry), the eyebrows jump but the mouth never moves.',
      hints: ['Find the script for key 2. Which My Block does it use?', 'Which pin is the mouth servo on? Which pins does that block use?'],
      answer: 'Key 2 calls an <b>angry</b> My Block that sends both servo moves to <b>pin 9</b> (the eyebrows). The second should be <b>pin 10</b>. Even better: use the <b>face brows () mouth () eyes ()</b> block like the other moods.',
    },
    challenges: ['Talking mouth: make the mouth open and close 5 times while the robot “says” something.', 'Random mood every 3 seconds (use <b>pick random</b>).', 'Combine with Colour Mixer: an RGB nose that turns red when angry.'],
    troubleshoot: ['Servos jitter or the board restarts: two servos need more power; use a powered USB hub or a 5 V supply for the servos (shared GND).', 'Eyes don\'t dim: pins 5 and 6 are ~ pins, so check the wiring. (With servos attached, pins 9 and 10 can\'t dim, which is why the eyes are on 5 and 6.)', 'A part moves the wrong way: turn the servo horn round on its shaft.'],
  });
}

// ---- Railway Crossing: a lever gate ------------------------------------------------------
{
  const flash = (times) => repeat(times, ard.write(5, 'HIGH'), ard.write(6, 'LOW'), ard.tone(8, 880), wait(0.3), ard.write(5, 'LOW'), ard.write(6, 'HIGH'), ard.noTone(8), wait(0.3));
  const crossing = (gateFirst) => {
    const lower = repeat(9, change('gate', -10), ard.servo(3, v('gate')), wait(0.08));
    const warn = flash(4);
    return [flag, ard.setup(2, 'input pull-up'), ard.setup(5, 'red LED'), ard.setup(6, 'red LED'), ard.setup(8, 'buzzer'), set('gate', 90), ard.servo(3, v('gate')),
      forever(
        waitUntil(pressed(2)), say('Train coming!'),
        ...(gateFirst ? [lower, warn] : [warn, lower]),
        flash(6), say(''),
        repeat(9, change('gate', 10), ard.servo(3, v('gate')), wait(0.08)),
        ard.write(5, 'LOW'), ard.write(6, 'LOW'))];
  };
  const p = project([crossing(false)], { variables: ['gate'] });
  write('railway-crossing', 'project.sb3', p);
  write('railway-crossing', 'fix-the-bug.sb3', project([crossing(true)], { variables: ['gate'] }));
  card({
    number: 7, slug: 'railway-crossing', kicker: 'Stage 1A · Moving parts', title: 'Railway Crossing Gate', session: 'One or two sessions',
    objective: 'I can build a level-crossing gate with a lever, flashing lights and a bell, in the safe order.',
    about: 'A train is coming! The sensor (a button the toy train presses) starts the warning: red lights flash in turn and the bell rings, <b>then</b> the gate arm comes down slowly. The arm is a <b>lever</b>: the servo pushes near the pivot, and the far end moves a long way.',
    learn: ['Levers: pivot (fulcrum), effort and load; a small move near the pivot = a big move at the end', 'Sequence and safety: warn first, then lower the gate', 'Moving a servo slowly: change the angle 10° at a time with a short wait', 'Alternate flashing: one LED on while the other is off', 'A variable (<b>gate</b>) that remembers where the arm is'],
    applied: 'Railway level crossings, toll gates, car-park barriers, cranes and see-saws (all levers).',
    realLife: 'The railway crossing gates on the road near Rangia station: bells first, then the boom comes down.',
    funFact: 'Archimedes said: “Give me a lever long enough and a place to stand, and I will move the Earth.”',
    kit: ['Arduino Uno + USB cable', 'Breadboard', 'SG90 servo', '2 red LEDs + 2 × 220 Ω', 'Passive buzzer', '1 push button (the train sensor)', 'Jumper wires', 'Ice-cream sticks, a split pin or pencil for the pivot, card, glue, a toy train or car'],
    wiring: [['Servo', 'signal (orange)', 'pin 3'], ['Servo', 'red / brown', '5V / GND'], ['Left light', '+ → 220 Ω →', 'pin 5'], ['Right light', '+ → 220 Ω →', 'pin 6'], ['Buzzer', '+ / −', 'pin 8 / GND'], ['Button', 'one leg / diagonal leg', 'pin 2 / GND']],
    say: 'Hook: play “level crossing”: one child is the gate, two are the lights, one is the bell. The train comes; act it out. What must happen first? Why?',
    steps: ['Draw the flowchart: train sensed → lights and bell → gate down → wait → gate up → lights off.', common.first + ' Click the button card (the train): watch the lights, listen for the bell, watch the servo dial come down.', 'Build the lever: the gate arm is a long ice-cream stick with a pivot near one end. A short card link joins the servo arm to the short end.', 'Measure: when the servo arm moves 1 cm, how far does the tip of the gate move? That is the lever\'s magic.', 'Unplug USB and wire everything.', common.connect, 'Run a toy train over the button.'],
    bug: {
      symptom: 'The gate comes down BEFORE the lights and the bell warn anyone. A car could be trapped under it!',
      hints: ['Follow the script after <b>wait until</b>: what happens first?', 'In real life, what must people see and hear before the gate moves?'],
      answer: 'The block that lowers the gate (the first <b>repeat 9</b> with change gate by -10) comes before the warning flashes. Swap them: <b>warn first, then lower</b>. Order is a safety rule, not just a style.',
    },
    challenges: ['A second button for the train leaving: the gate rises only when the train has passed.', 'Count the trains and print the count to the Serial Monitor.', 'Change the lever: put the servo link further from the pivot. Does the tip move more or less?'],
    troubleshoot: ['The gate arm is too heavy and the servo hums: make the arm lighter, or move the pivot so the arm balances.', 'Lights flash but no bell: a passive buzzer needs <b>play tone</b>; check + is on pin 8.', 'The servo is on pin 3 on purpose: with a servo attached, pins 9 and 10 can\'t dim.'],
  });
}

// ---- Weather Dial: the servo shows today's weather ---------------------------------------
{
  const dial = (cloudFirst) => {
    const rain = gt(op('blockmlWeather_now', {}, { MEASURE: 'rain (mm)' }), 0);
    const cloud = gt(op('blockmlWeather_now', {}, { MEASURE: 'cloud cover (%)' }), 50);
    const rainy = [ard.servo(9, 150), say('Rain: take an umbrella!')];
    const cloudy = [ard.servo(9, 90), say('Cloudy')];
    const sunny = [ard.servo(9, 30), say('Sunny')];
    const decide = cloudFirst ? ifElse(cloud, cloudy, [ifElse(rain, rainy, sunny)]) : ifElse(rain, rainy, [ifElse(cloud, cloudy, sunny)]);
    return [flag, ard.servo(9, 90),
      { op: 'sensing_askandwait', inputs: { QUESTION: 'Which town? (for example Rangia)' } },
      { op: 'blockmlWeather_getWeather', inputs: { PLACE: op('sensing_answer') } },
      ifElse(bool('blockmlWeather_hasWeather'),
        [decide, ard.print(join2('temperature ', op('blockmlWeather_now', {}, { MEASURE: 'temperature (°C)' })))],
        [say(op('blockmlWeather_problem'))])];
  };
  const test = [[whenKey('1'), ard.servo(9, 30), say('test: sunny')], [whenKey('2'), ard.servo(9, 90), say('test: cloudy')], [whenKey('3'), ard.servo(9, 150), say('test: rain')]];
  const make = (bug) => withExt(project([dial(bug), ...test]), 'blockmlWeather', 'weather.js');
  write('weather-dial', 'project.sb3', make(false));
  write('weather-dial', 'fix-the-bug.sb3', make(true));
  card({
    number: 8, slug: 'weather-dial', kicker: 'Stage 1A · Moving parts', title: 'Weather Dial', session: 'One session',
    objective: 'I can make a servo pointer show today\'s real weather, from the internet.',
    about: 'Make a dial from card: sunny on the left, cloudy in the middle, rain on the right. The laptop gets today\'s weather for your town from the internet; the servo points to the answer. The order of the questions matters: when it rains, it is cloudy too!',
    learn: ['A servo as a pointer: an angle stands for a meaning (30° sunny, 90° cloudy, 150° rain)', 'Real data from the internet: rain (mm) and cloud cover (%)', '<b>if / else</b> inside <b>if / else</b>: ask the most important question first', 'Testing with fake data: keys 1, 2, 3 move the dial without the internet', 'Data → decision → movement'],
    applied: 'Dashboards and gauges: car speedometers, fuel gauges, factory dials.',
    realLife: 'The fuel needle in a car or bike: a small motor points it to how much petrol is left.',
    funFact: 'Weather forecasts come from supercomputers that split the sky into millions of boxes and work out the weather in each one.',
    kit: ['Arduino Uno + USB cable', 'SG90 servo', 'Jumper wires', 'Card, a protractor, a straw or ice-cream stick for the pointer, markers', 'The internet (for the weather)'],
    wiring: [['Servo', 'brown / black', 'GND'], ['Servo', 'red', '5V'], ['Servo', 'orange / yellow', 'pin 9']],
    say: 'Hook: look out of the window. Sunny, cloudy or rain? Can it be cloudy and rainy at the same time? Can it rain with no clouds?',
    steps: ['Draw the dial with a protractor: mark 30° sunny, 90° cloudy, 150° rain.', common.first + ' Type your town (Rangia, Guwahati, Nalbari…). The servo dial points to today\'s weather.', 'Press 1, 2, 3 to test each position without waiting for the weather.', 'Unplug USB, wire the servo and fix the pointer to it, over your dial.', common.connect, 'Try towns far away: Cherrapunji, Delhi, London. Which one is raining?'],
    extraSections: LAPTOP_NOTE('weather (from the internet)'),
    bug: {
      symptom: 'On a rainy day the dial points to “cloudy”, never to rain.',
      hints: ['Which question does the program ask first: rain or clouds?', 'When it rains, how much of the sky is cloudy?'],
      answer: 'The program asks <b>cloud cover &gt; 50</b> first. On a rainy day the sky is cloudy too, so it stops at “cloudy” and never checks the rain. Ask about <b>rain first</b>, then clouds, then sunny.',
    },
    challenges: ['A temperature needle: map 10–40 °C to 0–180° on a second servo.', 'Light an RGB LED blue for rain, white for cloud, yellow for sun.', 'Check the weather again every 10 minutes (forever, wait 600).'],
    troubleshoot: ['“No internet” or a problem message: the weather needs the internet; keys 1–3 still test the dial.', 'Town not found: try a bigger town nearby, or check the spelling.', 'Pointer points the wrong way: turn the servo horn round on its shaft.'],
  });
}

// ===== Module 3: AI + robot ==============================================================

// ---- Smile Light ------------------------------------------------------------------------
{
  const smile = (scaled) => [flag, ard.setup(9, 'LED'), ard.setup(8, 'green LED'),
    { op: 'blockmlFace_setCamera', fields: { STATE: 'on' } },
    { op: 'blockmlFace_setTransparency', inputs: { VALUE: 50 } },
    forever(
      ifElse(gt(op('blockmlFace_numberOfFaces'), 0),
        [set('smile', op('blockmlFace_faceValue', { INDEX: 1 }, { PROPERTY: 'smile' })),
          ard.pwm(9, scaled ? mul(v('smile'), 2.55) : v('smile')),
          ifElse(gt(v('smile'), 80), [ard.write(8, 'HIGH'), say('What a smile!')], [ard.write(8, 'LOW'), say(join2('smile ', v('smile')))])],
        [ard.pwm(9, 0), ard.write(8, 'LOW'), say('Where are you?')]),
      wait(0.05))];
  const make = (scaled) => withExt(project([smile(scaled)], { variables: ['smile'] }), 'blockmlFace', 'face.js');
  write('smile-light', 'project.sb3', make(true));
  write('smile-light', 'fix-the-bug.sb3', make(false));
  card({
    number: 9, slug: 'smile-light', kicker: 'Stage 1A · AI + robot', title: 'Smile Light', session: 'One session',
    objective: 'I can connect an AI that sees my smile to a real lamp: the bigger the smile, the brighter the light.',
    about: 'The face AI from the Balloon Pop game measures your smile from 0 to 100. The Arduino\'s LED wants 0 to 255. A little maths joins them: <b>smile × 2.55</b>. Smile more than 80 and a green “well done” light comes on too. The AI senses, our code decides, the Arduino acts.',
    learn: ['AI as a sensor: the camera + face AI is the input, the LED is the output', 'Scaling numbers: 0–100 × 2.55 = 0–255', 'Two decisions from one number: brightness (how much) and the green light (yes/no above 80)', 'Checking there is a face before using its numbers', 'Where the work happens: AI on the laptop, light on the Arduino'],
    applied: 'Cameras that take the photo when everyone smiles, driver-alertness systems that watch the driver\'s face.',
    realLife: 'Phone cameras with “smile shot”: the photo is taken when the AI sees everyone smiling.',
    funFact: 'The face AI finds about 470 points on your face (eyes, lips, nose) many times a second, all on this laptop.',
    kit: ['Laptop with a webcam', 'Arduino Uno + USB cable', 'Breadboard', '1 LED (white or yellow) + 220 Ω', '1 green LED + 220 Ω', 'Jumper wires'],
    wiring: [['Lamp LED', 'long leg → 220 Ω →', 'pin 9'], ['Green LED', 'long leg → 220 Ω →', 'pin 8'], ['Both LEDs', 'short legs', 'GND']],
    say: 'Hook: give your partner a small smile, a medium one and a huge one. Guess each as a number out of 100. Now let the AI do it.',
    steps: [common.first + ' Allow the camera. Smile: watch the <b>smile</b> number and the lamp on the panel.', 'Find <b>smile × 2.55</b>. Why 2.55? (100 × 2.55 = 255, the brightest.)', 'Make the AI fail: cover your mouth, turn your head, dim the lights, show a photo of a smiling face.', 'Unplug USB and wire the two LEDs.', common.connect, 'Smile at the real lamp! Who in the class can light the green LED?'],
    extraSections: LAPTOP_NOTE('face AI (on the camera)'),
    bug: {
      symptom: 'Even with your biggest smile, the lamp only gets a little bright.',
      hints: ['What is the biggest smile number? What is the brightest number for the LED?', 'Find the <b>analog write</b> block: what goes in?'],
      answer: 'The lamp gets the smile number straight (0–100), but the LED needs 0–255, so 100 is only 40% bright. Use <b>smile × 2.55</b>.',
    },
    challenges: ['Mouth-open buzzer: say “Ohh!” and a buzzer plays (use <b>mouth open</b>).', 'Head-tilt servo: a servo copies your head tilt.', 'Sleepy alarm: if both eyes are closed for 2 seconds, sound the buzzer (a driver alert).'],
    troubleshoot: ['“Where are you?”: face the camera with light on your face, not behind you.', 'The lamp flickers: that is the AI changing its mind; it\'s normal. Add <b>wait 0.1</b>.', 'Nothing on the board: check Connect board; the face AI works without the board too.'],
  });
}

// ---- Voice Light Switch -----------------------------------------------------------------
{
  const voice = (clears) => {
    const heard = (w) => bool('blockmlVoice_heardWord', { WORD: w });
    const clear = clears ? [{ op: 'blockmlVoice_clearHeard' }] : [];
    return [flag, ard.setup(8, 'white LED'),
      { op: 'blockmlVoice_listenFor', inputs: { WORDS: 'on off blink' } },
      { op: 'blockmlVoice_startListening' },
      say('Loading the voice AI…'), waitUntil(bool('blockmlVoice_isReady')), say('Say: on, off or blink'),
      forever(
        ifThen(heard('on'), ard.write(8, 'HIGH'), say('Light on'), ...clear),
        ifThen(heard('off'), ard.write(8, 'LOW'), say('Light off'), ...clear),
        ifThen(heard('blink'), say('Blinking!'), repeat(5, ard.write(8, 'HIGH'), wait(0.2), ard.write(8, 'LOW'), wait(0.2)), ...clear),
        wait(0.05))];
  };
  const make = (clears) => withExt(project([voice(clears)]), 'blockmlVoice', 'voice.js');
  write('voice-light', 'project.sb3', make(true));
  write('voice-light', 'fix-the-bug.sb3', make(false));
  card({
    number: 10, slug: 'voice-light', kicker: 'Stage 1A · AI + robot', title: 'Voice Light Switch', session: 'One session',
    objective: 'I can switch a real light on and off with my voice, like a smart home.',
    about: 'The voice AI from the Maze Runner game turns your speech into words. Our code listens for only three words, <b>on</b>, <b>off</b> and <b>blink</b>, and the Arduino does what you say. This is how a smart speaker switches a smart bulb, but ours runs on the laptop, with no cloud.',
    learn: ['Speech-to-text: the AI only gives words; our code decides what they mean', 'A short word list makes the AI make fewer mistakes', '<b>clear what I heard</b>: forget a command once it is done', 'Smart home: voice → computer → switch', 'Testing: what if two people talk at once?'],
    applied: 'Smart speakers and smart bulbs, voice control in cars, accessibility for people who cannot reach a switch.',
    realLife: 'Saying “switch on the light” to a smart speaker in a home.',
    funFact: 'For people who cannot move their hands, voice-controlled switches are not a toy: they make a home usable.',
    kit: ['Laptop with a microphone', 'Arduino Uno + USB cable', 'Breadboard', '1 white LED + 220 Ω', 'Jumper wires'],
    wiring: [['White LED', 'long leg → 220 Ω →', 'pin 8'], ['White LED', 'short leg', 'GND']],
    say: 'Hook: who has seen a voice assistant? What does it do with your voice? Where do you think the words go?',
    steps: [common.first + ' Allow the microphone. The first time, the voice AI (40 MB) takes a moment to load.', 'Say “on”, “off”, “blink”. Watch the LED on the panel.', 'Find <b>listen only for words (on off blink)</b>. Why only three words?', 'Make it fail: whisper, shout, say “gone” or “long”, talk with music playing.', 'Unplug USB and wire the white LED.', common.connect, 'Control the real light with your voice.'],
    extraSections: LAPTOP_NOTE('voice AI (on the microphone)'),
    bug: {
      symptom: 'After you say “blink”, the light keeps blinking for ever and won\'t switch off.',
      hints: ['After a command is done, does the program forget what it heard?', 'Look for the block that clears what the AI heard.'],
      answer: 'The <b>clear what I heard</b> blocks are missing, so the program still “hears” blink every time round the forever loop. Add <b>clear what I heard</b> after each command.',
    },
    challenges: ['Add “party”: the RGB LED from Colour Mixer changes colour.', 'Add a fan: “fan on” runs a small motor (ask your teacher for a motor driver).', 'Make Sunny (the voice assistant from AI 8) answer “OK, light on” with its voice.'],
    troubleshoot: ['Nothing happens: allow the microphone in Chrome (the camera/mic icon in the address bar).', 'It hears the wrong word: speak clearly, one word, and keep the room quiet.', 'The light doesn\'t switch but the panel does: check Connect board.'],
  });
}

// ---- Hand-Up Flag ------------------------------------------------------------------------
{
  const flagUp = (upIsHigh) => {
    const wristY = op('blockmlHands_handPoint', { INDEX: 1 }, { AXIS: 'y', POINT: 'wrist' });
    const handUp = upIsHigh ? gt(v('hand y'), 0) : lt(v('hand y'), 0);
    return [flag, ard.servo(9, 10),
      { op: 'blockmlHands_setCamera', fields: { STATE: 'on' } },
      { op: 'blockmlHands_setTransparency', inputs: { VALUE: 60 } },
      { op: 'blockmlHands_setOverlay', fields: { MODE: 'points' } },
      forever(
        ifElse(gt(op('blockmlHands_numberOfHands'), 0),
          [set('hand y', wristY), ifElse(handUp, [ard.servo(9, 170), say('Flag up!')], [ard.servo(9, 10), say('Flag down')])],
          [say('Show me your hand')]),
        wait(0.1))];
  };
  const make = (ok) => withExt(project([flagUp(ok)], { variables: ['hand y'] }), 'blockmlHands', 'hands.js');
  write('hand-flag', 'project.sb3', make(true));
  write('hand-flag', 'fix-the-bug.sb3', make(false));
  card({
    number: 11, slug: 'hand-flag', kicker: 'Stage 1A · AI + robot', title: 'Hand-Up Flag', session: 'One session',
    objective: 'I can raise a real flag by raising my hand in front of the camera.',
    about: 'The hand AI from the Dino Jump game finds 21 points on your hand. We use just one: the <b>wrist</b>. When your wrist is in the top half of the camera picture, the servo raises a paper flag; lower your hand and the flag comes down.',
    learn: ['Hand tracking: 21 key points; the wrist\'s <b>y</b> says how high your hand is', 'Stage coordinates: y above 0 = top half, below 0 = bottom half', 'Only act when a hand is seen (<b>number of hands &gt; 0</b>)', 'Gesture control: the AI senses, the servo acts', 'Why the flag doesn\'t move when your hand leaves the picture'],
    applied: 'Touch-free controls in hospitals and kitchens, sign-language research, gesture control in games.',
    realLife: 'Taps and hand dryers that switch on when they sense a hand (they use simpler sensors, but the idea is the same).',
    funFact: 'The same hand AI can tell how many fingers you hold up, so this flag could count, too.',
    kit: ['Laptop with a webcam', 'Arduino Uno + USB cable', 'SG90 servo', 'Jumper wires', 'Paper flag on a straw or ice-cream stick'],
    wiring: [['Servo', 'brown / black', 'GND'], ['Servo', 'red', '5V'], ['Servo', 'orange / yellow', 'pin 9']],
    say: 'Hook: teacher says “hands up!” and “hands down!”. How would a computer know whose hand is up?',
    steps: [common.first + ' Allow the camera. Dots appear on your hand. Raise and lower it: watch <b>hand y</b> and the servo dial.', 'Where is the line between up and down? (y = 0, the middle of the picture.)', 'Make the AI fail: a fist, the back of your hand, a hand very close, two hands.', 'Unplug USB, wire the servo, tape the flag to its arm.', common.connect, 'Classroom game: the teacher asks yes/no questions; raise your hand for yes. Whose flag goes up?'],
    extraSections: LAPTOP_NOTE('hand AI (on the camera)'),
    bug: {
      symptom: 'The flag goes up when your hand is DOWN, and comes down when your hand is up.',
      hints: ['Watch <b>hand y</b>: is it bigger or smaller when your hand is up?', 'Which way does the comparison in the if point?'],
      answer: 'The if checks <b>hand y &lt; 0</b> (the bottom half). Hand up means y is <b>above</b> 0, so it should be <b>hand y &gt; 0</b>.',
    },
    challenges: ['Half-mast: three positions (hand high, middle, low → 170°, 90°, 10°).', 'Fingers count: the servo points to 1–5 on a card dial (use <b>fingers up</b>).', 'Combine with the railway crossing: a raised hand stops the train (gate down).'],
    troubleshoot: ['“Show me your hand”: keep your hand in the picture with light on it.', 'Flag shakes up and down: your wrist is near the middle line; hold it clearly up or down, or add a gap like the Obstacle Alarm (up above 20, down below -20).', 'Servo moves but jerks: add <b>wait 0.1</b> (it is there) or a little more.'],
  });
}

// ---- Pages -------------------------------------------------------------------------------
// ===== New projects (2026-12-24): each lesson is named after what children make ==========

// ---- Digital Dice: a button, pick random, six LEDs ---------------------------------------
{
  const LEDS = [3, 4, 5, 6, 7, 8];
  // My Block "show (number)": LED k lights when number ≥ k, so 4 lights the first four.
  const show = define('show %s', ['number'], ...LEDS.map((pin, i) => ifElse(lt(arg('number'), i + 1), [ard.write(pin, 'LOW')], [ard.write(pin, 'HIGH')])));
  const dice = (top) => [flag, ard.setup(2, 'input pull-up'), ...LEDS.map((pin) => ard.setup(pin, 'LED')), ard.setup(9, 'buzzer'), call('show %s', { number: 0 }), say('Press the button to roll!'),
    forever(
      waitUntil(pressed(2)), say('Rolling…'),
      repeat(12, call('show %s', { number: random(1, 6) }), ard.tone(9, 1200), wait(0.03), ard.noTone(9), wait(0.05)),
      set('dice', random(1, top)), call('show %s', { number: v('dice') }),
      ard.tone(9, 660), wait(0.2), ard.noTone(9), say(join2('You rolled ', v('dice'))),
      waitUntil(eq(ard.digitalRead(2), 1)))];
  write('digital-dice', 'project.sb3', project([dice(6), show], { variables: ['dice'] }));
  write('digital-dice', 'fix-the-bug.sb3', project([dice(5), show], { variables: ['dice'] }));
  card({
    number: 12, slug: 'digital-dice', kicker: 'Stage 1A · Inputs and outputs', title: 'Digital Dice', session: 'One session',
    objective: 'I can build an electronic dice: press the button and six LEDs roll a number from 1 to 6.',
    about: 'Lost the dice for a board game? Build one. Press the button: the lights flicker like a rolling dice, a tick sounds, and then 1 to 6 LEDs stay on. The board picks the number with <b>pick random</b>, the same block that makes games surprising. A My Block called <b>show</b> lights the right number of LEDs.',
    learn: ['<b>pick random 1 to 6</b>: the computer chooses, like a real dice', 'A My Block with an input: <b>show (4)</b> lights four LEDs', 'Comparing numbers: LED 3 lights when the number is <b>not less than 3</b>', 'A short animation (12 quick random numbers) makes it feel like rolling', 'Wait until the button is let go, so one press is one roll'],
    applied: 'Electronic games, lucky draws, random choices in apps and games.',
    realLife: 'Ludo and Snakes and Ladders apps roll a pretend dice with the same kind of random number.',
    funFact: 'A computer cannot really throw a dice. It uses a clever sum, changed by the time you press, to make numbers that look random.',
    kit: ['Arduino Uno + USB cable', 'Breadboard', '6 LEDs + 6 × 220 Ω', 'Push button', 'Buzzer', 'Jumper wires'],
    wiring: [['LEDs 1 to 6', 'long leg → 220 Ω →', 'pins 3, 4, 5, 6, 7, 8'], ['All LEDs', 'short legs', 'GND'], ['Button', 'one leg / other leg', 'pin 2 / GND'], ['Buzzer', '+ / −', 'pin 9 / GND']],
    say: 'Hook: roll a real dice ten times and write the numbers. Can you guess the next one? A good dice is fair and surprising. Can a computer be both?',
    steps: [common.first + ' Click the button on the virtual board (or press it on the panel). Roll 20 times and tally how often each number comes.', 'Find the <b>show</b> My Block. Why does LED 3 check “number &lt; 3”?', 'Unplug USB. Wire the six LEDs in a row, then the button and the buzzer.', common.connect, 'Play a quick race game with a partner: first to 20 points with your dice.'],
    bug: {
      symptom: 'You roll and roll, but the dice never shows 6.',
      hints: ['Which block chooses the number?', 'What are the two numbers inside it?'],
      answer: 'The roll uses <b>pick random 1 to 5</b>. A dice has six faces: it should be <b>pick random 1 to 6</b>.',
    },
    challenges: ['A two-player dice: the first press is player 1, the next is player 2, and the bigger number lights a green LED.', 'A cheating dice that rolls 6 more often. How would you make it? Is that fair?', 'Count how many times each number came in 60 rolls. Are they about 10 each?'],
    troubleshoot: ['One LED never lights: check its long leg and its pin; swap it with a working LED to test.', 'One press rolls twice: the program must wait until the button is let go (it does; check the button is on pin 2 and GND).', 'All LEDs are dim: each LED needs its own 220 Ω resistor.'],
  });
}

// ---- Robot Claw: two servos pick things up ------------------------------------------------
{
  const pick = define('pick up', [],
    say('Picking up…'),
    set('claw', 120), ard.servo(10, v('claw')), wait(0.5),
    repeat(6, change('arm', -10), ard.servo(9, v('arm')), wait(0.1)),
    set('claw', 40), ard.servo(10, v('claw')), wait(0.5),
    repeat(6, change('arm', 10), ard.servo(9, v('arm')), wait(0.1)), say('Got it!'));
  const setupClaw = [flag, set('arm', 120), set('claw', 40), ard.servo(9, v('arm')), ard.servo(10, v('claw')), say('↑ ↓ arm, O open, C close, P pick up')];
  const armKey = (key, by, limitOk) => [whenKey(key), ifThen(limitOk, change('arm', by), ard.servo(9, v('arm')))];
  const clawKeys = (open, close) => [[whenKey('o'), set('claw', open), ard.servo(10, v('claw'))], [whenKey('c'), set('claw', close), ard.servo(10, v('claw'))]];
  const scripts = (open, close) => [setupClaw, armKey('up arrow', 10, lt(v('arm'), 180)), armKey('down arrow', -10, gt(v('arm'), 60)), ...clawKeys(open, close), [whenKey('p'), call('pick up')], pick];
  write('robot-claw', 'project.sb3', project(scripts(120, 40), { variables: ['arm', 'claw'] }));
  write('robot-claw', 'fix-the-bug.sb3', project(scripts(40, 120), { variables: ['arm', 'claw'] }));
  card({
    number: 13, slug: 'robot-claw', kicker: 'Stage 1A · Moving parts', title: 'Robot Claw', session: 'One or two sessions',
    objective: 'I can build a cardboard robot claw with two servos and make it pick up a paper ball.',
    about: 'Factory robots pick things up with a <b>gripper</b>: one motor lifts the arm, another opens and closes the claw. Yours is cardboard and two servos. Drive it with the keys, then press P and a My Block does the whole pick-up by itself: open, lower, grab, lift.',
    learn: ['Two servos, two jobs: the <b>arm</b> (up and down) and the <b>claw</b> (open and close)', 'A variable remembers each angle, so a key can change it a little', 'Limits: the arm never goes below 60° or above 180°, so it cannot crash', 'A My Block for a whole job: <b>pick up</b>', 'Moving slowly (10° at a time) so the claw does not drop things'],
    applied: 'Factory robot arms, warehouse pickers, claw machines in game arcades, robots that defuse bombs.',
    realLife: 'Car factories use robot arms with grippers to lift doors and windscreens into place.',
    funFact: 'Some robot grippers are soft like a balloon so they can pick up an egg or a strawberry without breaking it.',
    kit: ['Arduino Uno + USB cable', '2 × SG90 servos', 'Jumper wires', 'Cardboard, ice-cream sticks, rubber bands, glue, a paper ball'],
    wiring: [['Arm servo', 'signal (orange)', 'pin 9'], ['Claw servo', 'signal (orange)', 'pin 10'], ['Both servos', 'red / brown', '5V / GND']],
    say: 'Hook: pick up a pencil with two fingers, very slowly. Say each move out loud: open, lower, close, lift. That list is the program.',
    steps: [common.first + ' Use the arrow keys and O and C, then press P. Watch the two servo dials.', 'Find the <b>pick up</b> My Block. Read it as four steps. Which step lowers the arm?', 'Build the claw: two ice-cream-stick fingers, one fixed, one glued to the claw servo horn. Fix the claw servo on the end of a card arm; the arm is on the arm servo.', 'Unplug USB and wire the two servos.', common.connect, 'Claw challenge: how many paper balls can you move into a cup in 1 minute?'],
    bug: {
      symptom: 'You press O to open the claw, and it closes. C opens it.',
      hints: ['Find the scripts for keys O and C.', 'Which angle is open (120) and which is closed (40)?'],
      answer: 'The two angles are swapped: O sets the claw to 40 (closed) and C to 120 (open). O should set <b>120</b>, C <b>40</b>.',
    },
    challenges: ['Add a third servo that turns the whole arm left and right (a base).', 'A <b>put down</b> My Block that lowers the arm and opens the claw.', 'Make the claw squeeze gently: close to 60 for soft things, 40 for hard ones.'],
    troubleshoot: ['The claw cannot hold the ball: add rubber bands to the fingers for grip.', 'The board restarts when both servos move: power the servos from a 5 V supply (shared GND).', 'The arm moves the wrong way: turn the servo horn round on its shaft.'],
  });
}

// ---- Mimic Face: the face AI moves the animatronic face -----------------------------------
{
  const mimic = (mouthFrom) => [flag, ard.setup(5, 'red LED'), ard.setup(6, 'red LED'), face.camera(), face.transparency(50),
    forever(
      ifElse(gt(face.count(), 0),
        [set('mouth', face.value(mouthFrom)), set('tilt', face.value('head tilt')),
          ard.servo(10, mul(v('mouth'), 0.9)),
          ard.servo(9, add(90, mul(v('tilt'), 2))),
          ifElse(gt(face.value('left eye open'), 30), [ard.write(5, 'HIGH')], [ard.write(5, 'LOW')]),
          ifElse(gt(face.value('right eye open'), 30), [ard.write(6, 'HIGH')], [ard.write(6, 'LOW')]),
          say('')],
        [ard.servo(10, 0), ard.servo(9, 90), ard.write(5, 'LOW'), ard.write(6, 'LOW'), say('Where are you?')]),
      wait(0.05))];
  const make = (mouthFrom) => withExt(project([mimic(mouthFrom)], { variables: ['mouth', 'tilt'] }), 'blockmlFace', 'face.js');
  write('mimic-face', 'project.sb3', make('mouth open'));
  write('mimic-face', 'fix-the-bug.sb3', make('smile'));
  card({
    number: 14, slug: 'mimic-face', kicker: 'Stage 1A · AI + robot', title: 'Mimic Face', session: 'One session',
    objective: 'I can make a cardboard face copy my face: it opens its mouth, tilts its brows and blinks when I do.',
    about: 'The Animatronic Face showed moods when you pressed keys. Now the face AI watches <b>you</b>. When you open your mouth, the robot opens its mouth. Tilt your head and its eyebrows tilt. Close your eyes and its LED eyes go dark. The AI gives numbers; a little maths turns each number into an angle.',
    learn: ['Three numbers from the face AI: <b>mouth open</b> (0–100), <b>head tilt</b> (degrees) and <b>eye open</b> (0–100)', 'Scaling: mouth open × 0.9 gives 0–90°; 90 + tilt × 2 tilts the brows', 'A decision for each eye: open more than 30 → LED on', 'A safe default: no face → mouth shut, brows straight, eyes off', 'The camera is a mirror: your left eye may be on the robot\'s right'],
    applied: 'Puppets and film characters moved by an actor\'s face, video-call avatars, robots that copy people to learn.',
    realLife: 'Video apps that put a cartoon mask on your face move the mask\'s mouth and eyes from the same kind of face points.',
    funFact: 'Film studios glue dots on actors\' faces and film them; computers turn the dots into a dragon\'s or an alien\'s face.',
    kit: ['Laptop with a webcam', 'The Animatronic Face (Chapter 15): Arduino Uno, 2 servos, 2 red LEDs + 2 × 220 Ω', 'Jumper wires'],
    wiring: [['Eyebrow servo', 'signal (orange)', 'pin 9'], ['Mouth servo', 'signal (orange)', 'pin 10'], ['Left eye LED', '+ → 220 Ω →', 'pin 5'], ['Right eye LED', '+ → 220 Ω →', 'pin 6']],
    say: 'Hook: play the mirror game with a partner. One leads slowly, the other copies. Hard to copy fast moves? Robots find it hard too.',
    steps: [common.first + ' Allow the camera. Open your mouth, tilt your head, close one eye: watch the servo dials and the eye LEDs.', 'Find <b>mouth × 0.9</b>. What angle does a wide-open mouth (100) give?', 'Make the AI fail: hand over your mouth, turn sideways, dim the light.', 'Plug in the Animatronic Face (same wiring as Chapter 15).', common.connect, 'Mirror show: say a sentence slowly and let the robot “talk” with you.'],
    extraSections: LAPTOP_NOTE('face AI (on the camera)'),
    bug: {
      symptom: 'The robot opens its mouth when you smile, not when you open your mouth.',
      hints: ['Which face number goes into the <b>mouth</b> variable?', 'Look at the menu in the first <b>set</b> block.'],
      answer: 'The mouth reads <b>smile</b>, not <b>mouth open</b>. Change the menu to <b>mouth open</b>.',
    },
    challenges: ['Swap the eyes so they match like a mirror: your left eye → the robot\'s left eye.', 'Smile → a green nose LED glows brighter (smile × 2.55, as in Smile Light).', 'Make the movements smoother: add 0.1 seconds of wait, or move only when the number changes by more than 5.'],
    troubleshoot: ['“Where are you?”: face the camera with light on your face.', 'The servos shake: the AI numbers jump a little; this is normal. Try a bigger wait.', 'Eyes never turn off: blink slowly and fully; the AI needs to see the eye closed.'],
  });
}

for (const c of cards) write(c.slug, 'index.html', roboticsPage(c));

// ---- Start: Thinking Like a Robot (unplugged, two sessions) ------------------------------
const box = (x, y, w, h, text, fill = '#e8f0fc') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="#0b3d91" stroke-width="2"/><text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle">${text}</text>`;
const arrowLine = (pts) => `<polyline points="${pts}" fill="none" stroke="#0b3d91" stroke-width="2" marker-end="url(#ah)"/>`;
const nightLampFlowchart = `<svg viewBox="0 0 380 360" width="380" style="max-width:100%;font:14px Nunito,sans-serif" role="img" aria-label="Flowchart of a night lamp">
<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#0b3d91"/></marker></defs>
<ellipse cx="190" cy="26" rx="55" ry="20" fill="#fde68a" stroke="#0b3d91" stroke-width="2"/><text x="190" y="31" text-anchor="middle">Start</text>
${arrowLine('190,46 190,70')}
${box(110, 72, 160, 40, 'Read the light sensor')}
${arrowLine('190,112 190,138')}
<polygon points="190,140 270,180 190,220 110,180" fill="#fff7ed" stroke="#0b3d91" stroke-width="2"/><text x="190" y="185" text-anchor="middle">Is it dark?</text>
${arrowLine('110,180 85,180 85,246')}<text x="94" y="172" text-anchor="middle" font-weight="700">yes</text>
${arrowLine('270,180 295,180 295,246')}<text x="286" y="172" text-anchor="middle" font-weight="700">no</text>
${box(30, 248, 110, 40, 'Light ON', '#dcfce7')}
${box(240, 248, 110, 40, 'Light OFF', '#f1f5f9')}
<polyline points="85,288 85,318" fill="none" stroke="#0b3d91" stroke-width="2"/><polyline points="295,288 295,318 12,318 12,92" fill="none" stroke="#0b3d91" stroke-width="2"/>
${arrowLine('12,92 108,92')}
<text x="150" y="342" text-anchor="middle" font-style="italic">and again, for ever (a loop)</text>
</svg>`;
const shapes = `<table><tr><th>Shape</th><th>Means</th><th>Example</th></tr>
<tr><td>Oval</td><td>Start or end</td><td>Start</td></tr>
<tr><td>Rectangle</td><td>Do something (an action)</td><td>Light ON</td></tr>
<tr><td>Diamond</td><td>A question with yes / no (a decision)</td><td>Is it dark?</td></tr>
<tr><td>Arrow</td><td>What comes next</td><td>→</td></tr></table>`;
const cardStyle = 'display:inline-flex;align-items:center;justify-content:center;vertical-align:top;box-sizing:border-box;width:160px;height:76px;margin:4px;padding:8px;border:2px dashed #0b3d91;border-radius:10px;text-align:center;font-weight:800;font-size:17px';
const commandCards = ['⬆️ FORWARD 1 step', '↪️ TURN LEFT', '↩️ TURN RIGHT', '✋ PICK UP', '👐 PUT DOWN', '🔁 REPEAT ___ times', '❓ IF wall in front', '⏹️ STOP']
  .map((t) => `<span style="${cardStyle}">${t}</span>`).join('');
const thinking = {
  slug: 'thinking-like-a-robot', kicker: 'Stage 1A · Start (unplugged)', title: 'Thinking Like a Robot',
  objective: 'I can explain how a robot senses, thinks and acts, and write exact steps and a flowchart that a robot could follow.',
  about: 'Before we touch a computer, we become robots. A robot <b>senses</b> the world (eyes → cameras and sensors), <b>thinks</b> (brain → a program on a board such as the Arduino) and <b>acts</b> (hands and legs → motors, lights and buzzers). A robot does <b>exactly</b> what its program says, nothing more. In two sessions you will play robot and programmer, find bugs in instructions, and draw your first flowchart: the plan for a night lamp you will build later this year.',
  learn: ['<b>Sense → think → act</b>: the three parts of every robot', 'An <b>algorithm</b>: exact steps in the right order', 'A <b>bug</b>: a mistake in the steps; <b>debugging</b>: finding and fixing it', '<b>Repeat</b> (a loop) and <b>if</b> (a decision)', 'A <b>flowchart</b>: start/end, action, question, arrows'],
  applied: 'Every program is planned like this first: engineers draw flowcharts for lifts, traffic lights, washing machines and robots.',
  realLife: 'An automatic door senses you (a sensor), thinks (“is someone there?”) and acts (a motor opens it).',
  funFact: 'The word “robot” comes from the Czech word <i>robota</i>, meaning hard work. It was first used in a play in 1920.',
  kit: ['Chalk or masking tape to draw a 5 × 5 grid of big squares on the floor (or use the floor tiles)', 'A school bag or a soft toy as the “treasure”', 'Command cards (print the page below and cut them out), a few per group', 'Paper and pencils for flowcharts', 'Optional: pictures of a fan, an automatic door, a robot vacuum, a calculator, a street light, a remote-control car'],
  sessions: [
    {
      title: 'Session 1: sense, think, act',
      say: 'Hook: is a ceiling fan a robot? An automatic door? A robot vacuum? Vote with thumbs up or down, then let\'s find out what makes something a robot.',
      steps: [
        '<b>Our body is a robot.</b> Point to the parts you use to <b>sense</b> (eyes, ears, skin), to <b>think</b> (brain) and to <b>act</b> (hands, legs, voice). Robots have the same three parts: sensors, a controller board, and motors, lights or buzzers.',
        '<b>Robot or not?</b> For each picture, ask: does it sense? Does it think (decide by itself)? Does it act? A fan only acts when you press the switch, so it is a machine. An automatic door senses, decides and acts, so it is a simple robot. Sort the pictures into two groups.',
        '<b>The human robot game.</b> Draw a 5 × 5 grid on the floor. One child is the robot, standing in a corner. Put the treasure in another square. The robot\'s eyes stay open (safety!) but it only does what the command cards say, exactly, one card at a time.',
        'In groups of three: a <b>programmer</b> lays down command cards in a line, the <b>robot</b> follows them, and a <b>checker</b> watches. Did the robot reach the treasure and pick it up? If not, there is a <b>bug</b>: find the card that is wrong and fix it. That is <b>debugging</b>.',
        'Rule for robots: if a step is not on a card, the robot does not do it. “Go to the bag” is not allowed: robots need exact steps. Swap jobs so everyone is the robot once.',
        'Shorter program: lay down FORWARD 1 four times in a row. Can one card do the same? Use <b>REPEAT 4 times</b> with FORWARD 1 inside it. That is a <b>loop</b>.',
        'Add a <b>sensor</b>: the robot holds one hand out in front. Put a chair in the way. New card: <b>IF wall in front → TURN RIGHT</b>. The robot now decides by itself. That is how a robot vacuum avoids your sofa.',
        'Exit question: name one thing a robot can sense, one way it can think, and one way it can act.',
      ],
    },
    {
      title: 'Session 2: algorithms and flowcharts',
      say: 'Hook: tell your partner how to brush their teeth, step by step. Your partner must do exactly what you say, in the air. Did you forget to put toothpaste on, or to open the tap?',
      steps: [
        '<b>An algorithm is a list of exact steps in the right order.</b> Write the algorithm for making a glass of lemonade (or a cup of tea) in 6 to 8 steps.',
        '<b>Spot the bug:</b> swap your list with another group. They read it aloud, step by step, and act it out. If the steps are in the wrong order (stir before adding sugar?) or a step is missing, it is a bug. Fix it together.',
        '<b>Flowchart shapes:</b> learn the four shapes in the table below. An oval starts and ends; a rectangle does something; a diamond asks a yes / no question; arrows show what comes next.',
        'Together on the board, draw the flowchart for <b>crossing the road</b>: Start → Look both ways → is a vehicle coming? Yes → wait, and go back to looking. No → cross → End.',
        'Now look at the <b>night lamp</b> flowchart below. Follow it with your finger: read the sensor, ask “is it dark?”, switch the light on or off, and go back to the top. It never ends: robots repeat their program for ever. You will build this lamp with a real light sensor in the Night Lamp lesson.',
        'Your turn, in pairs: draw the flowchart for an <b>automatic door</b> (sense: is someone near? act: open, wait, close) or a <b>doorbell</b> (sense: is the button pressed? act: ring). Use the four shapes.',
        'Show your flowchart to another pair. They “run” it with their finger. Does it work for both answers, yes and no? Does it go back to the start?',
        'Exit ticket: which part of your flowchart is the <b>sense</b>, the <b>think</b> and the <b>act</b>? Write S, T and A next to the shapes.',
      ],
    },
  ],
  extraSections: `<section><h2>Flowchart shapes</h2>${shapes}</section>
<section><h2>Flowchart: a night lamp</h2><p>The sensor is the <b>sense</b>, the diamond is the <b>think</b>, the light is the <b>act</b>, and the long arrow back to the top is the <b>loop</b>.</p>${nightLampFlowchart}</section>
<section><h2>Command cards (print and cut out)</h2><p class="small">Print 3 copies per group. Leave the blank in REPEAT for the programmer to write a number.</p><div>${commandCards}</div></section>`,
  challenges: ['Make the shortest program that gets the robot to the treasure and back to the start.', 'Write a program with a bug in it on purpose. Can another group find it?', 'Draw a flowchart for a smart dustbin: hand near → open the lid, wait, close.', 'Invent a new command card your robot needs. What would it sense or do?'],
  misconceptions: [
    ['A robot must look like a person.', 'Most robots are boxes with sensors and motors: doors, vacuums, factory arms, cars.'],
    ['The robot will understand what I mean.', 'It does exactly what the steps say. “Go to the bag” means nothing to it; FORWARD 1, TURN LEFT does.'],
    ['A flowchart ends when the job is done once.', 'Robots usually loop for ever: the night lamp checks the light again and again.'],
    ['A bug means I am bad at coding.', 'Every programmer writes bugs. Finding them (debugging) is a normal, important skill.'],
  ],
  footer: 'Part of CODE AI Level 1, Stage 1A, built with BlockML Studio. <a href="../">Stage 1A robotics</a> · <a href="../../">All lessons</a>',
};
write(thinking.slug, 'index.html', unpluggedPage(thinking));

// The two games made for Level 1 (Class 5 already has Maze Runner and Balloon Pop).
const games = stage1aGames(BASE);
for (const { card: c, files } of games) {
  for (const [file, p] of Object.entries(files)) write(c.slug, file, p);
  // These pages are one folder deeper than the /lessons/ games the template was made for.
  write(c.slug, 'index.html', lessonPage(c).replace("'../../editor?project_url='", "'../../../editor?project_url='").replace('<a href="../">All lessons</a>', '<a href="../">Stage 1A</a> · <a href="../../">All lessons</a>'));
}

// The three AI projects made for Level 1 (Class 5 already has the ones they replace).
const ai = stage1aAI(BASE);
for (const { card: c, files } of ai) {
  for (const [file, p] of Object.entries(files)) write(c.slug, file, p);
  write(c.slug, 'index.html', aiSessionPage(c).replace('<a href="../">AI sessions</a>', '<a href="../">Stage 1A</a>'));
}

// The Stage 1A robotics strand in teaching order, with the Fundamental Robotics lessons it reuses.
const reuse = (slug, kicker, title, objective) => ({ href: `../robotics/${slug}/`, kicker, title, objective });
const by = (slug) => cards.find((c) => c.slug === slug);
const strand = [
  { slug: thinking.slug, kicker: 'Stage 1A · Start (unplugged, 2 sessions)', title: thinking.title, objective: thinking.objective },
  by('sos-lamp'), by('crossroads'), by('quiz-buzzer'), by('digital-dice'), by('colour-mixer'), by('siren-machine'), by('treasure-alarm'), by('knob-dimmer'),
  reuse('r4-servo', 'Stage 1A · Moving parts · from Fundamental Robotics', 'Servo Motor', 'Control precise motor movement between 0–180°.'),
  by('robot-claw'), by('waving-robot'), by('animatronic-face'), by('railway-crossing'), by('weather-dial'),
  by('smile-light'), by('voice-light'), by('mimic-face'), by('hand-flag'),
];
const intro = `<section><h2>Stage 1A games</h2><p>Before the circuits: two games, each with an AI version and a bug to fix.</p><ul>
${games.map(({ card: c }) => `<li><a href="${c.slug}/"><b>${c.title}</b></a>: ${c.objective}</li>`).join('\n')}</ul></section>
<section><h2>Stage 1A AI</h2><ul>
${ai.map(({ card: c }) => `<li><a href="${c.slug}/"><b>${c.title}</b></a>: ${c.objective}</li>`).join('\n')}</ul></section>
<section><h2>Stage 1A robotics: a start and three modules</h2><ul>
<li><b>Start: Thinking Like a Robot</b> (2 sessions, unplugged): sense, think and act; exact steps, bugs, loops and flowcharts, with no computer.</li>
<li><b>Inputs and outputs</b>: an SOS lamp, a crossroads, a quiz buzzer, a digital dice, colours, a siren, a treasure alarm and a knob. New to circuits? Warm up with <a href="../robotics/r1-led-blink/">LED Blinking</a>, the <a href="../robotics/r2-traffic-light/">Traffic Light</a>, the <a href="push-button/">Push Button</a>, the <a href="buzzer-piano/">Buzzer Piano</a> or the <a href="../robotics/r7-street-light/">Night Lamp</a>.</li>
<li><b>Moving parts</b> (6 sessions): servos and cardboard mechanisms: a robot claw, a waving robot, a face with feelings, a lever gate, a weather dial.</li>
<li><b>AI + robot</b> (5 sessions): the AI from the games controls real parts: a smile, a voice, a face the robot copies and a raised hand. The last session is your own AI robot: plan, build, test, show.</li></ul>
<p class="small">No board? Every project runs on the virtual board in the Arduino panel. With a board: Arduino Uno on USB, Chrome or Edge, <b>Connect Arduino board</b> (the first time: <b>Prepare board</b>). Safety: unplug USB before changing wires; every LED gets a 220 Ω resistor.</p></section>`;
fs.writeFileSync(path.join(OUT, 'index.html'), roboticsIndexPage(strand, intro, {
  title: 'Stage 1A robotics', kicker: 'BlockML Studio · CODE AI Level 1 (Explorer) · Stage 1A (Class 5)', h1: 'Stage 1A robotics: my first circuits',
  objective: '“My robot can sense, think and act.” Lights, buttons, colours, music, knobs, servos, cardboard mechanisms, and AI that controls real parts.',
}));
console.log('stage-1a: index.html');

saveAnswers({ id: 'stage-1a', name: 'Stage 1A robotics (Level 1)', order: 2.5 }, [...games.map((g) => g.card), ...ai.map((a) => a.card), ...cards], (c) => `/lessons/stage-1a/${c.slug}/`);
