// The Stage 1A first-circuit projects made for Level 1 (Explorer 1A, chapters 11 to 13): SOS Lamp,
// Crossroads, Quiz Buzzer, Siren Machine and Treasure Alarm. They take the place of Blink, Traffic
// Light, Push Button, Buzzer Piano and Street Light in the Level 1 course, because the Class 5 course
// already has a blinking light, one traffic light, a doorbell, buzzer tunes and a night lamp. (The old
// lessons stay where they are.) Used by build-stage1a.mjs.
import { v } from './sb3.mjs';
import { flag, forever, ifThen, ifElse, set, change, say, wait, eq, gt, and } from './blocks.mjs';
import { ard, repeat, arduinoProject } from './arduino-blocks.mjs';

const pressed = (pin) => eq(ard.digitalRead(pin), 0);
const KICKER = 'Stage 1A · Inputs and outputs';
const FIRST = 'Open the project. With no board connected, it runs on the <b>virtual board</b> (the Arduino panel): press the green flag and watch.';
const CONNECT = 'Plug in the Arduino Uno and press <b>Connect Arduino board</b> (in the Arduino blocks). The first time on a board, press <b>Prepare board</b> when Studio asks (about 3 seconds).';
const SAVE = 'Press <b>Save to board</b>, unplug the laptop and use a USB power bank: it works on its own.';

// ===== SOS Lamp: Morse code with repeats ======================================================
// dash: how long a long flash is; the bug makes it as short as a dot, so SOS reads SSS.
const flash = (seconds) => repeat(3, ard.write(8, 'HIGH'), wait(seconds), ard.write(8, 'LOW'), wait(0.2));
const sos = (dash) => [flag, ard.setup(8, 'LED'), forever(flash(0.2), wait(0.4), flash(dash), wait(0.4), flash(0.2), wait(2))];
const sosCard = {
  slug: 'sos-lamp', title: 'SOS Lamp', objective: 'My lamp can send a message: short and long flashes that anybody in the world can read.',
  about: 'Before phones, ships sent messages with lamps. Short flash = dot, long flash = dash. <b>SOS</b> is three short, three long, three short: a call for help. The program uses <b>repeat</b> three times, so it is short, and exact timing, so it can be read.',
  learn: ['<b>digital write</b> HIGH and LOW: a pin on and off', '<b>repeat</b> inside <b>forever</b>: 3 flashes without copying blocks', 'Timing carries the meaning: a dash is 3 times as long as a dot', 'A code: the sender and the reader must know the same rules'],
  applied: 'Ship lamps, aircraft beacons, torches with an SOS mode.', realLife: 'Many torches and phones have an SOS setting that flashes exactly this pattern.',
  funFact: 'SOS was chosen in 1906 because its pattern is easy to recognise, not because the letters stand for words.',
  kit: ['Arduino Uno + USB cable', 'Breadboard', '1 LED + 220 Ω resistor', 'Jumper wires'], wiring: [['LED', 'long leg (+) → 220 Ω →', 'pin 8'], ['LED', 'short leg (−)', 'GND']],
  say: 'Hook: you are on an island with one torch and no phone. How do you say “help”?',
  steps: [FIRST + ' Read the flashes out loud: “dot dot dot, dash dash dash, dot dot dot”.', 'Find the three <b>repeat</b> blocks. Which one makes the O?', 'Unplug USB. Wire the LED and its resistor.', CONNECT, 'Change the pattern to your own initial. The Morse table is in the book.', SAVE],
  bug: { symptom: 'The lamp should say SOS, but a sailor reads “S S S”.', hints: ['Listen with your eyes: are the middle three flashes longer?', 'Compare the waits inside the three repeats.'], answer: 'The middle repeat waits 0.2 seconds with the light on, the same as a dot. A dash needs <b>wait 0.6</b>.' },
  challenges: ['Send HI: 4 dots, then 2 dots.', 'Add a buzzer on pin 6 that beeps with every flash.', 'Send a secret word to a friend across the room. Did they read it?'],
  troubleshoot: ['No light: turn the LED round (long leg to the resistor), and check pin 8.', 'You can not tell dots from dashes: make both twice as long.'],
};

