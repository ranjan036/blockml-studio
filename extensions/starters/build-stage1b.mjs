// Builds the new Stage 1B robotics lessons (CODE AI Level 1, Stage B, Class 6 by default)
// into ../gui/static/lessons/stage-1b/<slug>/ (published at /lessons/stage-1b/): a project,
// a fix-the-bug version and a lesson card each, plus the Stage 1B robotics index, which also
// links the Fundamental Robotics lessons this stage reuses (R3, R5, R5b, R6). Three modules:
// sensing, robots that move (the first robot car), AI + robot.
//
// The car uses the Intermediate Robotics wiring (Week 16-17), so it stays the same in Level 2:
// motor A = left wheel (EN 11, IN 6/7), motor B = right wheel (EN 3, IN 5/4), HC-SR04 Trig 9
// Echo 10, line sensor A0. No buzzer tones on the car: tone() takes Timer2, which also makes
// the PWM on pins 3 and 11 (the motor speeds).
//
// Extension URLs point at the production site by default; set STARTER_BASE to test against
// a local build.
import fs from 'node:fs';
import path from 'node:path';
import { v, op, bool } from './sb3.mjs';
import { lessonPage, roboticsPage, roboticsIndexPage } from './lesson-pages.mjs';
import { stage1bGames } from './stage1b-games.mjs';
import { stage1bAI } from './stage1b-ai.mjs';
import { saveAnswers } from './teacher-answers.mjs';
import { flag, forever, ifThen, ifElse, set, change, say, wait, waitUntil, eq, lt, gt, and, or, not, sub, keyPressed, join2, img } from './blocks.mjs';
import { ard, repeat, define, call, arg, arduinoProject } from './arduino-blocks.mjs';

const BASE = process.env.STARTER_BASE || 'https://studio.blockml.codeai.ltd/extensions/';
const OUT = path.join('..', 'gui', 'static', 'lessons', 'stage-1b');

const project = (scripts, opts) => arduinoProject(BASE, scripts, opts);
const withExt = (p, id, file) => { p.useExtension(id, BASE + file); return p; };

function write(slug, file, content) {
  const dir = path.join(OUT, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, file), typeof content === 'string' ? content : content.toSb3('BlockML Studio Stage 1B builder'));
  console.log('stage-1b:', `${slug}/${file}`);
}

const common = {
  first: 'Open the project. With no board connected, it runs on the <b>virtual board</b> (the Arduino panel): press the green flag and watch.',
  car: 'Open the project. The <b>virtual car</b> is on the stage (motor A = left wheel, motor B = right wheel): press the green flag and watch it drive.',
  connect: 'Plug in the Arduino Uno and press <b>Connect Arduino board</b> (in the Arduino blocks). The first time on a board, press <b>Prepare board</b> when Studio asks (about 3 seconds).',
  save: 'Press <b>Save to board</b>, unplug the USB cable and switch on the car\'s battery: it drives on its own.',
};
const FOOTER = 'Part of CODE AI Level 1, Stage 1B (robotics), built with BlockML Studio. <a href="../">Stage 1B robotics</a> · <a href="../../">All lessons</a>';
const LAPTOP_NOTE = (what) => `<section><h2>Why this one stays on the laptop</h2><p>The ${what} runs in BlockML Studio on the laptop; only the motors, lights and servo are on the Arduino. So this project needs the USB cable: <b>Save to board</b> can't take it. For a car, use a long USB cable and drive slowly, or lift the car on a box so the wheels spin in the air.</p></section>`;

const cards = [];
const card = (c) => cards.push({ footer: FOOTER, ...c });
// "pressed" for a button wired to GND with the board's own pull-up resistor (no resistor needed).
const pressed = (pin) => eq(ard.digitalRead(pin), 0);

// The car: setup, and My Blocks shared by the car lessons.
const carSetup = [ard.setupMotor('A', 11, 6, 7), ard.setupMotor('B', 3, 5, 4)];
const carWiring = [['L298N', 'ENA / IN1 / IN2 (left motor)', 'pin 11 / 6 / 7'], ['L298N', 'ENB / IN3 / IN4 (right motor)', 'pin 3 / 5 / 4'],
  ['L298N', 'GND', 'GND (shared with the battery −)'], ['L298N', '12V (or VIN)', 'battery pack +'], ['Motors', 'two wires each', 'OUT1/OUT2 (left), OUT3/OUT4 (right)']];
const carKit = ['Arduino Uno + USB cable', 'Two-wheel chassis with 2 TT gear motors and a castor wheel', 'L298N motor driver', 'Battery pack (4 × AA or 2 × 18650) with a switch', 'Jumper wires (male-female)'];
const drive = (left, right) => {
  const side = (m, s) => (s === 0 ? ard.motor(m, 'stop', 0) : ard.motor(m, s > 0 ? 'forward' : 'backward', Math.abs(s)));
  return [side('A', left), side('B', right)];
};
const STOP = 'stop motors';
const stopBlock = define(STOP, [], ...drive(0, 0));
const stopCar = call(STOP);

// ===== Module 1: sensing =================================================================

// ---- Plant-Thirst Alarm ------------------------------------------------------------------
{
  const plant = (wetAlarm) => [flag, ard.setup('A0', 'soil moisture sensor'), ard.setup(5, 'red LED'), ard.setup(6, 'green LED'), ard.setup(8, 'buzzer'),
    forever(
      set('soil', ard.analogRead('A0')),
      ard.print(join2('soil ', v('soil'))),
      ifElse(wetAlarm ? gt(v('soil'), 300) : lt(v('soil'), 300),
        [ard.write(6, 'LOW'), say('Water me!'), ard.write(5, 'HIGH'), ard.tone(8, 1200), wait(0.15), ard.noTone(8), ard.write(5, 'LOW'), wait(1.5)],
        [ard.write(5, 'LOW'), ard.write(6, 'HIGH'), say('I am happy'), wait(0.5)]))];
  const p = project([plant(false)], { variables: ['soil'] });
  write('plant-alarm', 'project.sb3', p);
  write('plant-alarm', 'fix-the-bug.sb3', project([plant(true)], { variables: ['soil'] }));
  card({
    number: 1, slug: 'plant-alarm', kicker: 'Stage 1B · Sensing', title: 'Plant-Thirst Alarm', session: 'One session',
    objective: 'I can make a plant ask for water: a sensor in the soil turns on a light and a chirp when it is dry.',
    about: 'A soil-moisture sensor has two metal legs. Wet soil lets electricity through easily, dry soil does not, so <b>analog read</b> gives a high number for wet and a low number for dry. Below 300 the plant is thirsty: a red light blinks and the buzzer chirps every two seconds. Above 300: a green “happy” light.',
    learn: ['An analog sensor in the real world: wet = high number, dry = low number', 'Choosing a <b>threshold</b> by testing: read dry soil, wet soil, a glass of water', 'A warning that repeats (blink + chirp, then wait) instead of a noise that never stops', 'Two outputs for two states: red = needs you, green = fine', 'Farming with sensors: water only when needed'],
    applied: 'Smart irrigation on farms and tea gardens, greenhouse controllers.',
    realLife: 'Drip-irrigation controllers that open the water only when the soil is dry, saving water in summer.',
    funFact: 'Farming uses about 70% of all the fresh water people take from rivers and the ground, so watering only when the soil is dry matters.',
    kit: ['Arduino Uno + USB cable', 'Breadboard', 'Soil-moisture sensor (with its small board)', 'Red and green LEDs + 2 × 220 Ω', 'Passive buzzer', 'Jumper wires', 'A pot of soil and a cup of water'],
    wiring: [['Soil sensor', 'VCC / GND', '5V / GND'], ['Soil sensor', 'AO (analog out)', 'A0'], ['Red LED', '+ → 220 Ω →', 'pin 5'], ['Green LED', '+ → 220 Ω →', 'pin 6'], ['Buzzer', '+ / −', 'pin 8 / GND']],
    say: 'Hook: how do you know when a plant needs water? Push a finger into the soil. Today a sensor does the same.',
    steps: [common.first + ' Move the soil-moisture slider from dry to wet and watch the lights.', 'Unplug USB and wire the sensor, the LEDs and the buzzer.', common.connect, 'Measure: sensor in the air, in dry soil, in wet soil, in a cup of water. Write the four numbers.', 'Choose your threshold between “dry soil” and “wet soil” and change 300.', common.save.replace('car\'s battery', 'power bank') + ' Leave it in a pot in the classroom.'],
    bug: {
      symptom: 'The plant cries “Water me!” when the soil is wet, and is happy when it is dry.',
      hints: ['Slide the sensor to wet: does the number go up or down?', 'Read the comparison in the <b>if</b>.'],
      answer: 'The if says <b>soil &gt; 300</b>, but dry soil gives a <b>low</b> number. It should be <b>soil &lt; 300</b>.',
    },
    challenges: ['Three levels: blue for “too wet”, green for fine, red for dry.', 'Count how many times the plant asked for water today.', 'Add a pump (with a relay, teacher only) that waters for 2 seconds when it is dry: a real AgriBot (Level 2).'],
    troubleshoot: ['Numbers jump around: push the sensor deeper and keep it still.', 'Always “dry”: check AO goes to A0 (not DO).', 'The legs go rusty: only leave the sensor in the soil while measuring, or buy a “capacitive” sensor.'],
  });
}

