// CODE AI Level 3, Stage 3B: the new robotics lessons (PLAN §15.41 phase 2). Line sensors and
// wheel encoders through the Uno (firmware 6), PID, a maze, a robot arm, chassis design and
// soldering. Fields as in pi-lessons-3a.mjs; a run's `sim` names the virtual world (pi/codeai/sim.py).
// test/pi-lessons-3b.test.js runs every program and fix-the-bug version on the virtual car.
import { PI_KIT } from './pi-lessons-3a.mjs';
import { CAR_KIT, CAR_WIRING, CAR_SAFETY } from './pi-lessons-3b.mjs';

const CAR_PI = 'On the car: the Raspberry Pi with a USB-C power bank (5 V, 3 A), and the Uno on the Pi\'s USB';
const TAPE = 'Black insulating tape (19 mm) on a light floor or white chart paper: an oval about 1.7 m × 1 m';
const LINE_ARRAY = 'A 5-sensor IR line array with analog outputs (or 5 TCRT5000 modules), fixed under the nose, 5–10 mm above the floor';
const ENCODER_KIT = '2 IR slot sensors (LM393 "speed sensor" modules) and 2 encoder discs with 20 slots, on the TT motor shafts';
const FW6 = 'The line array and the encoders need <b>CODE AI firmware 6</b> on the Uno. Once per Uno: open BlockML Studio, add the Arduino blocks, Connect, press <b>Prepare board</b>.';

export const LINE_WIRING = [
  ['Line array', 'VCC / GND', 'Uno 5V / GND'],
  ['Line array', 'OUT1 (left) … OUT5 (right)', 'Uno A4, A3, A2, A1, A0 (as in Level 2: A0 on the right)'],
];
export const ENCODER_WIRING = [
  ['Left slot sensor', 'VCC / GND / D0', 'Uno 5V / GND / pin 2'],
  ['Right slot sensor', 'VCC / GND / D0', 'Uno 5V / GND / pin 8'],
];