// ===== Crossroads: two traffic lights that must never both be green =============================
const A = { green: 8, yellow: 9, red: 10 }, B = { green: 5, yellow: 6, red: 7 };
const road = (r, forgetGreen) => [ard.write(r.red, 'LOW'), ard.write(r.green, 'HIGH'), wait(4), ...(forgetGreen ? [] : [ard.write(r.green, 'LOW')]), ard.write(r.yellow, 'HIGH'), wait(1), ard.write(r.yellow, 'LOW'), ard.write(r.red, 'HIGH'), wait(1)];
const crossroads = (bug) => [flag, ...[A, B].flatMap((r) => [ard.setup(r.green, 'green LED'), ard.setup(r.yellow, 'yellow LED'), ard.setup(r.red, 'red LED')]), ard.write(A.red, 'HIGH'), ard.write(B.red, 'HIGH'), wait(1), forever(...road(A, bug), ...road(B, false))];
const crossCard = {
  slug: 'crossroads', title: 'Crossroads', objective: 'My two traffic lights work as a team, and they are never both green.',
  about: 'One traffic light is easy. At a crossroads there are two, and they must agree: when road A has green, road B must have red. The program keeps one <b>safety rule</b>: never two greens. After each yellow, both roads are red for a second, so the crossing can empty.',
  learn: ['Six outputs in one program', 'Plan with a <b>state table</b> before coding', 'A <b>safety rule</b> that must be true at every moment', 'Every light that goes on must go off again'],
  applied: 'Road junctions, railway signals, lifts, factory machines that share a space.', realLife: 'Stand safely at a crossing and look: there is a moment when all sides are red.',
  funFact: 'Real signal boxes have a separate safety circuit. If two greens ever come on together, it switches the whole crossing to flashing lights.',
  kit: ['Arduino Uno + USB cable', 'Breadboard', '2 red, 2 yellow, 2 green LEDs', '6 × 220 Ω resistors', 'Jumper wires', 'Paper for the two roads'], wiring: [['Road A', 'green / yellow / red, each through 220 Ω', 'pins 8 / 9 / 10'], ['Road B', 'green / yellow / red, each through 220 Ω', 'pins 5 / 6 / 7'], ['All LEDs', 'short legs', 'GND']],
  say: 'Hook: two groups are cars on two roads. Two pupils hold cards as signals. What must they never both show?',
  steps: [FIRST, 'Fill the state table: which lights are on in each of the six steps?', 'Unplug USB. Wire road A first and test it. Then wire road B.', CONNECT, 'Draw the roads on paper, stand the LEDs beside them and drive toy cars. Any crashes?'],
  bug: { symptom: 'Crash! After a few seconds, both roads have green at the same time.', hints: ['Which road’s green light never goes off?', 'Count HIGH and LOW for each green pin.'], answer: 'Road A’s green is never switched off. Add <b>digital write pin 8 to LOW</b> before its yellow comes on.' },
  challenges: ['Road A is busier: give it green for twice as long.', 'Night mode: only the two yellows flash.', 'India and many countries differ: add a time when red and yellow are on together before green.'],
  troubleshoot: ['One LED stays dark: swap it with a working one to see if the LED or the wire is wrong.', 'Two lights change places: check the pin numbers of that road.'],
};

// ===== Quiz Buzzer: who was first? =============================================================
const team = (n, pin, led, hz, checkFree) => ifThen(checkFree ? and(eq(v('winner'), 0), pressed(pin)) : pressed(pin), set('winner', n), ard.write(8, led === 8 ? 'HIGH' : 'LOW'), ard.write(9, led === 9 ? 'HIGH' : 'LOW'), ard.tone(10, hz), wait(0.4), ard.noTone(10));
const quiz = (bug) => [flag, ...[2, 3, 4].map((p) => ard.setup(p, 'input pull-up')), ard.setup(8, 'red LED'), ard.setup(9, 'blue LED'), ard.setup(10, 'buzzer'), set('winner', 0), ard.write(8, 'LOW'), ard.write(9, 'LOW'), say('Ready…'),
  forever(team(1, 2, 8, 500, true), team(2, 3, 9, 800, !bug), ifThen(pressed(4), set('winner', 0), ard.write(8, 'LOW'), ard.write(9, 'LOW')))];