// ---- Smart Dustbin -----------------------------------------------------------------------
{
  const bin = (waitsForHand) => [flag, ard.setup(2, 'input pull-up'), ard.setup(5, 'red LED'), ard.servo(3, 0), set('uses', 0),
    forever(
      set('distance', ard.distance(7, 8)),
      ifThen(eq(ard.digitalRead(2), 0), set('uses', 0), ard.write(5, 'LOW'), say('Emptied!')),
      ifElse(gt(v('uses'), 9),
        [ard.write(5, 'HIGH'), say('I am full! Please empty me.')],
        [ifThen(and(gt(v('distance'), 0), lt(v('distance'), 15)),
          ard.servo(3, 100), change('uses', 1), say(join2('Thank you! Uses: ', v('uses'))), wait(2),
          ...(waitsForHand ? [repeatUntilHandGone()] : []),
          ard.servo(3, 0), say(''))]),
      wait(0.1))];
  function repeatUntilHandGone() {
    return { op: 'control_repeat_until', inputs: { CONDITION: or(gt(ard.distance(7, 8), 25), eq(ard.distance(7, 8), 0)) }, substack: [wait(0.2)] };
  }
  const p = project([bin(true)], { variables: ['uses', 'distance'] });
  write('smart-dustbin', 'project.sb3', p);
  write('smart-dustbin', 'fix-the-bug.sb3', project([bin(false)], { variables: ['uses', 'distance'] }));
  card({
    number: 2, slug: 'smart-dustbin', kicker: 'Stage 1B · Sensing', title: 'Smart Dustbin', session: 'One or two sessions',
    objective: 'I can build a dustbin that opens when a hand comes near, counts its uses and says when it is full.',
    about: 'Hold your hand over the bin: the lid lifts (a servo), stays open while your hand is there, and closes when you go. The bin counts every use; after 10 it lights a red “full” light and stays shut until someone empties it and presses the button. A touch-free bin helps keep germs off hands.',
    learn: ['Sensor + servo: sense → decide → act', 'A <b>counter</b> variable: change uses by 1', 'A <b>state</b>: full or not full changes what the bin does', 'Wait for the hand to go before closing, so one hand counts once', 'A reset button to start again'],
    applied: 'Touch-free bins, taps and soap dispensers in hospitals; smart city bins that tell the council when they are full.',
    realLife: 'Some city bins send a message when they are full, so the truck only comes when it is needed.',
    funFact: 'Smart bins in some cities squash the rubbish with a solar-powered press, so they hold five times more.',
    kit: ['Arduino Uno + USB cable', 'Breadboard', 'HC-SR04 ultrasonic sensor', 'SG90 servo', 'Red LED + 220 Ω', '1 push button', 'Jumper wires', 'A small box with a card lid, tape, an ice-cream stick to lift the lid'],
    wiring: [['HC-SR04', 'Trig / Echo', 'pin 7 / pin 8'], ['HC-SR04', 'VCC / GND', '5V / GND'], ['Servo (lid)', 'signal (orange)', 'pin 3'], ['Red LED', '+ → 220 Ω →', 'pin 5'], ['Button (empty)', 'one leg / diagonal leg', 'pin 2 / GND']],
    say: 'Hook: why do hospitals use bins you open with your foot? Today we make one you don\'t touch at all.',
    steps: ['Draw the flowchart: hand near? → open, count, wait for the hand to go → close. Full? → red light, stay shut.', common.first + ' Slide the distance below 15 cm, then back above 25: open, count, close.', 'Do it 10 times: the red “full” light comes on. Click the button card to empty the bin.', 'Build: tape the servo to the box so its arm lifts the lid; put the sensor at the front, looking up or out.', 'Unplug USB and wire everything.', common.connect, common.save.replace('car\'s battery', 'power bank')],
    bug: {
      symptom: 'If you keep your hand over the bin, it counts 5 or 6 uses instead of one, and the lid flaps.',
      hints: ['After the lid opens and the bin waits 2 seconds, what happens if your hand is still there?', 'What should the bin wait for before closing?'],
      answer: 'The <b>repeat until</b> distance &gt; 25 (or 0) is missing: the bin closes after 2 seconds even with a hand there, sees the hand again, and counts again. Wait until the hand has gone, then close.',
    },
    challenges: ['Play a “thank you” tune on a buzzer.', 'Show how full the bin is with three LEDs (0–3, 4–6, 7–9 uses).', 'Open slowly: move the servo 10° at a time.'],
    troubleshoot: ['Opens by itself: the sensor sees the lid or the table; point it away from both.', 'Servo too weak for the lid: use a lighter card lid and a longer stick.', 'Counts at random: check <b>distance &gt; 0</b>; 0 means no echo.'],
  });
}

// ===== Module 2: robots that move ========================================================