// ---- Module 2: Line following ---------------------------------------------------------------
export const LINE_FOLLOWING = [
  {
    slug: 'ir-line-sensors', title: 'Five Eyes on the Floor: IR Line Sensors', sessions: 2,
    objective: 'I can read a five-sensor IR array through the Uno, choose a threshold, and make the car follow a line with proportional steering.',
    about: 'In Level 2 the rover followed a line with five IR sensors, programmed in blocks. Now the Pi does the thinking in Python and the Uno reads the sensors. Each sensor shines infrared light at the floor: a light floor reflects a lot, black tape very little, so the reading is <b>low on the floor and high on the tape</b>. The program turns five numbers into one: <b>where is the line?</b> −2 is far left, 0 is the middle, +2 far right. Then it steers by an amount proportional to that: <code>turn = KP * position</code>. With firmware 6 the Uno sends all five readings in one message, so the car decides about 40 times a second.',
    learn: ['How an IR line sensor works: reflected infrared light', '<code>car.line()</code>: five readings, left to right, 0–1023', 'A threshold: choosing the number between floor and tape', 'A weighted average: five sensors become one position', 'Proportional steering and lost-line recovery, without a camera'],
    applied: 'Warehouse robots and hospital delivery carts follow lines or magnetic tape on the floor: cheap, reliable, and they work in the dark.',
    realLife: 'Robot competitions (like the line-follower races at school robotics festivals) are won by the team that tunes its sensors and its KP best, not the fastest motors.',
    funFact: 'Your TV remote uses the same kind of infrared light. Point it at your phone camera and press a button: the camera sees the light your eyes cannot.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, LINE_ARRAY, TAPE],
    wiring: [...CAR_WIRING, ...LINE_WIRING],
    safety: [...CAR_SAFETY, FW6],
    code: `# Follow the line with five IR sensors under the nose
import time
from codeai import Uno, Car

BASE = 55          # speed on a straight (%)
KP = 15            # how hard to steer for each step the line is off-centre
DARK = 500         # above this, a sensor is over the black tape
WEIGHTS = [-2, -1, 0, 1, 2]   # left ... right
DRIVE_FOR = 60     # seconds

car = Car(Uno())

def line_position(readings):
    """Where the tape is: -2 (far left) ... 0 (middle) ... +2 (far right), or None if lost."""
    on = [1 if r > DARK else 0 for r in readings]
    if sum(on) == 0:
        return None
    return sum(w * o for w, o in zip(WEIGHTS, on)) / sum(on)

last = 0           # where the line was last seen
loops = lost = 0
start = time.monotonic()
while time.monotonic() - start < DRIVE_FOR:
    position = line_position(car.line())
    loops += 1
    if position is None:                  # lost: turn towards where it was last seen
        lost += 1
        side = 1 if last > 0 else -1
        car.drive(45 * side, -45 * side)
    else:
        last = position
        turn = KP * position
        car.drive(BASE + turn, BASE - turn)
    car.wait(0.02)
car.stop()
print(f"{loops / DRIVE_FOR:.0f} decisions a second, lost the line in {lost} of {loops}")
`,
    runs: [{ sim: 'line', speed: 4, expect: [/VIRTUAL: lap 1 after 2\d\.\d s/, /VIRTUAL: lap 2 after/, /(3\d|4\d) decisions a second/, /, 0 bumps, 2 laps/] },
      { sim: 'track', speed: 4, expect: [/VIRTUAL: lap 1 after/, /, 0 bumps, 1 lap/] }],
    extraPrograms: [{ file: 'line_test.py', title: 'Part 1 program: line_test.py', about: 'Prints the five readings and a picture of them, twice a second: <code>#</code> for a sensor over the tape. No driving (the guard is off), so you can slide the car across the tape by hand.', code: `# Look at the five line sensors: slide the car slowly across the tape by hand
import time
from codeai import Uno, Car

DARK = 500
car = Car(Uno(), guard=0)     # guard=0: the wheels never turn in this program

for i in range(20):
    readings = car.line()
    picture = " ".join("#" if r > DARK else "." for r in readings)
    print(f"{picture}   {readings}")
    time.sleep(0.5)
`, runs: [{ sim: 'line', speed: 10, expect: [/\. \. # \. \.   \[\d+, \d+, \d+, \d+, \d+\]\n/] }] }],
    plan: [
      { title: 'Part 1', say: 'What does the car see?', steps: [
        'Fix the line array under the nose, 5–10 mm above the floor, and wire it (battery off). Press Prepare board once if the Uno has an older firmware.',
        'Run <code>line_test.py</code>. Slide the car slowly across the tape by hand. Write the readings on the floor and on the tape in your design notes.',
        'Choose <code>DARK</code>: a number halfway between floor and tape. Try it on your floor, in sunlight and in a dark corner. Does it still work?',
        'Lift the car 3 cm higher. What happens to the readings? Why does the height matter?',
      ] },
      { title: 'Part 2', say: 'Five numbers become one decision.', steps: [
        'Work out <code>line_position()</code> on paper for <code>. # # . .</code> and <code>. . . . #</code>. Then run it in the virtual line world and check.',
        'Run the follower in the virtual world: how long is a lap? Try KP = 5, 15 and 40.',
        'On the real track (safety officer ready): start with BASE = 45. Find the best KP and BASE, and time three laps.',
        'Compare with the camera follower from the last module: which is faster? Which works in the dark? Write two reasons each.',
        'Open the 🐞 version in the virtual world. What does the car do, and why?',
      ] },
    ],
    bug: {
      symptom: 'The car drives off the tape at once, wanders across the floor and hits the wall. It never "loses" the line.',
      hints: ['Run <code>line_test.py</code> with the 🐞 version\'s rule: which sensors does it think are on the tape?', 'Is the tape a high reading or a low one?'],
      answer: 'The 🐞 version says <code>r &lt; DARK</code>: it treats the <b>floor</b> as the line. Four sensors are always "on the line" (the floor around the tape), so the position points away from the real tape and the car steers off it. The tape is dark, which reflects little light: a <b>high</b> reading. <code>r &gt; DARK</code> is right.',
      change: ['1 if r > DARK else 0', '1 if r < DARK else 0'],
      run: { sim: 'line', speed: 4, expect: [/, [1-9] bumps?, 0 laps/] },
    },
    challenges: ['Make BASE smaller when the line is far off-centre (slow down in bends) and see if the lap gets faster.', 'Calibrate by itself: at the start, spin slowly for 2 seconds, keep the lowest and highest reading of each sensor, and set DARK halfway.', 'Use the readings, not just on/off: a weighted average of how dark each sensor is gives a smoother position.'],
    fromBlocks: [['read line sensors (My Block, Level 2)', 'readings = car.line()', 'One message to the Uno gives all five readings, left to right.'], ['find line error (My Block)', 'position = line_position(readings)', 'The same weighted average: Σ weight × on ÷ Σ on.'], ['set motors left (150 − correction) right (150 + correction)', 'car.drive(BASE + turn, BASE - turn)', 'Speeds are in % now, and the Pi decides while the Uno drives.']],
    words: [['IR line sensor', 'shines infrared at the floor and measures the reflection'], ['threshold', 'the number that separates floor from tape'], ['weighted average', 'each sensor\'s vote counts by where it is'], ['car.line()', 'the five readings, left to right'], ['lost line', 'no sensor sees the tape: turn to where it was']],
  },
  {
    slug: 'wheel-encoders', title: 'Wheel Encoders: How Far, How Fast', sessions: 2,
    objective: 'I can count encoder slots to measure how far and how fast each wheel turns, and make the car stop after exactly 1 metre.',
    about: 'Telling a motor "60%" does not tell you how fast the wheel turns: a weak battery, a heavy load or a carpet change it. An <b>encoder</b> measures what really happens. A disc with 20 slots turns with the wheel; an IR slot sensor sees light through each slot, and the Uno counts every flash (firmware 6 counts with interrupts, so it never misses one, even while it is busy). One turn of a 65 mm wheel is 20.4 cm, so <b>one slot ≈ 1 cm</b>. Count slots: you know the distance. Count slots in one second: you know the speed. Today the car drives exactly 1 metre, and you find out how different your two "identical" motors really are.',
    learn: ['How an encoder works: slots, light and counting', '<code>car.counts()</code> and <code>reset=True</code>', 'Distance = slots × cm per slot; speed = distance ÷ time', 'Open loop (power only) and closed loop (measure, then act)', 'Slowing down before the target, so the car does not roll past'],
    applied: 'Every robot arm, 3D printer and CNC machine measures its motors with encoders, so that it knows exactly where it is.',
    realLife: 'A car\'s speedometer and the ABS brakes count wheel pulses too: ABS sees a wheel stop turning (locked) and lets the brake off for a moment.',
    funFact: 'The Mars rovers measure how far they drove with wheel counts AND with camera pictures: on sand the wheels slip, so the counts say they drove further than they did.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, ENCODER_KIT, 'Measuring tape, masking tape for start and finish marks'],
    wiring: [...CAR_WIRING, ...ENCODER_WIRING],
    safety: [...CAR_SAFETY, FW6, 'Fix the slot sensors so the disc turns freely through the gap without touching. Check by turning the wheel slowly by hand.'],
    code: `# Drive exactly 1 metre, measured by the wheel encoders
import time
from codeai import Uno, Car
from codeai.car import CM_PER_SLOT

TARGET_CM = 100
SLOW_FOR = 15      # the last 15 cm slowly, so the car does not roll past
MAX_SECONDS = 20   # safety: never drive longer than this, whatever the counts say

car = Car(Uno())
car.counts(reset=True)
start = time.monotonic()
while time.monotonic() - start < MAX_SECONDS:
    left, right = car.counts()
    travelled = (left + right) / 2 * CM_PER_SLOT
    if travelled >= TARGET_CM:
        break
    if TARGET_CM - travelled < SLOW_FOR:
        car.forward(35)
    else:
        car.forward(60)
    car.wait(0.02)
car.stop()
car.wait(1)                     # let it roll to a stop
left, right = car.counts()
print(f"Left wheel:  {left} slots = {left * CM_PER_SLOT:.1f} cm")
print(f"Right wheel: {right} slots = {right * CM_PER_SLOT:.1f} cm")
print(f"The car went {(left + right) / 2 * CM_PER_SLOT:.1f} cm")
`,
    runs: [{ sim: 'floor', speed: 4, expect: [/The car went 10[0-4]\.\d cm/, /VIRTUAL: it ended 10[0-4] cm ahead and \d+\.\d cm to the right/, /, 0 bumps/] }],
    extraPrograms: [{ file: 'speed_table.py', title: 'Part 2 program: speed_table.py', about: 'The car on a box, wheels in the air: each power for 2 seconds, and the speed each wheel really reaches. The wheels turn opposite ways, so on the floor it would only turn on the spot.', code: `# How fast does each wheel turn at each power? (car on a box, wheels in the air)
from codeai import Uno, Car
from codeai.car import CM_PER_SLOT

car = Car(Uno())
print("power   left    right   (cm per second)")
for power in range(10, 101, 10):
    car.spin_left(power)        # wheels in opposite directions: on the floor it turns on the spot
    car.wait(1)                 # let the motors reach their speed
    car.counts(reset=True)
    car.wait(1)
    left, right = car.counts()
    print(f"{power:4}%  {left * CM_PER_SLOT:6.1f}  {right * CM_PER_SLOT:6.1f}")
car.stop()
`, runs: [{ sim: 'floor', speed: 10, expect: [/  10%     0\.0     0\.0\n/, /  20%     0\.0     0\.0\n/, / 100% +(3[89]|4[01])\.\d +(3[89]|4[01])\.\d\n/] }] }],
    plan: [
      { title: 'Part 1', say: 'One slot, one centimetre.', steps: [
        'Fit the discs and slot sensors and wire them (battery off). Turn a wheel slowly by hand: the sensor\'s small LED flashes at every slot.',
        'Put two tape marks 1 m apart. Run the program with the car at the first mark (safety officer ready). Where does it stop? Measure it.',
        'The program printed two different numbers for the wheels. Which wheel turned more? Look at where the car ended: did it drive straight?',
        'Remove <code>SLOW_FOR</code> (make it 0) and run again. How far past 1 m does it roll? Why?',
      ] },
      { title: 'Part 2', say: 'Two "identical" motors are not identical.', steps: [
        'Put the car on a box, wheels in the air. Run <code>speed_table.py</code> and copy the table into your notes.',
        'Draw a graph: power across, speed up. Where does each wheel start to turn? (That is the <b>stall</b> power from Stage 3A, now measured.)',
        'Use the graph: which power gives 20 cm/s on each wheel? Write both numbers down.',
        'Make the car drive 2 m and back again by turning on the spot (count the slots for a half turn first).',
        'Open the 🐞 version in the virtual floor. What happens?',
      ] },
    ],
    bug: {
      symptom: 'The car does not stop at 1 metre: it drives on until it hits the wall.',
      hints: ['Print <code>travelled</code> in the loop: does it ever get big?', 'What does <code>reset=True</code> do, and how often is it called in the 🐞 version?'],
      answer: 'The 🐞 version reads <code>car.counts(reset=True)</code> inside the loop. Every reading starts the count again from 0, so <code>travelled</code> is only the last 2 cm and never reaches 100. Reset once before driving, and read without reset in the loop. Only <code>MAX_SECONDS</code> stops it in the end: that is why a robot program always has a time limit.',
      change: ['    left, right = car.counts()\n', '    left, right = car.counts(reset=True)\n'],
      run: { sim: 'floor', speed: 4, expect: [/VIRTUAL: bump! The car hit the wall/] },
    },
    challenges: ['Measure the real distance per slot: drive 50 slots and measure with a tape. Is it 1.02 cm on your car? Put your number in the program.', 'Drive in a square of 50 cm sides using only the encoders for the sides and the turns.', 'A speedometer: print the car\'s speed every half second while you drive it with the phone remote.'],
    words: [['encoder', 'a sensor that counts how far a wheel or shaft has turned'], ['slot', 'one gap in the disc: one count, about 1 cm'], ['car.counts(reset=True)', 'the counts, then start again from 0'], ['open loop', 'set the power and hope'], ['closed loop', 'measure, compare with the goal, correct']],
  },
  {
    slug: 'pid-speed', title: 'PID: Drive Straight with Encoders', sessions: 2,
    objective: 'I can explain P, I and D, and use a PID controller on each wheel so the car drives straight, even when a motor gets weaker.',
    about: 'The last lesson showed that the same power makes two wheels turn at different speeds, so the car curves. The fix is a controller that measures and corrects, many times a second. Imagine a <b>ghost</b> that moves exactly 15 cm every second. Each wheel chases its own ghost. <b>P</b> (proportional): the further behind, the more power. <b>I</b> (integral): the longer it has been behind, the more power, so a weak motor slowly gets all the extra it needs. <b>D</b> (derivative): if it is catching up fast, ease off, so it does not overshoot. Together: <code>power = BASE + KP × error + KI × total + KD × change</code>. This one line is in drones, ovens, cruise control and every robot arm.',
    learn: ['Error: how far a wheel is behind where it should be', 'P, I and D, and what each one fixes', 'A class with memory: <code>WheelPID</code> keeps its own total and last error', 'Tuning: start with P, add I, add a little D', 'Testing with a fault: a motor that gets weak halfway'],
    applied: 'PID controllers keep drones level in the wind, hold an oven at 180 °C, and keep a 3D printer\'s nozzle at exactly 210 °C.',
    realLife: 'A car\'s cruise control is a PID controller: up a hill the speed drops (error), so it opens the throttle more and more until the speed is back.',
    funFact: 'PID was worked out about 100 years ago by Nicolas Minorsky, who watched how a helmsman steers a ship: he looks at how far off course the ship is, for how long, and how fast it is turning.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, ENCODER_KIT, 'Masking tape and a 2 m straight line on the floor'],
    wiring: [...CAR_WIRING, ...ENCODER_WIRING],
    safety: [...CAR_SAFETY, FW6],
    code: `# PID: each wheel chases a "ghost" that moves at exactly SPEED cm/s, so the car drives straight
from codeai import Uno, Car
from codeai.car import CM_PER_SLOT

SPEED = 15         # cm per second
DRIVE_FOR = 10     # seconds
BASE = 50          # a first guess of the power for that speed (%)
KP, KI, KD = 4.0, 2.0, 1.0
DT = 0.1           # seconds between decisions

class WheelPID:
    """Works out one wheel's power from how far it is behind its ghost."""
    def __init__(self):
        self.total = 0.0           # I: the error added up over time
        self.last_error = 0.0
    def power(self, error):
        self.total += error * DT
        change = (error - self.last_error) / DT    # D: how fast the error is changing
        self.last_error = error
        return BASE + KP * error + KI * self.total + KD * change

left_pid = WheelPID()
right_pid = WheelPID()
car = Car(Uno())
car.counts(reset=True)
steps = int(DRIVE_FOR / DT)
for step in range(1, steps + 1):
    ghost = SPEED * step * DT                     # where both wheels should be now (cm)
    left, right = car.counts()
    left_error = ghost - left * CM_PER_SLOT        # cm behind the ghost
    right_error = ghost - right * CM_PER_SLOT
    car.drive(left_pid.power(left_error), right_pid.power(right_error))
    if step % 10 == 0:
        print(f"{step * DT:4.0f} s  ghost {ghost:5.1f} cm  left {left_error:+5.1f}  right {right_error:+5.1f}")
    car.wait(DT)
car.stop()
car.wait(1)
left, right = car.counts()
print(f"Left {left * CM_PER_SLOT:.0f} cm, right {right * CM_PER_SLOT:.0f} cm (the ghost: {SPEED * DRIVE_FOR} cm)")
`,
    runs: [{ sim: 'floor', speed: 4, expect: [/  10 s  ghost 150\.0 cm  left +[+-][01]\.\d  right +[+-][01]\.\d\n/, /Left 15\d cm, right 15\d cm/, /VIRTUAL: it ended 15\d cm ahead and [0-2]\.\d cm to the/] },
      { sim: 'floor', speed: 4, env: { CODEAI_SIM_FAULT: 'left-motor-weak' }, expect: [/  10 s  ghost 150\.0 cm  left +[+-][01]\.\d/, /Left 15\d cm, right 15\d cm/] }],
    extraPrograms: [{ file: 'p_only.py', title: 'Part 2 program: p_only.py, P alone', about: 'The same controller with KI and KD set to 0, and the left motor made weak after 5 seconds (in the virtual world: <code>CODEAI_SIM_FAULT=left-motor-weak</code>; on the real car, hold a finger lightly on the left wheel). Watch the left error: P alone never gets it back to 0.', code: `# P alone: the weak wheel stays behind (run with CODEAI_SIM_FAULT=left-motor-weak)
from codeai import Uno, Car
from codeai.car import CM_PER_SLOT

SPEED, DRIVE_FOR, BASE, DT = 15, 10, 50, 0.1
KP = 4.0

car = Car(Uno())
car.counts(reset=True)
for step in range(1, int(DRIVE_FOR / DT) + 1):
    ghost = SPEED * step * DT
    left, right = car.counts()
    left_error = ghost - left * CM_PER_SLOT
    right_error = ghost - right * CM_PER_SLOT
    car.drive(BASE + KP * left_error, BASE + KP * right_error)
    if step % 10 == 0:
        print(f"{step * DT:4.0f} s  left {left_error:+5.1f}  right {right_error:+5.1f}")
    car.wait(DT)
car.stop()
`, runs: [{ sim: 'floor', speed: 4, env: { CODEAI_SIM_FAULT: 'left-motor-weak' }, expect: [/  10 s  left +\+[3-9]\.\d  right +[+-][0-2]\.\d\n/, /VIRTUAL: it ended \d+ cm ahead and (1[5-9]|[2-4]\d)\.\d cm to the left/] }] }],
    plan: [
      { title: 'Part 1', say: 'Measure, compare, correct: ten times a second.', steps: [
        'Run the program in the virtual floor world. Read the table: how many cm is each wheel ever behind its ghost? Where did the car end?',
        'Set KI and KD to 0 (P only). Run again. Then KP = 1 and KP = 15. What does each one do? Write a sentence for each.',
        'On the real car, on a 2 m straight tape line (safety officer ready): run the PID program. How far from the line does it end? Then run last lesson\'s program with the same power on both wheels and compare.',
        'Draw the ghost and one wheel on a graph: time across, cm up.',
      ] },
      { title: 'Part 2', say: 'P, I and D each fix something different.', steps: [
        'Run <code>p_only.py</code> with the left motor weakened (the virtual fault, or a finger lightly on the real wheel). The left error stays above 0: why can P alone never fix it?',
        'Now run the full PID with the same fault. What does I do? Explain in one sentence: "I adds up …"',
        'Make KD = 5. Does the car jerk? D reacts to every jump of one slot, so too much D makes it nervous.',
        'Find your best KP, KI and KD on the real car. Record them with the floor, the battery level and the result.',
        'Open the 🐞 version in the virtual floor. What does the car do?',
      ] },
    ],
    bug: {
      symptom: 'At the end the program says both wheels went about 154 cm, just right. But the car is almost where it started: it spun round on the spot.',
      hints: ['Watch the left wheel in the virtual window (or on the box, wheels in the air): which way does it turn?', 'If the left wheel is 3 cm behind the ghost, is <code>left_error</code> positive or negative in the 🐞 version? What does that do to the power?', 'Can one slot sensor tell forwards from backwards?'],
      answer: 'The 🐞 version works out <code>left_error = left * CM_PER_SLOT - ghost</code>: behind the ghost gives a <b>negative</b> error, so the controller takes power away just when the wheel needs more, until the power is below 0 and the wheel turns <b>backwards</b>. A single slot sensor counts a slot either way, so the counts still go up and the program thinks the wheel is catching up. Two lessons: error is always <b>goal − measured</b>; and a sensor can fool you, so check with your eyes (or a second sensor: real robots use two-channel "quadrature" encoders that know the direction).',
      change: ['    left_error = ghost - left * CM_PER_SLOT        # cm behind the ghost\n', '    left_error = left * CM_PER_SLOT - ghost        # cm behind the ghost\n'],
      run: { sim: 'floor', speed: 4, expect: [/  1 s  ghost  15\.0 cm  left -\d+\.\d/, /Left 15\d cm, right 15\d cm/, /VIRTUAL: it ended ([0-9]|[1-3]\d) cm ahead/] },
    },
    challenges: ['Use the same WheelPID for turning: make the car turn exactly 90° by giving the wheels ghosts that go in opposite directions.', 'Limit the total (anti-windup): if the car is held still for 3 seconds, the I term grows huge and the car jumps forward when you let go. Stop the total growing above 20.', 'Speed profiles: make the ghost speed up gently for 1 second at the start and slow down at the end, so the car never jerks.'],
    words: [['error', 'goal − measured: how far behind'], ['P', 'proportional: more power the further behind'], ['I', 'integral: more power the longer it has been behind'], ['D', 'derivative: less power when catching up fast'], ['tuning', 'finding good KP, KI, KD by testing']],
  },
];

// ---- Module 3: Mazes --------------------------------------------------------------------------
const SIDE_SONAR = 'A second HC-SR04 on the right side of the car, looking right (a small bracket or a folded card)';
export const MAZE = [
  {
    slug: 'wall-maze', title: 'Escape the Maze: the Right-Hand Rule', sessions: 2,
    objective: 'I can make the car escape a maze by keeping its right side near the wall, with a second distance sensor and a state for each situation.',
    about: 'Put your right hand on the wall of a maze and never take it off: you will walk out (if the exit is on a wall connected to the start). That is the <b>right-hand rule</b>, and a robot can follow it with two distance sensors: one looking ahead, one looking right. Three situations, three actions: a wall ahead → turn left on the spot; an opening on the right → go round the corner to the right; otherwise → follow the wall at 16 cm with proportional steering. The finish is a green mat: all five floor sensors see it as dark.',
    learn: ['The right-hand rule, and when it fails (an island in the middle)', 'A second sensor on the side: <code>car.right_distance_cm()</code>', 'Three situations, checked in the right order', 'Following a wall with P control: keep the distance at 16 cm', 'Limiting a correction: <code>max(-25, min(25, turn))</code>'],
    applied: 'Robot vacuum cleaners follow walls to clean along the skirting, and rescue robots explore buildings the same way when there is no map.',
    realLife: 'Micromouse is a world-wide competition where tiny robots explore a maze, then race to the centre. The fastest do it in under 5 seconds.',
    funFact: 'The hedge maze at Hampton Court in England (planted around 1690) can be solved with the right-hand rule, but many modern mazes have islands so that it does not work.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, SIDE_SONAR, LINE_ARRAY, 'Cardboard walls about 15 cm high, corridors 50 cm wide, and a green paper exit mat'],
    wiring: [...CAR_WIRING, ['2nd HC-SR04 (right side)', 'VCC / Trig / Echo / GND', 'Uno 5V / pin 12 / pin 13 / GND'], ...LINE_WIRING],
    safety: [...CAR_SAFETY, FW6, 'Build the walls so they cannot fall on the car or on hands: tape them to the floor or lean them on books.'],
    code: `# Escape the maze: keep your right hand on the wall
import time
from codeai import Uno, Car

BASE = 50          # speed (%)
WALL_CM = 16       # keep the right wall this far away
KP = 3             # steering per cm off
OPEN_CM = 35       # further than this on the right: an opening
MAX_SECONDS = 120

car = Car(Uno())

def on_the_mat():
    return all(r > 400 for r in car.line())   # the green mat under all five floor sensors

start = time.monotonic()
turns = {"left": 0, "right": 0}
state = "follow"
while time.monotonic() - start < MAX_SECONDS and not on_the_mat():
    front = car.distance_cm()
    right = car.right_distance_cm()
    if 0 < front < 18:                       # a wall ahead: turn left on the spot
        if state != "left":
            turns["left"] += 1
        state = "left"
        car.drive(-45, 45)
    elif right == 0 or right > OPEN_CM:      # an opening on the right: go round the corner
        if state != "right":
            turns["right"] += 1
        state = "right"
        car.drive(60, 30)
    else:                                    # follow the wall
        state = "follow"
        turn = KP * (right - WALL_CM)
        turn = max(-25, min(25, turn))
        car.drive(BASE + turn, BASE - turn)
    car.wait(0.02)
car.stop()
seconds = time.monotonic() - start
print("Out!" if on_the_mat() else "Still in the maze.", f"{seconds:.0f} s, {turns['left']} left turns, {turns['right']} right turns")
`,
    runs: [{ sim: 'maze', speed: 8, expect: [/Out! \d+ s, \d+ left turns, \d+ right turns/, /, 0 bumps/] }],
    plan: [
      { title: 'Part 1', say: 'One hand on the wall.', steps: [
        'Walk a paper maze with a finger on the right wall. Does it always get out? Draw a maze where it does not (an island).',
        'Fit the second distance sensor on the right side, and wire it (battery off). Print both distances while you move a book near each.',
        'Run the program in the virtual maze. Watch the map: where does the car turn left, where right?',
        'Why must the "wall ahead" check come first? Swap the first two checks and watch what happens at a corner.',
      ] },
      { title: 'Part 2', say: 'Build it, then beat it.', steps: [
        'Build a cardboard maze with 50 cm corridors (one per two groups). Run the car on it, safety officer ready.',
        'Tune WALL_CM and KP for your walls. Cardboard is softer than the virtual walls: do the echoes change?',
        'Time three runs. Then make it the <b>left</b>-hand rule (move the sensor, change three lines). Which is faster in your maze?',
        'Open the 🐞 version in the virtual maze. What does the car do near the first wall?',
      ] },
    ],
    bug: {
      symptom: 'The car steers into the wall on its right, bumps it and stays there until the time runs out.',
      hints: ['If the wall is 25 cm away (too far), which way should the car steer? Which way does the 🐞 version steer?', 'Work out <code>turn</code> for right = 25 in both versions.'],
      answer: 'The 🐞 version works out <code>turn = KP * (WALL_CM - right)</code>. Too far from the wall now gives a negative turn, which steers left, further away, until the opening check takes over and the car swings right into the wall. Steering must make the error smaller: too far from the right wall → steer right → <code>KP * (right - WALL_CM)</code> is positive → the left wheel goes faster.',
      change: ['        turn = KP * (right - WALL_CM)', '        turn = KP * (WALL_CM - right)'],
      run: { sim: 'maze', speed: 8, expect: [/Still in the maze\./, /, [1-9] bumps?/] },
    },
    challenges: ['A dead-end detector: if the car turns left twice in a row within 2 seconds, it is in a dead end. Count them.', 'Map it: record each turn and the encoder distance between turns, and draw the maze on paper from the numbers.', 'Make the car escape the maze with an island (add a box in the virtual world or a cardboard island): what extra rule does it need?'],
    words: [['right-hand rule', 'keep the wall on your right and you get out'], ['car.right_distance_cm()', 'the second sensor, looking right'], ['state', 'which situation the robot is in now'], ['max(-25, min(25, turn))', 'never steer harder than 25'], ['island', 'a wall not joined to the others: wall following can circle it for ever']],
  },
  {
    slug: 'line-maze', title: 'Line Maze: Explore, Remember, Race', sessions: 2,
    objective: 'I can make the car explore a line maze, remember every turn in a list, shorten the list by removing dead ends, and race the short way.',
    about: 'This is a classic robotics competition. The maze is made of tape: junctions, corners and dead ends. In <b>run 1</b> the car explores with the right-hand rule and writes down every turn: <code>R</code>, <code>S</code> (straight), <code>L</code>, and <code>B</code> (back: a U-turn at a dead end). A dead end means the turn before it and the turn after it were a mistake together, so <code>R B R</code> can be replaced by one turn with the same total angle (90 + 180 + 90 = 360°: straight on). The list gets shorter while the car explores. In <b>run 2</b> the car takes only the short way, faster.',
    learn: ['Junctions from five sensors: watch both sides all the way across, then decide', 'A list as a memory: <code>turns.append(choice)</code>', 'Shortening a path by adding angles: <code>(a + 180 + b) % 360</code>', 'Turning onto a new line, then leaving the junction before looking again', 'Saving the result in a file for the next run'],
    applied: 'Warehouse and hospital robots learn a building once and then take the shortest route every time; your phone\'s maps app shortens routes in a similar way.',
    realLife: 'Line maze races are part of many robotics festivals: the explore run counts a little, the race run counts most.',
    funFact: 'The trick of adding the angles is the same maths a ship\'s navigator uses: turning right 90° and then right again 90° is the same as turning 180°.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, LINE_ARRAY, ENCODER_KIT, 'Black tape on a 50 cm grid (a maze like the virtual one), and a 16 cm square of green paper at the finish'],
    wiring: [...CAR_WIRING, ...LINE_WIRING, ...ENCODER_WIRING],
    safety: [...CAR_SAFETY, FW6],
    code: `# Line maze, run 1: explore with the right-hand rule, remember every turn, cut out the dead ends
import time
from codeai import Uno, Car
from codeai.car import CM_PER_SLOT

BASE = 40          # slow while exploring (%)
KP = 12
DARK = 500
WEIGHTS = [-2, -1, 0, 1, 2]
MAX_SECONDS = 300

car = Car(Uno())

def seen():
    """Which of the five sensors see tape: a list like [0, 0, 1, 1, 0], left to right."""
    return [1 if r > DARK else 0 for r in car.line()]

def forward_cm(cm):
    """Drive straight ahead for \`cm\`, measured by the encoders. On the way, watch for lines
    on the left and the right: (left, right) says if a branch was seen."""
    left = right = 0
    car.counts(reset=True)
    car.forward(BASE)
    while sum(car.counts()) / 2 * CM_PER_SLOT < cm:
        s = seen()
        left, right = left or s[0], right or s[4]
        car.wait(0.01)
    car.stop()
    return left, right

def follow(s):
    """Proportional steering on the line, as in the line-sensor lesson."""
    position = sum(w * o for w, o in zip(WEIGHTS, s)) / sum(s)
    t = KP * position
    car.drive(BASE + t, BASE - t)

def spin(direction):
    """Turn on the spot onto the next line: 1 = right, -1 = left."""
    car.drive(40 * direction, -40 * direction)
    while seen()[2]:                   # first leave the line we are on
        car.wait(0.01)
    while not seen()[2]:               # then turn until the middle sensor finds the next one
        car.wait(0.01)
    car.stop()
    car.wait(0.3)                      # let it stop turning

def leave_junction():
    """Follow the new line for 6 cm without looking for junctions."""
    car.counts(reset=True)
    while sum(car.counts()) / 2 * CM_PER_SLOT < 6:
        s = seen()
        if any(s):
            follow(s)
        car.wait(0.01)

def turn(choice):
    if choice == "L":
        spin(-1)
    elif choice == "R":
        spin(1)
    elif choice == "B":
        spin(1)                        # a U-turn: round to the right until the line comes back

ANGLE = {"S": 0, "R": 90, "B": 180, "L": 270}
NAME = {0: "S", 90: "R", 180: "B", 270: "L"}

def shorten(path):
    """A turn, a U-turn and a turn ("R B R") together are one turn: add up the angles."""
    while len(path) >= 3 and path[-2] == "B":
        total = (ANGLE[path[-3]] + 180 + ANGLE[path[-1]]) % 360
        path[-3:] = [NAME[total]]
    return path

def choose(left, straight, right):
    if right:                          # the right-hand rule
        return "R"
    if straight:
        return "S"
    if left:
        return "L"
    return "B"                         # a dead end

turns, short = [], []
start = time.monotonic()
while time.monotonic() - start < MAX_SECONDS:
    s = seen()
    if s[0] or s[4] or not any(s):     # a junction, a corner or the end of a line
        more_left, more_right = forward_cm(8)   # the wheels are now over the junction
        left, right = s[0] or more_left, s[4] or more_right
        s = seen()
        if all(s):                     # still dark everywhere: the finish mat
            break
        choice = choose(left, any(s[1:4]), right)
        turns.append(choice)
        short = shorten(short + [choice])
        turn(choice)
        leave_junction()
        continue
    follow(s)
    car.wait(0.01)
car.stop()
print("Every turn:", " ".join(turns))
print("The short way:", " ".join(short))
with open("maze_path.txt", "w") as f:
    f.write(" ".join(short))
print(f"Explored in {time.monotonic() - start:.0f} s")
`,
    runs: [{ sim: 'line-maze', speed: 6, expect: [/Every turn: R S B R B R R R R B R R S R B L R L\n/, /The short way: S R S R L L\n/, /, 0 bumps/], made: ['maze_path.txt'] }],
    extraPrograms: [{ file: 'maze_race.py', title: 'Part 2 program: maze_race.py', about: 'Run 2: it reads the short way from <code>maze_path.txt</code> (run 1 wrote it) and takes one turn of the plan at each junction. Put the car back at the start first.', code: `# Line maze, run 2: the race. Take the short way that run 1 saved in maze_path.txt
import time
from codeai import Uno, Car
from codeai.car import CM_PER_SLOT

BASE = 55          # faster now: no exploring
KP = 12
DARK = 500
WEIGHTS = [-2, -1, 0, 1, 2]
MAX_SECONDS = 300

car = Car(Uno())

def seen():
    """Which of the five sensors see tape: a list like [0, 0, 1, 1, 0], left to right."""
    return [1 if r > DARK else 0 for r in car.line()]

def forward_cm(cm):
    """Drive straight ahead for \`cm\`, measured by the encoders. On the way, watch for lines
    on the left and the right: (left, right) says if a branch was seen."""
    left = right = 0
    car.counts(reset=True)
    car.forward(BASE)
    while sum(car.counts()) / 2 * CM_PER_SLOT < cm:
        s = seen()
        left, right = left or s[0], right or s[4]
        car.wait(0.01)
    car.stop()
    return left, right

def follow(s):
    """Proportional steering on the line, as in the line-sensor lesson."""
    position = sum(w * o for w, o in zip(WEIGHTS, s)) / sum(s)
    t = KP * position
    car.drive(BASE + t, BASE - t)

def spin(direction):
    """Turn on the spot onto the next line: 1 = right, -1 = left."""
    car.drive(40 * direction, -40 * direction)
    while seen()[2]:                   # first leave the line we are on
        car.wait(0.01)
    while not seen()[2]:               # then turn until the middle sensor finds the next one
        car.wait(0.01)
    car.stop()
    car.wait(0.3)                      # let it stop turning

def leave_junction():
    """Follow the new line for 6 cm without looking for junctions."""
    car.counts(reset=True)
    while sum(car.counts()) / 2 * CM_PER_SLOT < 6:
        s = seen()
        if any(s):
            follow(s)
        car.wait(0.01)

def turn(choice):
    if choice == "L":
        spin(-1)
    elif choice == "R":
        spin(1)
    elif choice == "B":
        spin(1)                        # a U-turn: round to the right until the line comes back

with open("maze_path.txt") as f:
    path = f.read().split()
print("The plan:", " ".join(path))

start = time.monotonic()
while time.monotonic() - start < MAX_SECONDS:
    s = seen()
    if s[0] or s[4] or not any(s):     # a junction: take the next turn of the plan
        forward_cm(8)
        if all(seen()):                # the finish mat
            break
        if not path:
            print("The plan ran out before the finish!")
            break
        choice = path.pop(0)
        print("Junction:", choice)
        turn(choice)
        leave_junction()
        continue
    follow(s)
    car.wait(0.01)
car.stop()
print(f"Finished in {time.monotonic() - start:.1f} s")
`, runs: [{ sim: 'line-maze', speed: 6, files: { 'maze_path.txt': 'S R S R L L' }, expect: [/The plan: S R S R L L\n/, /(Junction: [SRL]\n){6}Finished in \d+\.\d s\n/, /, 0 bumps/] }] }],
    plan: [
      { title: 'Part 1', say: 'Explore and write everything down.', steps: [
        'Draw the virtual maze on paper. Walk it with your finger using the right-hand rule and write the turns: R, S, L, B.',
        'Shorten your list by hand: find each <code>B</code>, add the angles of the turns either side plus 180, and replace the three letters.',
        'Run <code>maze_explore.py</code> in the virtual line maze. Does its list match yours? Does its short way?',
        'Tape your own maze on a 50 cm grid (straight dead ends only) and explore it with the real car.',
      ] },
      { title: 'Part 2', say: 'Now race.', steps: [
        'Put the car back at the start and run <code>maze_race.py</code>. Time it, and compare with the explore run.',
        'Make the race faster: a higher BASE between junctions, slower just before them. What goes wrong first?',
        'Change the maze (move one dead end). Explore again: does the short way change?',
        'Open the 🐞 version of <code>maze_explore.py</code> in the virtual maze. Look at "The short way". Would the race work?',
      ] },
    ],
    bug: {
      symptom: 'The car explores exactly as before, with the same list of every turn, but "The short way" comes out as <code>B S R L</code>, which would send the race car the wrong way at the first junction.',
      hints: ['Shorten <code>R B R</code> by hand: what is the total angle?', 'Compare the angle sum in <code>shorten()</code> with your sum.'],
      answer: 'The 🐞 version adds only the two turns: <code>(ANGLE[path[-3]] + ANGLE[path[-1]]) % 360</code>. It forgets the U-turn in the middle, which is 180°. <code>R B R</code> is 90 + 180 + 90 = 360°, straight on; without the 180 it becomes 180°, another U-turn, and every shortening after it is wrong too.',
      change: ['total = (ANGLE[path[-3]] + 180 + ANGLE[path[-1]]) % 360', 'total = (ANGLE[path[-3]] + ANGLE[path[-1]]) % 360'],
      run: { sim: 'line-maze', speed: 6, expect: [/Every turn: R S B R B( [RSLB])+\n/, /The short way: B S R L\n/] },
    },
    challenges: ['Use the left-hand rule for exploring. Is the list of every turn shorter or longer in this maze? Is the short way the same?', 'Add the encoder distance between junctions to the list, so the race car can go fast on long straights and slow down just before a junction.', 'A maze with a loop: show that the shortening can fail, and explain why.'],
    words: [['junction', 'a place where the car can choose a way'], ['dead end', 'the line stops: turn back (B)'], ['path', 'the list of turns, in order'], ['% 360', 'the remainder after 360: angles go round'], ['maze_path.txt', 'the short way, saved for run 2']],
  },
];

export const ALL_ROBOTICS_3B = [...LINE_FOLLOWING, ...MAZE];