const quizCard = {
  slug: 'quiz-buzzer', title: 'Quiz Buzzer', objective: 'I can build a fair quiz machine: it knows who pressed first, and nobody can change it.',
  about: 'Two teams, two buttons. The first press lights that team’s lamp and plays its sound. The other team is <b>locked out</b> until the quiz master presses the reset button. A variable called <b>winner</b> remembers: 0 = nobody yet, 1 = red, 2 = blue.',
  learn: ['<b>digital read</b> with <b>input pull-up</b>: pressed = 0', 'Three inputs, three outputs in one program', 'A variable that remembers what happened: <b>winner</b>', '<b>and</b>: nobody has won yet <b>and</b> the button is pressed'],
  applied: 'Quiz shows, race starts, “one at a time” machines.', realLife: 'On TV quiz shows the first buzzer locks all the others in the same way.',
  funFact: 'The board checks both buttons hundreds of times a second, so a real tie almost never happens.',
  kit: ['Arduino Uno + USB cable', 'Breadboard', '3 push buttons', '1 red and 1 blue LED + 2 × 220 Ω', 'Buzzer', 'Jumper wires'], wiring: [['Red team button', 'one leg / other leg', 'pin 2 / GND'], ['Blue team button', 'one leg / other leg', 'pin 3 / GND'], ['Reset button', 'one leg / other leg', 'pin 4 / GND'], ['Red LED', 'long leg → 220 Ω →', 'pin 8'], ['Blue LED', 'long leg → 220 Ω →', 'pin 9'], ['Buzzer', '+ / −', 'pin 10 / GND']],
  say: 'Hook: two pupils raise their hands together. Who was first? Can we all agree?',
  steps: [FIRST + ' Click the button cards of pins 2, 3 and 4.', 'Press red, then blue. Why does blue do nothing? Watch <b>winner</b>.', 'Press reset and try blue first.', 'Unplug USB. Wire one button and its LED, test, then the next.', CONNECT, 'Hold a real quiz with your class!'],
  bug: { symptom: 'Red pressed first, but blue can still steal the win.', hints: ['Compare the red team’s <b>if</b> with the blue team’s <b>if</b>.', 'What does red check that blue does not?'], answer: 'Blue’s <b>if</b> only checks its button. It must also check <b>winner = 0</b>, joined with <b>and</b>.' },
  challenges: ['Add a third team.', 'Keep the score for each team and show it.', 'Too early! Start with the lamps off and a random wait; who presses before the beep loses.'],
  troubleshoot: ['A team wins by itself: its pin must be set up as <b>input pull-up</b>.', 'A button does nothing: use two legs that are diagonally opposite.'],
};

// ===== Siren Machine: a pitch that slides =======================================================
const slide = (times, by, seconds) => repeat(times, ard.tone(8, v('pitch')), wait(seconds), change('pitch', by));
const siren = (bug) => [flag, ard.setup(2, 'input pull-up'), ard.setup(8, 'buzzer'), set('sound', 1),
  forever(
    ifThen(eq(v('sound'), 1), ...(bug ? [] : [set('pitch', 400)]), slide(10, 60, 0.04), slide(10, bug ? 60 : -60, 0.04)),
    ifThen(eq(v('sound'), 2), ard.tone(8, 800), wait(0.4), ard.tone(8, 600), wait(0.4)),
    ifThen(eq(v('sound'), 3), set('pitch', 1500), slide(16, -80, 0.03)),
    ifThen(pressed(2), change('sound', 1), ifThen(gt(v('sound'), 3), set('sound', 1)), ard.noTone(8), wait(0.3)))];
const sirenCard = {
  slug: 'siren-machine', title: 'Siren Machine', objective: 'I can make sounds that slide up and down, like a siren or a space laser.',
  about: 'A tune uses fixed notes. A siren <b>slides</b>: the pitch is a variable, and a loop changes it a little each time. The same idea makes a wailing siren, a two-tone horn and a falling laser. The button changes the sound.',
  learn: ['Sound is vibration, measured in <b>hertz</b>', 'A variable that changes inside a <b>repeat</b>: +60 goes up, −60 comes down', 'A <b>mode</b> variable (1, 2, 3) chooses the sound', 'After 3 comes 1 again'],
  applied: 'Ambulances, reversing trucks, games, alarms.', realLife: 'An ambulance uses a sliding sound because our ears notice change more than one steady note.',
  funFact: 'People find it easier to tell where a changing sound comes from than a steady beep.',
  kit: ['Arduino Uno + USB cable', 'Breadboard', 'Passive buzzer', '1 push button', 'Jumper wires'], wiring: [['Buzzer', '+ / −', 'pin 8 / GND'], ['Button', 'one leg / other leg', 'pin 2 / GND']],
  say: 'Hook: hum a siren with your hand on your throat. What changes when the note goes up?',
  steps: [FIRST + ' Hold the button until the sound changes.', 'Watch <b>pitch</b>. When does it go up, and when does it come down?', 'Change 60 to 20, then to 120, in <b>both</b> repeats.', 'Unplug USB. Wire the buzzer and the button.', CONNECT],
  bug: { symptom: 'The siren goes up, and up, and up, until nobody can hear it.', hints: ['Watch <b>pitch</b>. Does it ever come down?', 'Look at the number in the second <b>change pitch</b>. And where does pitch start each time?'], answer: 'Two things: the second repeat must change pitch by <b>−60</b>, and <b>set pitch to 400</b> is missing at the start of the siren.' },
  challenges: ['Add sound 4: a bouncing ball (the waits get shorter).', 'Two LEDs that flash with the siren.', 'A quiet siren for night: which numbers sound softer?'],
  troubleshoot: ['The button seems slow: the board checks it only between two sounds. Hold it a little longer.', 'Only a click: you may have an <b>active</b> buzzer; sliding sounds need a passive one.'],
};