// ---- Motor & Driver ----------------------------------------------------------------------
{
  const motor = (toHundred) => [flag, ard.setupMotor('A', 11, 6, 7), ard.setup('A1', 'potentiometer'), ard.setup(2, 'input pull-up'),
    forever(
      set('speed', ard.map(ard.analogRead('A1'), 0, 1023, 0, toHundred ? 100 : 255)),
      ifElse(eq(ard.digitalRead(2), 0), [ard.motor('A', 'backward', v('speed'))], [ard.motor('A', 'forward', v('speed'))]),
      ard.print(join2('speed ', v('speed'))),
      wait(0.1))];
  const p = project([motor(false)], { variables: ['speed'] });
  write('motor-driver', 'project.sb3', p);
  write('motor-driver', 'fix-the-bug.sb3', project([motor(true)], { variables: ['speed'] }));
  card({
    number: 3, slug: 'motor-driver', kicker: 'Stage 1B · Robots that move', title: 'Motor & Driver', session: 'One session',
    objective: 'I can make a motor spin forwards and backwards at any speed, through a motor driver.',
    about: 'A motor needs much more power than an Arduino pin can give, so a <b>motor driver</b> (L298N) sits in between: the Arduino gives orders, the battery gives the power. Two pins choose the direction, one PWM pin chooses the speed. A knob sets the speed; hold the button to go backwards.',
    learn: ['Why a motor driver: the Arduino pin gives about 20 mA, a motor wants 200 mA or more', 'Direction: IN1/IN2 (HIGH-LOW forwards, LOW-HIGH backwards)', 'Speed: PWM 0–255 on the EN pin', 'Stall: below about 60 a gear motor hums but does not turn', 'Batteries and the Arduino share GND'],
    applied: 'Every electric car, fan, drone and toy with wheels has a motor driver.',
    realLife: 'An electric scooter\'s controller is a big motor driver: the throttle is the knob.',
    funFact: 'The motor driver works like a tap: the Arduino turns the handle, the water (power) comes from the tank (battery).',
    kit: ['Arduino Uno + USB cable', 'L298N motor driver', '1 TT gear motor (with a wheel or a paper flag on it)', 'Battery pack with a switch', '1 potentiometer', '1 push button', 'Jumper wires'],
    wiring: [['L298N', 'ENA / IN1 / IN2', 'pin 11 / 6 / 7'], ['L298N', 'OUT1 / OUT2', 'motor wires'], ['L298N', '12V / GND', 'battery + / battery − and Arduino GND'], ['Potentiometer', 'left / middle / right', 'GND / A1 / 5V'], ['Button (reverse)', 'one leg / diagonal leg', 'pin 2 / GND']],
    say: 'Hook: can an Arduino pin light an LED? Yes. Can it spin a motor? Try to guess, then find out why not.',
    steps: [common.first + ' Turn the potentiometer slider: the motor card shows forward and the speed bar. Click and hold the button card: backward.', 'Find the speed where a real motor starts turning: guess first (Stage 1B kits usually start between 60 and 90).', 'Unplug USB and the battery. Wire the driver, the motor, the battery, the knob and the button. <b>Teacher checks before the battery goes on.</b>', common.connect, 'Switch the battery on. Turn the knob slowly: at what speed does the wheel start? Write it down: it is your car\'s <b>stall speed</b>.', common.save.replace(', switch on the car\'s battery: it drives on its own', ': the knob and the button still work, with no laptop')],
    bug: {
      symptom: 'Even with the knob turned all the way, the motor only hums and turns very slowly.',
      hints: ['Watch <b>speed</b> on the stage with the knob at full: what is the biggest number?', 'What is the biggest speed a motor can be given?'],
      answer: 'The map goes to <b>0–100</b>, so full knob = speed 100 out of 255 (about 40%), close to the stall speed. Map to <b>0–255</b>.',
    },
    challenges: ['Make the motor speed up slowly from 0 to 255 when you press S (a soft start).', 'Add a second button that stops the motor (a brake).', 'Find the stall speed for backwards too: is it the same?'],
    troubleshoot: ['Nothing turns: is the battery on? Is GND shared between the battery, the driver and the Arduino?', 'Turns the wrong way: swap the two motor wires on OUT1/OUT2.', 'The Arduino resets when the motor starts: the batteries are weak, or the motor takes power from USB; use the battery pack.'],
  });
}

// ---- Build the Car: drive a square -------------------------------------------------------
{
  const square = (turnsStraight) => [flag, ...carSetup, wait(1),
    repeat(4, ...drive(120, 120), wait(1.5), ...(turnsStraight ? drive(120, 120) : drive(-100, 100)), wait(0.3)),
    stopCar, say('Square done!')];
  const p = project([square(false), stopBlock], { car: true });
  write('robot-car', 'project.sb3', p);
  write('robot-car', 'fix-the-bug.sb3', project([square(true), stopBlock], { car: true }));
  card({
    number: 4, slug: 'robot-car', kicker: 'Stage 1B · Robots that move', title: 'Build the Car: Drive a Square', session: 'Two sessions',
    objective: 'I can build a two-wheel robot car and program it to drive a square.',
    about: 'Two motors, two wheels and a castor: that is a <b>differential drive</b> robot, like most robot vacuum cleaners. Both wheels forward = straight. One forward and one backward = spin on the spot. A square is four times: straight, then turn 90°.',
    learn: ['Differential drive: steering by giving the two wheels different speeds', 'Spin turn: left wheel backward, right wheel forward = turn left on the spot', 'Timing a turn: how long is 90°? (it depends on the car, the battery and the floor)', 'A loop: <b>repeat 4</b> for four sides', 'A My Block <b>stop motors</b>'],
    applied: 'Robot vacuum cleaners, warehouse robots, wheelchairs, tanks.',
    realLife: 'A robot vacuum turns on the spot exactly like this when it hits a wall.',
    funFact: 'Warehouse robots that carry shelves are two-wheel differential-drive robots, just like this one, only much stronger.',
    kit: carKit,
    wiring: carWiring,
    say: 'Hook: one child is the car. Two children hold its hands as “wheels”. How do they make it turn left without a steering wheel?',
    steps: ['Session 1: build the chassis. Motors on, wheels on, castor on, battery pack and driver on top, Arduino on top of that.', 'Wire the driver to the motors, the battery and the Arduino (as in Motor & Driver, now with two motors). Teacher checks.', common.car + ' It drives a square on the stage.', common.connect, 'Session 2: lift the car (wheels in the air), press the green flag: do both wheels turn forward together? If one turns backward, swap its two motor wires.', 'Put it on the floor. Does it make a square? Change the turn wait (0.3 on the virtual car) until the corners are 90° for <b>your</b> car: a real car is different.', common.save],
    bug: {
      symptom: 'The car drives in a long straight line and never turns.',
      hints: ['Read what both motors do in the second part of the repeat.', 'How do the wheels move for a turn on the spot?'],
      answer: 'In the turn, both motors go <b>forward</b> 120, so the car just drives straight on. For a left spin turn, the left motor (A) goes <b>backward</b> and the right motor (B) forward.',
    },
    challenges: ['A triangle (turn 120°) and a hexagon (turn 60°).', 'Drive a figure of eight with gentle turns (left 120, right 60, then swap).', 'Draw it: tape a pen to the back of the car and draw your square on paper.'],
    troubleshoot: ['Car drifts to one side: the two motors are never exactly the same. Give the faster side a slightly lower speed.', 'Turns are bigger on a smooth floor than on a mat: tune the wait on the floor you will use.', 'Car stops after a few seconds: weak batteries. Charge or replace them.'],
  });
}

// ---- Robot Dance -------------------------------------------------------------------------
{
  const move = (name, l, r) => define(`${name} for %s seconds`, ['seconds'], ...drive(l, r), wait(arg('seconds')));
  const moves = [move('forward', 130, 130), move('backward', -130, -130), move('spin left', -120, 120), move('spin right', 120, -120)];
  const step = (name, s) => call(`${name} for %s seconds`, { seconds: s });
  const dance = (stops) => [flag, ...carSetup, ard.setup(12, 'LED'),
    repeat(2,
      ard.write(12, 'HIGH'), step('forward', 0.5), ard.write(12, 'LOW'), step('backward', 0.5),
      repeat(4, ard.write(12, 'HIGH'), step('spin left', 0.15), ard.write(12, 'LOW'), step('spin right', 0.15)),
      step('spin left', 0.74), step('spin right', 0.74)),
    ...(stops ? [stopCar] : []), ard.write(12, 'HIGH'), say('Ta-da!')];
  const p = project([dance(true), ...moves, stopBlock], { car: true });
  write('robot-dance', 'project.sb3', p);
  write('robot-dance', 'fix-the-bug.sb3', project([dance(false), ...moves, stopBlock], { car: true }));
  card({
    number: 5, slug: 'robot-dance', kicker: 'Stage 1B · Robots that move', title: 'Robot Dance', session: 'One session',
    objective: 'I can make my own My Blocks for dance moves and put them together into a dance.',
    about: 'Programmers build big programs from small named pieces. Here each dance move is a My Block: <b>forward for () seconds</b>, <b>spin left for () seconds</b>… The dance is just the moves in order, with a disco light on the beat. Then your team choreographs its own.',
    learn: ['My Blocks with an input: write a move once, use it many times', '<b>Decomposition</b>: a dance = moves; a move = two motor blocks and a wait', 'Nested loops: a wiggle (repeat 4) inside the dance (repeat 2)', 'Always end with <b>stop motors</b>', 'Choreography is an algorithm'],
    applied: 'Robot shows, factory robots that repeat the same moves, drone light shows.',
    realLife: 'Drone light shows: hundreds of drones each follow a list of moves, like your dance.',
    funFact: 'In some drone light shows, over 5000 drones fly at once, each following its own list of moves.',
    kit: [...carKit, 'LED + 220 Ω (the disco light)'],
    wiring: [...carWiring, ['LED', '+ → 220 Ω →', 'pin 12']],
    say: 'Hook: teach your partner a 4-step dance using only the words forward, back, left, right. That list is a program.',
    steps: [common.car + ' It dances on the stage.', 'Find the four move My Blocks. Which numbers make a spin left?', 'Plan your own dance on paper: 6–10 moves and their seconds.', 'Build it from the My Blocks. Test on the stage first.', common.connect, 'Lift the car to test, then dance on the floor. Add music on a phone next to it!', common.save],
    bug: {
      symptom: 'At the end of the dance the car does not stop: it spins away and crashes.',
      hints: ['What is the last move of the dance? What do the motors do after it?', 'Which My Block ends a dance?'],
      answer: '<b>stop motors</b> is missing at the end. Motors keep doing the last thing they were told (spin right) for ever. Always stop them at the end.',
    },
    challenges: ['A “moonwalk”: slow backward with little wiggles.', 'Make a My Block <b>wiggle () times</b>.', 'Two cars, one dance: start them together with one countdown.'],
    troubleshoot: ['Moves are too big or too small: change the seconds, not the speeds.', 'The car falls off the table: dance on the floor!', 'The LED never lights: check pin 12 and the resistor.'],
  });
}

// ---- Keyboard Remote Control -------------------------------------------------------------
{
  const remote = (noStop) => [flag, ...carSetup, say('Arrow keys drive me!'),
    forever(ifElse(keyPressed('up arrow'), drive(160, 160),
      [ifElse(keyPressed('down arrow'), drive(-160, -160),
        [ifElse(keyPressed('left arrow'), drive(-120, 120),
          [ifElse(keyPressed('right arrow'), drive(120, -120), noStop ? [] : [stopCar])])])]))];
  const make = (noStop) => project([remote(noStop), stopBlock], { car: true });
  write('remote-control', 'project.sb3', make(false));
  write('remote-control', 'fix-the-bug.sb3', make(true));
  card({
    number: 6, slug: 'remote-control', kicker: 'Stage 1B · Robots that move', title: 'Keyboard Remote Control', session: 'One session',
    objective: 'I can drive my robot car with the arrow keys, and it stops when I let go.',
    about: 'The laptop is the remote control: the arrow keys say where to go, and the car does it through the USB cable. Hold up = forward, down = back, left and right = spin. Let go of every key = stop. A remote control that does not stop is dangerous!',
    learn: ['<b>if / else if</b>: one answer for each key, and a last answer when no key is pressed', 'A safe default: no key = stop', 'Remote control vs autonomous: a person decides vs the robot decides', 'Why this needs the laptop: the keys are on the laptop, not on the Arduino'],
    applied: 'Remote-controlled cars and drones, bomb-disposal robots, robots that explore pipes.',
    realLife: 'Robots that check inside water pipes and sewers are driven by a person watching a camera.',
    funFact: 'Mars rovers are driven by remote control too, but a message takes 4 to 24 minutes to get there, so they also have to think for themselves.',
    kit: carKit,
    wiring: carWiring,
    say: 'Hook: obstacle course in the classroom (books and bags). Who can drive the car through it?',
    steps: [common.car + ' Click the stage, then drive the virtual car with the arrow keys.', 'Let go of all keys: it stops. Find the block that makes that happen.', common.connect, 'With a long USB cable, drive the real car slowly through the obstacle course.', 'Race: who gets through fastest without touching anything?'],
    extraSections: LAPTOP_NOTE('keyboard (the arrow keys)'),
    bug: {
      symptom: 'When you let go of the keys, the car keeps driving and crashes into the wall.',
      hints: ['What does the program do when no arrow key is pressed?', 'Look at the very last <b>else</b>.'],
      answer: 'The last <b>else</b> is empty, so when no key is pressed nothing changes and the motors keep their last order. Put <b>stop motors</b> there: a safe default.',
    },
    challenges: ['Turbo: hold space for speed 255.', 'Gentle curves: up + left together turns while driving (left 60, right 160).', 'A horn: H lights the LED on pin 12.'],
    troubleshoot: ['Keys do nothing: click the stage first so the keys go to Studio.', 'Left and right are swapped: swap the motors\' wires, or swap the numbers.', 'The cable pulls the car: drive slowly and hold the cable up.'],
  });
}

// ---- Line Follower (one sensor, following the edge of the line) ---------------------------
{
  const follow = (copied) => [flag, ...carSetup, ard.setup('A0', 'line sensor (IR)'),
    forever(
      set('line', ard.analogRead('A0')),
      ifElse(gt(v('line'), 500), drive(150, 30), copied ? drive(150, 30) : drive(30, 150)))];
  const p = project([follow(false), stopBlock], { variables: ['line'], track: 'practice' });
  write('line-follower', 'project.sb3', p);
  write('line-follower', 'fix-the-bug.sb3', project([follow(true), stopBlock], { variables: ['line'], track: 'practice' }));
  card({
    number: 7, slug: 'line-follower', kicker: 'Stage 1B · Robots that move', title: 'Line Follower', session: 'Two sessions',
    objective: 'I can make my car follow a black line on its own, with one sensor and one if/else.',
    about: 'An IR line sensor shines invisible light at the floor: white floor reflects it, a black line swallows it. Our car follows the <b>edge</b> of the line: on black → steer right, off the line (white) → steer left. It wiggles along the edge for ever, with no person driving: your first <b>autonomous</b> robot.',
    learn: ['IR line sensor: white floor = low number, black line = high number', 'Edge following: one sensor, two answers, and the car zig-zags along the edge', 'Steering by wheel speeds: fast left + slow right = turn right', 'Autonomous: sense → decide → act, many times a second', 'Tuning: speeds, threshold, line width'],
    applied: 'Factory and hospital robots that follow lines on the floor, some self-driving features that keep a car in its lane.',
    realLife: 'In some hospitals and factories, carts follow coloured lines on the floor to carry medicine or parts.',
    funFact: 'Line-following robot races are a popular school robotics competition around the world.',
    kit: [...carKit, '1 IR line sensor module (with an AO pin)', 'Black electrical tape and a white chart paper or floor'],
    wiring: [...carWiring, ['IR line sensor', 'VCC / GND / AO', '5V / GND / A0'], ['IR line sensor', 'where', 'front of the car, 5–10 mm above the floor']],
    say: 'Hook: walk along a line on the floor with your eyes on your feet: when you step off, which way do you step back?',
    steps: [common.car + ' It follows the oval track drawn on the stage. Watch the <b>line</b> number.', 'Drag the car off the line and let go: does it find the line again?', 'Make the track: a big oval of black tape on white chart paper (bends gentle, tape 2 cm wide).', 'Fit the sensor at the front, close to the floor. Wire it.', common.connect, 'Measure: sensor over white, sensor over black. Choose a threshold between them and change 500.', 'Put the car on the line and press the green flag. Tune the speeds (150 and 30) until it follows smoothly.', common.save],
    bug: {
      symptom: 'The car leaves the line and drives round and round in a small circle.',
      hints: ['Watch <b>line</b>: does the car do something different on black and on white?', 'Compare the motor blocks in the <b>if</b> and in the <b>else</b>: which wheel is fast in each?'],
      answer: 'The else part was copied from the if part and never changed: on white it also turns right, so it can never come back. On white the <b>right</b> wheel (motor B) should be fast: motor A 30, motor B 150.',
    },
    challenges: ['Faster: raise both speeds. When does it start to lose the line?', 'Two sensors (A0 right, A1 left): go straight when both see white, turn towards the one that sees black.', 'Stop at a cross-line: a fat strip of tape across the track means “station”: wait 3 seconds there.'],
    troubleshoot: ['Never sees the line: the sensor is too high; 5–10 mm above the floor. Turn its small screw if it has one.', 'Spins on the spot: one speed is below the stall speed. Use 60 or more for the slow wheel on a real car.', 'Loses the line on sharp bends: make the bends gentler, or slow down.'],
  });
}