// ===== Treasure Alarm: a light sensor and a memory =============================================
// latch: false plants the bug: closing the box stops the alarm.
const treasure = (latch) => [flag, ard.setup('A0', 'light sensor (LDR)'), ard.setup(2, 'input pull-up'), ard.setup(8, 'buzzer'), ard.setup(9, 'LED'), set('alarm', 0),
  forever(set('light', ard.analogRead('A0')), ard.print(v('light')),
    latch ? ifThen(gt(v('light'), 400), set('alarm', 1)) : ifElse(gt(v('light'), 400), [set('alarm', 1)], [set('alarm', 0)]),
    ifThen(pressed(2), set('alarm', 0)),
    ifElse(eq(v('alarm'), 1),
      [ard.write(9, 'HIGH'), ard.tone(8, 900), wait(0.15), ard.write(9, 'LOW'), ard.tone(8, 600), wait(0.15)],
      [ard.write(9, 'LOW'), ard.noTone(8), wait(0.1)]))];
const treasureCard = {
  slug: 'treasure-alarm', title: 'Treasure Alarm', objective: 'My box guards itself: open the lid, light falls in, and the alarm rings until I stop it.',
  about: 'Inside a closed box it is dark. Open the lid and light falls on the sensor: the number jumps up. The alarm starts, and it <b>remembers</b>: closing the box again does not stop it. Only the secret button does.',
  learn: ['<b>analog read</b>: 0 to 1023, not just yes or no', 'Measure first, then choose a <b>threshold</b>', 'A variable as a memory: once <b>alarm</b> is 1, it stays 1', 'The <b>Serial Monitor</b> shows what the sensor sees'],
  applied: 'Museum cases, cash drawers, parcels that show if they were opened.', realLife: 'The light in a fridge is the opposite: open the door and it comes on, close it and it forgets.',
  funFact: 'Some expensive parcels travel with a light sensor inside, which records the minute the box was opened.',
  kit: ['Arduino Uno + USB cable', 'Breadboard', '1 LDR (light sensor) + 10 kΩ resistor', '1 push button', 'Buzzer', '1 LED + 220 Ω', 'Jumper wires', 'A cardboard box with a lid'], wiring: [['LDR', 'one leg', '5V'], ['LDR', 'other leg', 'A0'], ['10 kΩ resistor', 'between', 'A0 and GND'], ['Button', 'one leg / other leg', 'pin 2 / GND'], ['Buzzer', '+ / −', 'pin 8 / GND'], ['LED', 'long leg → 220 Ω →', 'pin 9']],
  say: 'Hook: put a sweet in a box. How could the box know that somebody opened it?',
  steps: [FIRST + ' Move the light slider: low is a closed box, high is an open one.', 'Set the slider high, then low. The alarm goes on. Why? Click the button on pin 2 to stop it.', 'Unplug USB. Wire the sensor first and read the numbers in the box and outside it.', 'Choose your own threshold, halfway between. Then add the buzzer, the LED and the button.', CONNECT, SAVE + ' Now it can guard your box.'],
  bug: { symptom: 'The thief opens the box, takes the sweet and closes it. The alarm stops at once!', hints: ['What happens to <b>alarm</b> when it is dark again?', 'Which part should be allowed to set <b>alarm</b> to 0?'], answer: 'The <b>if / else</b> sets alarm to 0 when it is dark. Use only <b>if</b>, without else, so that just the button can set alarm to 0.' },
  challenges: ['Give yourself 3 seconds to press the secret button before the alarm rings.', 'Count how many times the box was opened.', 'Use the siren sound from the Siren Machine.'],
  troubleshoot: ['The alarm rings in a closed box: light leaks in, or the threshold is too low. Read the numbers.', 'The number never changes: the LDR and the 10 kΩ resistor must share the A0 row.', 'The alarm starts again after you press: the box is still open.'],
};

const files = (base, script, bugScript, opts) => ({ 'project.sb3': arduinoProject(base, [script], opts), 'fix-the-bug.sb3': arduinoProject(base, [bugScript], opts) });
/** [{ card, files }] in teaching order; the cards use the roboticsPage shape. */
export const stage1aCircuits = (base) => [
  { card: sosCard, files: files(base, sos(0.6), sos(0.2)) },
  { card: crossCard, files: files(base, crossroads(false), crossroads(true)) },
  { card: quizCard, files: files(base, quiz(false), quiz(true), { variables: ['winner'] }) },
  { card: sirenCard, files: files(base, siren(false), siren(true), { variables: ['sound', 'pitch'] }) },
  { card: treasureCard, files: files(base, treasure(true), treasure(false), { variables: ['light', 'alarm'] }) },
].map(({ card, files: f }, i) => ({ card: { number: 20 + i, kicker: KICKER, session: 'Build and test', ...card }, files: f }));