// ---- Obstacle-Avoiding Car ---------------------------------------------------------------
{
  const avoid = (zeroIsNear) => {
    const near = zeroIsNear ? lt(v('distance'), 20) : and(gt(v('distance'), 0), lt(v('distance'), 20));
    return [flag, ...carSetup,
      forever(
        set('distance', ard.distance(9, 10)),
        ifElse(near,
          [stopCar, wait(0.2), ...drive(-120, -120), wait(0.4), ...drive(120, -120), wait(0.5), stopCar],
          drive(140, 140)),
        wait(0.05))];
  };
  const opts = { variables: ['distance'], car: true, obstacle: { x: 40, y: 60 } };
  const p = project([avoid(false), stopBlock], opts);
  write('obstacle-car', 'project.sb3', p);
  write('obstacle-car', 'fix-the-bug.sb3', project([avoid(true), stopBlock], opts));
  card({
    number: 8, slug: 'obstacle-car', kicker: 'Stage 1B · Robots that move', title: 'Obstacle-Avoiding Car', session: 'Two sessions',
    objective: 'I can make my car drive by itself and turn away before it hits anything, even without the laptop.',
    about: 'Put the ultrasonic sensor on the car\'s nose. The car drives forward; when something is closer than 20 cm it stops, backs up a little and turns right, then carries on. Save it to the board and it explores the classroom on its own.',
    learn: ['The full robot loop: sense (distance) → think (if) → act (motors)', 'A <b>sequence</b> to escape: stop, back up, turn', '<b>No echo = 0</b>: zero means “nothing in front”, not “very close”', 'Save to board: an autonomous robot carries its program inside', 'Testing in the simulator first, then the real room'],
    applied: 'Robot vacuum cleaners, delivery robots, cars that brake by themselves.',
    realLife: 'A robot vacuum cleaner that backs off and turns when it bumps into a sofa.',
    funFact: 'Many modern cars brake on their own if the driver does not react in time, using radar instead of sound.',
    kit: [...carKit, 'HC-SR04 ultrasonic sensor (on the front of the car)'],
    wiring: [...carWiring, ['HC-SR04', 'Trig / Echo', 'pin 9 / pin 10'], ['HC-SR04', 'VCC / GND', '5V / GND']],
    say: 'Hook: walk across the room with your eyes closed and your hands in front. What do you do when your hands touch something?',
    steps: [common.car + ' It drives towards the wall and the grey rock, and turns away before touching them.', 'Drag the rock into its way while it drives. Drag the wall closer.', 'Change 20 to 10 and to 40: what changes?', 'Fit the sensor on the front of the real car, looking straight ahead. Wire it.', common.connect, 'Test on the floor with books as walls.', common.save],
    bug: {
      symptom: 'In an open space with nothing in front, the car keeps stopping, backing up and turning, again and again.',
      hints: ['What distance does the sensor give when nothing is in front (no echo)?', 'Is 0 less than 20?'],
      answer: 'With no echo the sensor gives <b>0</b>, and 0 &lt; 20, so the car thinks there is a wall. Check <b>distance &gt; 0 and distance &lt; 20</b>.',
    },
    challenges: ['Look both ways: turn left or right at random (pick random 1 to 2).', 'Slow down between 40 and 20 cm, stop below 20.', 'Add the disco LED: on while it is escaping.'],
    troubleshoot: ['Hits things anyway: the car is too fast to stop in 20 cm; slow down or use 30 cm.', 'Turns at nothing: the sensor sees the floor; tilt it up a little.', 'Works on USB, not on battery: the battery is weak; motors need fresh batteries.'],
  });
}

// ===== Module 3: AI + robot ==============================================================

// ---- Hand-Sign Driver --------------------------------------------------------------------
{
  const driver = (safe) => [flag, ...carSetup,
    { op: 'blockmlHands_setCamera', fields: { STATE: 'on' } },
    { op: 'blockmlHands_setTransparency', inputs: { VALUE: 60 } },
    { op: 'blockmlHands_setOverlay', fields: { MODE: 'points' } },
    forever(
      ifElse(gt(op('blockmlHands_numberOfHands'), 0),
        [set('fingers', op('blockmlHands_fingersUp', { INDEX: 1 })),
          ifElse(eq(v('fingers'), 1), [...drive(130, 130), say('forward')],
            [ifElse(eq(v('fingers'), 2), [...drive(-110, 110), say('left')],
              [ifElse(eq(v('fingers'), 3), [...drive(110, -110), say('right')],
                [stopCar, say('stop')])])])],
        safe ? [stopCar, say('No hand: stop')] : [say('No hand')]),
      wait(0.1))];
  const make = (safe) => withExt(project([driver(safe), stopBlock], { variables: ['fingers'], car: true }), 'blockmlHands', 'hands.js');
  write('hand-sign-driver', 'project.sb3', make(true));
  write('hand-sign-driver', 'fix-the-bug.sb3', make(false));
  card({
    number: 9, slug: 'hand-sign-driver', kicker: 'Stage 1B · AI + robot', title: 'Hand-Sign Driver', session: 'One or two sessions',
    objective: 'I can drive a robot car with hand signs: the hand AI counts my fingers and the car obeys.',
    about: 'The hand AI counts your fingers: 1 finger = forward, 2 = turn left, 3 = turn right, a fist or an open hand = stop. And if the AI sees no hand at all, the car must stop too. That is the most important rule of any robot a person controls: <b>when in doubt, stop</b>.',
    learn: ['AI as a remote control: the camera sees, the hand AI counts fingers, our code decides', 'A sign language for robots: each number means one move', 'Safety first: no hand → stop', 'Gestures are not perfect: the AI can count 2 when you show 3', 'The car follows the laptop through the USB cable'],
    applied: 'Gesture-controlled drones and wheelchairs, robots for people who cannot use a joystick.',
    realLife: 'Some drones can follow a hand signal to take a photo or come back to the pilot.',
    funFact: 'The hand AI finds 21 points on your hand; counting fingers is just checking which fingertips are above their knuckles.',
    kit: [...carKit, 'Laptop with a webcam', 'A long USB cable (or lift the car on a box)'],
    wiring: carWiring,
    say: 'Hook: give your partner directions with fingers only, no words. Agree on what 1, 2, 3 and a fist mean.',
    steps: [common.car + ' Allow the camera. Show 1, 2, 3 fingers and a fist: the virtual car drives.', 'Take your hand away: the car stops. Find the block that makes sure.', 'Make the AI fail: fingers sideways, hand far away, two hands, bad light. When does it count wrong?', common.connect, 'Lift the car on a box first. Then, with a long cable, drive it slowly on the floor.'],
    extraSections: LAPTOP_NOTE('hand AI (on the camera)'),
    bug: {
      symptom: 'When your hand leaves the camera, the car keeps driving in the last direction.',
      hints: ['What does the program do when the AI sees no hand?', 'What should a robot do when it does not know what to do?'],
      answer: 'The “no hand” part only says “No hand” and leaves the motors as they were. Add <b>stop motors</b> there: when in doubt, stop.',
    },
    challenges: ['4 fingers = backward.', 'Speed from height: the higher your hand, the faster the car (map the wrist y).', 'Two players: hand 1 steers, hand 2 (open or fist) is the brake.'],
    troubleshoot: ['Wrong counts: face your palm to the camera, fingers spread, good light.', 'The car jerks: add <b>wait 0.2</b>, or only change when the same count is seen twice.', 'Nothing moves: check Connect board and the car battery.'],
  });
}

// ---- AI Apple Sorter Arm -----------------------------------------------------------------
{
  const sorter = (pushGood) => {
    const push = pushGood ? 'Good apple' : 'Bad apple';
    const keep = pushGood ? 'Bad apple' : 'Good apple';
    return [flag, ard.setup(5, 'red LED'), ard.setup(6, 'green LED'), ard.servo(9, 0), set('pushed', 0),
      img.camera(), img.transparency(75),
      ifThen(not(img.trained()), say('Train me first: good apples, bad apples, and nothing.'), img.openTrainer(), waitUntil(img.trained())),
      say(''),
      forever(
        img.classify(),
        ifElse(and(eq(img.label(), push), gt(img.confidence(push), 80)),
          [ard.write(5, 'HIGH'), ard.write(6, 'LOW'), say('Bad apple: off the belt!'), ard.servo(9, 90), wait(0.6), ard.servo(9, 0), change('pushed', 1), wait(1)],
          [ifElse(and(eq(img.label(), keep), gt(img.confidence(keep), 80)),
            [ard.write(5, 'LOW'), ard.write(6, 'HIGH'), say('Good apple: keep it')],
            [ard.write(5, 'LOW'), ard.write(6, 'LOW'), say('')])]))];
  };
  const make = (bug) => {
    const p = withExt(project([sorter(bug)], { variables: ['pushed'] }), 'blockmlImage', 'image.js');
    p.extensionStorage.blockmlImage = { version: 1, classes: ['Good apple', 'Bad apple', 'Nothing'].map((name) => ({ name, samples: [] })) };
    return p;
  };
  write('sorter-arm', 'project.sb3', make(false));
  write('sorter-arm', 'fix-the-bug.sb3', make(true));
  card({
    number: 10, slug: 'sorter-arm', kicker: 'Stage 1B · AI + robot', title: 'AI Apple Sorter Arm', session: 'Two sessions',
    objective: 'I can train an AI to spot bad apples and make a servo arm push them off a conveyor.',
    about: 'In Game 2 you trained an AI to sort good and bad apples on the screen. Now it controls a real machine: the camera looks at each apple card, and when the AI is more than 80% sure it is a bad apple, a servo arm pushes it off the “conveyor” (a strip of card). Good apples stay on. This is how fruit, rice and tea are sorted in real factories.',
    learn: ['Train → predict → act: the AI\'s label decides what the machine does', 'Confidence: only push when the AI is sure (above 80%)', 'Three classes, including “Nothing”, so an empty belt does nothing', 'An AI mistake now has a real cost: a good apple thrown away', 'Saving the trained model inside the project'],
    applied: 'Sorting machines for fruit, rice, tea leaves, recycling and parcels.',
    realLife: 'Rice-sorting machines in India blow bad grains out of the stream with a puff of air when a camera spots them.',
    funFact: 'Some fruit-sorting machines photograph each fruit from several sides and can sort many tonnes of fruit an hour.',
    kit: ['Laptop with a webcam', 'Arduino Uno + USB cable', 'Breadboard', 'SG90 servo with an ice-cream-stick arm', 'Red and green LEDs + 2 × 220 Ω', 'Jumper wires', 'Printed good and bad apple cards (Game 2), a long strip of card as the belt'],
    wiring: [['Servo (arm)', 'signal (orange)', 'pin 9'], ['Servo', 'red / brown', '5V / GND'], ['Red LED', '+ → 220 Ω →', 'pin 5'], ['Green LED', '+ → 220 Ω →', 'pin 6']],
    say: 'Hook: sort a pile of apple cards by hand as fast as you can. Boring? Tiring? That is why factories build sorting machines.',
    steps: [common.first + ' The trainer opens: record 20+ photos each of good apples, bad apples and Nothing (the empty belt). Train, test, Done.', 'Hold up a bad apple card: the red LED lights and the servo dial pushes. A good apple card: green.', 'Save the project (File → Save to your computer): the trained model is inside.', 'Build the belt: a strip of card under the camera, the servo arm at its side, able to sweep a card off.', common.connect, 'Slide cards along the belt under the camera. Count: how many did it sort right out of 20?'],
    extraSections: LAPTOP_NOTE('image AI (on the camera)'),
    bug: {
      symptom: 'The arm pushes the GOOD apples off the belt and keeps the bad ones.',
      hints: ['Which label makes the arm push?', 'Read the label in the first <b>if</b>.'],
      answer: 'The first if checks for <b>Good apple</b>, so good apples get pushed. It should check <b>Bad apple</b> (and the green light for Good apple).',
    },
    challenges: ['A third class, “Rotten apple”, pushed to the other side (servo to 180°).', 'Change 80% to 50% and 95%: which mistakes happen more?', 'Count good and bad apples and print the totals.'],
    troubleshoot: ['Pushes the empty belt: train “Nothing” with photos of the empty belt in the same light.', 'Misses bad apples: more varied training photos (near, far, tilted).', 'The arm hits the camera: mount them apart, the camera looking down from a box.'],
  });
}

// ---- Face-Lock Door: an image AI you train opens a servo lock ------------------------------
{
  const door = (relocks) => [flag, ard.setup(5, 'red LED'), ard.setup(6, 'green LED'), ard.setup(8, 'buzzer'), ard.servo(9, 0), set('visitors', 0),
    img.camera(), img.transparency(75),
    ifThen(not(img.trained()), say('Train me first: Me, Someone else, Nobody.'), img.openTrainer(), waitUntil(img.trained())),
    say('Locked. Look at the camera.'),
    forever(
      img.classify(),
      ifElse(and(eq(img.label(), 'Me'), gt(img.confidence('Me'), 90)),
        [ard.write(6, 'HIGH'), ard.write(5, 'LOW'), say('Welcome home!'), ard.tone(8, 880), wait(0.15), ard.tone(8, 1320), wait(0.15), ard.noTone(8),
          ard.servo(9, 90), wait(3), ...(relocks ? [ard.servo(9, 0), ard.write(6, 'LOW'), say('Locked.')] : [])],
        [ifElse(and(eq(img.label(), 'Someone else'), gt(img.confidence('Someone else'), 80)),
          [ard.write(5, 'HIGH'), ard.write(6, 'LOW'), change('visitors', 1), say('Sorry, I do not know you.'), ard.tone(8, 220), wait(0.4), ard.noTone(8), wait(1.5), ard.write(5, 'LOW')],
          [ard.write(5, 'LOW')])]))];
  const make = (relocks) => {
    const p = withExt(project([door(relocks)], { variables: ['visitors'] }), 'blockmlImage', 'image.js');
    p.extensionStorage.blockmlImage = { version: 1, classes: ['Me', 'Someone else', 'Nobody'].map((name) => ({ name, samples: [] })) };
    return p;
  };
  write('face-lock', 'project.sb3', make(true));
  write('face-lock', 'fix-the-bug.sb3', make(false));
  card({
    number: 11, slug: 'face-lock', kicker: 'Stage 1B · AI + robot', title: 'Face-Lock Door', session: 'One session',
    objective: 'I can train an AI to know my face and make it unlock a cardboard door with a servo, and I can explain how it can be fooled.',
    about: 'Phones unlock when they see their owner. Here you teach the image AI three classes: <b>Me</b>, <b>Someone else</b> and <b>Nobody</b>. When the AI is more than 90% sure it is you, the green light comes on, a happy tune plays and the servo lock turns open for 3 seconds. Someone else gets a red light and a low beep. Then the class tries to fool it, because a lock that a photo can open is not a good lock.',
    learn: ['Training your own AI on <b>your</b> face: three classes, including Nobody', 'A high confidence for opening (90%): a wrong “yes” is worse than a wrong “no”', 'A servo as a lock: 0° locked, 90° open, and always lock again', 'Counting visitors with a variable', 'Testing like a security engineer: a photo, a twin, a hat, the dark'],
    applied: 'Phone face unlock, office doors and attendance machines, airport gates that compare your face with your passport.',
    realLife: 'Many phones unlock with your face; the best ones use a 3D depth camera, so a flat photo cannot fool them.',
    funFact: 'Identical twins sometimes unlock each other\'s phones. Face AI looks at shapes, and twins share their shapes.',
    kit: ['Laptop with a webcam', 'Arduino Uno + USB cable', 'Breadboard', 'SG90 servo (the lock bolt)', 'Red and green LEDs + 2 × 220 Ω', 'Buzzer', 'Jumper wires', 'A cardboard door in a frame, an ice-cream-stick bolt'],
    wiring: [['Servo (lock)', 'signal (orange)', 'pin 9'], ['Servo', 'red / brown', '5V / GND'], ['Red LED', '+ → 220 Ω →', 'pin 5'], ['Green LED', '+ → 220 Ω →', 'pin 6'], ['Buzzer', '+ / −', 'pin 8 / GND']],
    say: 'Hook: how does your phone, or a parent\'s, know it is them? Can it be fooled? Today we build a lock and then try to break it.',
    steps: [common.first + ' The trainer opens: 30+ photos of <b>Me</b> (turn a little, near and far), 30+ of <b>Someone else</b> (classmates who agree), 30+ of <b>Nobody</b> (the empty background). Train, test, Done.', 'Look at the camera: green, tune, the servo dial turns to 90 and back. Let a friend look: red.', 'Save the project: the trained model is inside it.', 'Build the door: the servo horn with a stick is the bolt behind the cardboard door.', common.connect, 'Fool test: a printed photo of you, a cap and glasses, a dark room. Write what happened and how a real lock should defend.'],
    extraSections: LAPTOP_NOTE('image AI (on the camera)'),
    bug: {
      symptom: 'After it opens once, the door never locks again.',
      hints: ['What happens after <b>wait 3 seconds</b>?', 'Which angle is locked?'],
      answer: 'After opening, the program waits 3 seconds and then does nothing: the servo stays at 90°. Add <b>servo on pin 9 to 0 degrees</b> and the green light off after the wait.',
    },
    challenges: ['A secret second key: open only for your face AND a button pressed at the same time (two-factor).', 'Three wrong faces in a row: a long alarm.', 'Change 90% to 60%. Who gets in now? Why do real locks choose a high number?'],
    troubleshoot: ['It never opens for you: more photos of Me in the same light as the door, then train again.', 'It opens for friends: more photos of Someone else, with different people.', 'It opens for the empty room: train Nobody with the empty background.'],
  });
}

// ---- Robot Pet: moods as states -------------------------------------------------------------
{
  const eyes = define('eyes %s', ['brightness'], ard.pwm(5, arg('brightness')), ard.pwm(6, arg('brightness')));
  const wag = define('wag tail %s', ['times'], repeat(arg('times'), ard.servo(9, 60), wait(0.15), ard.servo(9, 120), wait(0.15)), ard.servo(9, 90));
  // Each mood is a My Block, so the main loop reads like the pet's mood chart.
  const mood = (name, n, ...body) => define(name, [], set('mood', n), ...body);
  const sleepy = mood('be sleepy', 1, call('eyes %s', { brightness: 10 }), ard.servo(9, 90), ard.tone(12, 110), wait(0.3), ard.noTone(12), wait(1.5));
  const loved = mood('be loved', 2, call('eyes %s', { brightness: 255 }), repeat(3, ard.tone(12, 523), wait(0.1), ard.tone(12, 784), wait(0.1)), ard.noTone(12), call('wag tail %s', { times: 4 }), set('last seen', ard.millis()));
  const happy = mood('be happy', 3, call('eyes %s', { brightness: 200 }), call('wag tail %s', { times: 2 }), set('last seen', ard.millis()));
  const bored = mood('be bored', 4, call('eyes %s', { brightness: 40 }), ard.servo(9, 150), wait(0.5));
  const calm = mood('be calm', 0, call('eyes %s', { brightness: 120 }), ard.servo(9, 90), wait(0.2));
  const pet = (sleepWhenBright) => [flag, ard.setup(2, 'input pull-up'), ard.setup(5, 'LED'), ard.setup(6, 'LED'), ard.setup(12, 'buzzer'), ard.setup('A0', 'light sensor (LDR)'),
    ard.servo(9, 90), set('mood', 0), set('last seen', ard.millis()),
    forever(
      set('distance', ard.distance(7, 8)), set('light', ard.analogRead('A0')),
      ifElse(sleepWhenBright ? gt(v('light'), 300) : lt(v('light'), 300), [call('be sleepy')],
        [ifElse(pressed(2), [call('be loved')],
          [ifElse(and(gt(v('distance'), 0), lt(v('distance'), 30)), [call('be happy')],
            [ifElse(gt(sub(ard.millis(), v('last seen')), 20000), [call('be bored')], [call('be calm')])])])]))];
  const make = (bug) => project([pet(bug), sleepy, loved, happy, bored, calm, eyes, wag], { variables: ['mood', 'distance', 'light'], hidden: ['last seen'] });
  write('robot-pet', 'project.sb3', make(false));
  write('robot-pet', 'fix-the-bug.sb3', make(true));
  card({
    number: 12, slug: 'robot-pet', kicker: 'Stage 1B · Robots with feelings', title: 'Robot Pet', session: 'Two sessions',
    objective: 'I can build a cardboard robot pet with moods: happy when I come near, loved when I pat it, sleepy in the dark and bored when I ignore it.',
    about: 'A pet is not a remote-control toy: it has <b>moods</b>, and its mood decides what it does. Your pet has a distance sensor (it sees you coming), a light sensor (it knows when it is night), a button on its head (a pat), a servo tail, two glowing eyes and a buzzer voice. The program keeps its mood as a number in a variable (on the board, variables hold numbers) and checks the senses in order of importance: night first, then a pat, then someone near, then how long it has been alone.',
    learn: ['Moods as <b>states</b>: one variable holds a number for the mood now (0 calm, 1 sleepy, 2 loved, 3 happy, 4 bored)', 'Order matters: the first question that is true wins (night beats everything)', 'The <b>millis</b> block as a stopwatch: “alone for more than 20 seconds”', 'A My Block for each mood (<b>be happy</b>, <b>be sleepy</b>…), and My Blocks with inputs: <b>eyes (brightness)</b>, <b>wag tail (times)</b>', 'Three sensors and three outputs on one board, running alone with Save to board'],
    applied: 'Robot pets and companion robots for children and older people, toys that react, social robots in hospitals.',
    realLife: 'Robot dogs sold as toys wag their tails, sleep and ask for attention, using the same idea: sensors, moods and rules.',
    funFact: 'A furry robot seal called Paro is used in some care homes: it purrs and moves when stroked, and it helps people feel calm.',
    kit: ['Arduino Uno + USB cable', 'Breadboard', 'HC-SR04 distance sensor', 'Light sensor (LDR) + 10 kΩ', 'Push button', 'SG90 servo (tail)', '2 LEDs + 2 × 220 Ω (eyes)', 'Buzzer', 'Jumper wires', 'A cardboard box body, a pipe-cleaner tail, markers'],
    wiring: [['Distance sensor', 'Trig / Echo', 'pins 7 / 8'], ['Light sensor', 'divider with 10 kΩ', 'A0'], ['Button (head)', 'one leg / other leg', 'pin 2 / GND'], ['Tail servo', 'signal (orange)', 'pin 9'], ['Eye LEDs', '+ → 220 Ω →', 'pins 5 and 6'], ['Buzzer', '+ / −', 'pin 12 / GND']],
    say: 'Hook: act like a pet dog. What do you do when your owner comes home? When they pat you? At night? When nobody plays with you all day? Each one is a mood.',
    steps: [common.first + ' On the panel: cover the light sensor (sleepy), press the button (loved), move the distance slider under 30 (happy), then wait 20 seconds (bored). Watch the <b>mood</b> number: 0 calm, 1 sleepy, 2 loved, 3 happy, 4 bored.', 'Draw the pet\'s mood chart: four boxes (sleepy, loved, happy, bored) and what makes it move between them.', 'Build the body: a box with eyes cut for the LEDs, the sensor as its nose, the button on its head, the servo inside with the tail on its horn.', 'Unplug USB and wire it (the table above).', common.connect + ' Then <b>Save to board</b> and run the pet from a power bank: it lives without the laptop.', 'Pet show: each team shows all four moods, and a classmate guesses the mood from what the pet does.'],
    bug: {
      symptom: 'The pet falls asleep when you switch the light on, and wakes up in the dark.',
      hints: ['Which question decides <b>sleepy</b>?', 'Is the light number big or small in the dark?'],
      answer: 'The first question is <b>light &gt; 300</b>, so bright light makes it sleepy. The light sensor gives a <b>small</b> number in the dark: it should be <b>light &lt; 300</b>.',
    },
    challenges: ['A new mood, <b>scared</b>: something comes very close very fast (closer than 8 cm) → eyes flash and a high squeak.', 'Hunger: every 2 minutes it gets hungry and beeps until you press its button twice.', 'Add the face AI from Mimic Face: when it sees you smile, it is extra happy (laptop needed).'],
    troubleshoot: ['Always sleepy: check the light sensor wiring and the number in a bright room; change 300 to suit your room.', 'Always happy: the distance sensor sees the table; point its nose a little up.', 'The tail jitters while it is calm: that is normal for cheap servos; a short wait helps.'],
  });
}

// ---- Pages -------------------------------------------------------------------------------
for (const c of cards) write(c.slug, 'index.html', roboticsPage(c));

// The games and AI apps made for Level 1 (Class 5 already has a catching game, a race car, voice commands and a hand-up game).
const apps = stage1bAI(BASE);
const games = [...stage1bGames(BASE), ...apps];
for (const { card: c, files } of games) {
  for (const [file, p] of Object.entries(files)) write(c.slug, file, p);
  // These pages are one folder deeper than the /lessons/ games the template was made for.
  write(c.slug, 'index.html', lessonPage(c).replace("'../../editor?project_url='", "'../../../editor?project_url='").replace('<a href="../">All lessons</a>', '<a href="../">Stage 1B</a> · <a href="../../">All lessons</a>')
    .replace('▶ Basic game', apps.some((a) => a.card === c) ? '▶ Basic version' : '▶ Basic game'));
}

const reuse = (slug, kicker, title, objective) => ({ href: `../robotics/${slug}/`, kicker, title, objective });
const by = (slug) => cards.find((c) => c.slug === slug);
const strand = [
  ...games.map((g) => g.card),
  reuse('r5-ultrasonic', 'Stage 1B · Sensing · from Fundamental Robotics', 'Ultrasonic Distance Sensor', 'Measure real-world distance using sound waves.'),
  reuse('r5b-obstacle-alarm', 'Stage 1B · Sensing · from Fundamental Robotics', 'Obstacle Alarm', 'Closer than 20 cm: light and buzzer on; further than 25: off.'),
  reuse('r3-fire-alarm', 'Stage 1B · Sensing · from Fundamental Robotics', 'Buzzer + Fire Alarm', 'A flame sensor switches on an alarm.'),
  reuse('r6-parking-barrier', 'Stage 1B · Sensing · from Fundamental Robotics', 'Automatic Parking Barrier', 'Distance sensor + servo: a gate that opens for cars.'),
  by('plant-alarm'), by('smart-dustbin'),
  by('motor-driver'), by('robot-car'), by('robot-dance'), by('remote-control'), by('line-follower'), by('obstacle-car'),
  by('hand-sign-driver'), by('face-lock'), by('robot-pet'), by('sorter-arm'),
];
const intro = `<section><h2>Stage 1B: games and AI apps, then three robotics modules</h2><ul>
<li><b>Games that learn</b>: Apple Factory (train and test your own AI inspector) and Ski Slalom (lean to steer).</li>
<li><b>AI you teach</b>: Voice Notebook (a helper that listens, understands and writes) and Drone Delivery (fly with your hand, safely).</li>
<li><b>Sensing</b> (6 sessions): distance, flame, soil and the smart dustbin: robots that notice the world.</li>
<li><b>Robots that move</b> (8 sessions): a motor driver, then your own two-wheel robot car: squares, a dance, remote control, a line follower and an obstacle-avoiding car that runs without the laptop.</li>
<li><b>AI + robot</b> (7 sessions): hand signs drive the car; an AI you train opens a face-lock door; a robot pet with moods; an AI you train sorts apples with a servo arm.</li></ul>
<p class="small">No car yet? The car lessons put a <b>virtual car</b> on the stage, driven by the same blocks. With a car: Arduino Uno on USB, Chrome or Edge, <b>Connect Arduino board</b>. Safety: lift the car (wheels in the air) for the first test of every program; the teacher checks the battery wiring.</p></section>`;
fs.writeFileSync(path.join(OUT, 'index.html'), roboticsIndexPage(strand, intro, {
  title: 'Stage 1B robotics', kicker: 'BlockML Studio · CODE AI Level 1 (Explorer) · Stage 1B (Class 6)', h1: 'Stage 1B robotics: robots that sense and move',
  objective: '“My robot moves by itself.” Sensors, a smart dustbin, your first robot car, a line follower, an obstacle-avoiding car, and AI that drives and sorts.',
}));
console.log('stage-1b: index.html');

saveAnswers({ id: 'stage-1b', name: 'Stage 1B robotics (Level 1)', order: 2.6 }, [...games.map((g) => g.card), ...cards], (c) => `/lessons/stage-1b/${c.slug}/`);
