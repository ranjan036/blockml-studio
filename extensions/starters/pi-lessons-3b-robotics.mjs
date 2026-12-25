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

// ---- Module 4: The robot arm ------------------------------------------------------------------
const ARM_KIT = 'A desktop robot arm kit with 4 servos (acrylic or 3D-printed, SG90 or MG90S servos): base, shoulder, elbow and gripper';
const ARM_POWER = 'A separate 5–6 V supply for the servos (4 × AA, or a 2 A power bank with a servo power board): four servos can pull more current than the Uno gives';
const ARM_MAT = 'A mat with a 2 cm grid (print or draw it), and 2.5 cm cubes (wood, or folded card)';
const ARM_WIRING = [
  ['Base servo', 'signal (orange)', 'Uno pin 3'],
  ['Shoulder servo', 'signal (orange)', 'Uno pin 5'],
  ['Elbow servo', 'signal (orange)', 'Uno pin 6'],
  ['Gripper servo', 'signal (orange)', 'Uno pin 9'],
  ['All 4 servos', '+ (red) / − (brown)', 'the servo supply + / −, and that − also to Uno GND'],
  ['Uno', 'USB cable', 'a USB port on the Pi (or a laptop)'],
];
const ARM_SAFETY = [
  'Power the servos from their own supply. The Uno\'s 5V pin cannot give four servos enough current: the Uno restarts or the USB port shuts down. Join the grounds (supply − to Uno GND).',
  'Fingers away from the gripper and the joints while the power is on. Switch off before you adjust anything.',
  'Never twist a joint by hand while its servo has power: the gears strip.',
  'Start every program at the "ready" pose, and keep a hand on the supply switch for the first run of a new program.',
  'Every joint has limits in the program (<code>JOINTS</code>). Measure your arm\'s real limits before you use the full range.',
];
const ARM_FW = 'The arm needs CODE AI firmware 6 on the Uno (it drives up to 4 servos; every Level 3 Uno has firmware 6). Once per Uno: BlockML Studio, Arduino blocks, Connect, <b>Prepare board</b>.';

export const ARM = [
  {
    slug: 'arm-joints', title: 'Robot Arm: Joints and Angles', sessions: 2,
    objective: 'I can drive a four-servo arm smoothly within safe limits, and work out where its gripper is from the joint angles (forward kinematics).',
    about: 'A robot arm is a chain of joints: the <b>base</b> turns, the <b>shoulder</b> and <b>elbow</b> lift, the <b>gripper</b> opens and closes. Each joint is a servo, driven by the Uno while the Pi thinks. Two ideas make an arm safe and useful. First, <b>limits and smooth moves</b>: never jump to an angle, move there in small steps, and never past what the joint can do. Second, <b>forward kinematics</b>: from the angles, work out where the gripper\'s tip is, with sine and cosine. The upper arm is 8 cm, the forearm with the gripper 12 cm, the shoulder 6 cm above the table.',
    learn: ['Joints, links and degrees of freedom', 'A class for the arm: its joints in a dictionary, its own <code>move()</code>', 'Smooth moves: many small steps, all joints together', 'Safe limits with <code>max()</code> and <code>min()</code>', 'Forward kinematics: <code>cos</code> and <code>sin</code> of the angles give the gripper\'s position'],
    applied: 'Factory robot arms weld car bodies and pack boxes all day; surgeons use robot arms that turn a big hand movement into a tiny, steady one.',
    realLife: 'Every robot arm\'s controller does forward kinematics hundreds of times a second, so it always knows where its tool is.',
    funFact: 'The first industrial robot arm, Unimate, started work in a car factory in 1961, lifting hot metal parts that were dangerous for people.',
    kit: [PI_KIT, 'Arduino Uno with CODE AI firmware', ARM_KIT, ARM_POWER],
    wiring: ARM_WIRING,
    safety: [...ARM_SAFETY, ARM_FW],
    code: `# A robot arm with four servos: joints, safe limits, smooth moves, and where the gripper is
import math
import time
from codeai import Uno

L1, L2 = 8.0, 12.0     # cm: shoulder to elbow, elbow to the gripper's tip
HEIGHT = 6.0           # cm: the shoulder joint above the table


class Arm:
    """Four servos on the Uno. Angles in degrees; every move is smooth and inside safe limits."""
    # joint: (Uno pin, lowest, highest, start angle)
    JOINTS = {"base": (3, 0, 180, 90), "shoulder": (5, 15, 165, 90), "elbow": (6, 0, 150, 90), "gripper": (9, 20, 70, 70)}
    OPEN, CLOSED = 70, 20

    def __init__(self, uno):
        self.uno = uno
        self.angle = {}
        for name, (pin, low, high, start) in self.JOINTS.items():
            self.angle[name] = start
            uno.servo(pin, start)

    def safe(self, name, angle):
        """The angle, kept between the joint's limits."""
        pin, low, high, start = self.JOINTS[name]
        return max(low, min(high, angle))

    def move(self, seconds=1.0, **targets):
        """Move several joints together, smoothly: arm.move(base=45, elbow=90)."""
        targets = {name: self.safe(name, a) for name, a in targets.items()}
        start = dict(self.angle)
        steps = max(1, int(seconds / 0.03))
        for k in range(1, steps + 1):
            for name, target in targets.items():
                a = start[name] + (target - start[name]) * k / steps
                self.uno.servo(self.JOINTS[name][0], a)
                self.angle[name] = a
            time.sleep(0.03)

    def gripper_at(self):
        """Forward kinematics: where is the gripper's tip? (cm forward, cm left, cm up)"""
        s = math.radians(self.angle["shoulder"])
        f = math.radians(self.angle["shoulder"] - self.angle["elbow"])   # the forearm's angle
        reach = L1 * math.cos(s) + L2 * math.cos(f)
        up = HEIGHT + L1 * math.sin(s) + L2 * math.sin(f)
        turn = math.radians(self.angle["base"] - 90)
        return reach * math.cos(turn), reach * math.sin(turn), up


arm = Arm(Uno())
poses = [("ready", dict(base=90, shoulder=90, elbow=90)),
         ("reach forward", dict(shoulder=45, elbow=60)),
         ("look left", dict(base=135)),
         ("down to the table", dict(shoulder=35, elbow=80)),
         ("elbow too far", dict(shoulder=90, elbow=200)),     # the limit stops it at 150
         ("home", dict(base=90, shoulder=90, elbow=90))]
for name, pose in poses:
    arm.move(**pose)
    x, y, z = arm.gripper_at()
    print(f"{name:18} gripper at {x:5.1f} cm forward, {y:5.1f} cm left, {z:5.1f} cm up")
arm.move(0.5, gripper=Arm.CLOSED)
print("Gripper closed")
time.sleep(2)          # hold
`,
    runs: [{ uno: true, speed: 4, driver: 'while True:\n    p = uno()["pulses"]\n    if 0 < p.get("9", 2000) < 800:\n        break\n    wait(0.2)\nwait(0.3)\np = uno()["pulses"]\nsay("pulses", " ".join(f"{k}={p.get(k)}" for k in ("3", "5", "6", "9")))', expect: [/ready +gripper at  12\.0 cm forward,   0\.0 cm left,  14\.0 cm up\n/, /reach forward +gripper at  17\.2 cm forward,   0\.0 cm left,   8\.6 cm up\n/, /look left +gripper at  12\.2 cm forward,  12\.2 cm left,   8\.6 cm up\n/, /elbow too far +gripper at   4\.2 cm forward,   4\.2 cm left,   3\.6 cm up\n/, /Gripper closed\n/, /DRIVER: pulses 3=14[5-9]\d 5=14[5-9]\d 6=14[5-9]\d 9=7[2-8]\d\n/] }],
    plan: [
      { title: 'Part 1', say: 'Four joints, four servos, one class.', steps: [
        'Build the arm (or check it), with every servo at 90° before you fix its horn. Wire it with the servo supply off.',
        'Read <code>JOINTS</code>: which pin is each joint on, and what are its limits? Run the program with a hand on the supply switch.',
        'Draw the arm at "reach forward" on squared paper (8 cm and 12 cm links, the shoulder at 45°). Measure where the tip is. Does the program agree?',
        'Change <code>move()</code> to 0.2 seconds. Then 3 seconds. Why is slow better for a real arm?',
      ] },
      { title: 'Part 2', say: 'From angles to a position.', steps: [
        'Work out "ready" by hand: shoulder 90° (straight up), forearm 0° (flat). Where is the tip?',
        'Explain the "elbow too far" line: what did <code>safe()</code> do, and where did the tip end up?',
        'Add a pose of your own that puts the tip on the table (0 cm up). Find the angles by trying, then check with the arm.',
        'Make the arm wave: base left and right three times, smoothly.',
        'Open the 🐞 version. Compare its positions with yours. Which one is impossible?',
      ] },
    ],
    bug: {
      symptom: 'The arm moves exactly as before, but the printed positions are wrong: at "ready" (straight up, then flat forward) it says the tip is 8.4 cm forward and 13.2 cm up, not 12 and 14.',
      hints: ['Python\'s <code>math.cos()</code> and <code>math.sin()</code> work in one unit. Which one?', 'Compare the two lines that work out <code>s</code> and <code>f</code>.'],
      answer: 'The 🐞 version gives <code>math.cos()</code> the shoulder angle in <b>degrees</b>: <code>s = self.angle["shoulder"]</code>. Python\'s trigonometry works in <b>radians</b> (a full turn is 2π, about 6.28), so 90 means 90 radians, more than 14 full turns. <code>math.radians()</code> changes degrees to radians.',
      change: ['        s = math.radians(self.angle["shoulder"])', '        s = self.angle["shoulder"]'],
      run: { uno: true, speed: 4, expect: [/ready +gripper at   8\.4 cm forward,   0\.0 cm left,  13\.2 cm up\n/] },
    },
    challenges: ['Record and replay: type a letter for each joint and + or − to move it 5°, save every pose to a list, then play the list back.', 'A dance: a list of poses and times, played to music.', 'Find your arm\'s workspace: try angles in steps of 15° and plot every tip position with matplotlib.'],
    words: [['joint', 'a part that turns: base, shoulder, elbow, gripper'], ['link', 'the rigid piece between two joints'], ['degrees of freedom', 'how many joints can move separately'], ['forward kinematics', 'angles → where the tip is'], ['radians', 'the unit for angles in Python\'s maths: 180° = π']],
  },
  {
    slug: 'pick-and-place', title: 'Pick and Place: Inverse Kinematics', sessions: 2,
    objective: 'I can work out the joint angles for a point on the table with the law of cosines, and program the arm to stack blocks.',
    about: 'Forward kinematics answered "the angles are these, where is the tip?". A useful arm needs the opposite: <b>"I want the tip HERE: which angles?"</b> That is <b>inverse kinematics</b>. Seen from above, the base angle points the arm: <code>atan2(left, forward)</code>. Seen from the side, the shoulder, the elbow and the tip make a triangle whose three sides we know (8 cm, 12 cm, and the distance to the point), and the <b>law of cosines</b> gives its angles. A point too far away cannot be reached: the program says so instead of trying. Then the arm stacks three blocks into a tower.',
    learn: ['Inverse kinematics: a point → the joint angles', '<code>math.atan2(y, x)</code>: an angle from two distances, the right way round', 'The law of cosines: <code>c² = a² + b² − 2ab·cos C</code>', 'Raising an error for a point out of reach, and catching it with <code>try / except</code>', 'Importing your own class from a file: <code>from arm import Arm</code>'],
    applied: 'A pick-and-place machine puts thousands of tiny parts a minute on a phone\'s circuit board, each one found by inverse kinematics.',
    realLife: 'Animators use inverse kinematics too: they drag a character\'s hand and the software works out the elbow and shoulder.',
    funFact: 'The law of cosines was known more than 900 years ago: the Persian mathematician al-Kashi wrote it in the form we use, and in France it is still called "al-Kashi\'s theorem".',
    kit: [PI_KIT, 'Arduino Uno with CODE AI firmware', ARM_KIT, ARM_POWER, ARM_MAT],
    wiring: ARM_WIRING,
    safety: [...ARM_SAFETY, ARM_FW],
    code: `# Pick and place: work out the joint angles for a point (inverse kinematics), then move there
import math
import time
from codeai import Uno
from arm import Arm, L1, L2, HEIGHT


def angles_for(forward, left, up):
    """Inverse kinematics: the joint angles that put the gripper's tip at this point (cm)."""
    reach = math.hypot(forward, left)                  # how far out, seen from above
    base = 90 + math.degrees(math.atan2(left, forward))
    z = up - HEIGHT                                    # up or down from the shoulder
    d = math.hypot(reach, z)                           # shoulder to tip, in a straight line
    if d > L1 + L2 or d < abs(L1 - L2):
        raise ValueError(f"({forward}, {left}, {up}) is {d:.1f} cm from the shoulder; the arm reaches {abs(L1 - L2):.0f} to {L1 + L2:.0f} cm")
    # the triangle shoulder - elbow - tip: the law of cosines gives its angles
    inside = math.degrees(math.acos((L1 ** 2 + L2 ** 2 - d ** 2) / (2 * L1 * L2)))
    lift = math.degrees(math.acos((L1 ** 2 + d ** 2 - L2 ** 2) / (2 * L1 * d)))
    shoulder = math.degrees(math.atan2(z, reach)) + lift
    elbow = 180 - inside
    return base, shoulder, elbow


def go(forward, left, up, seconds=0.8):
    base, shoulder, elbow = angles_for(forward, left, up)
    arm.move(seconds, base=base, shoulder=shoulder, elbow=elbow)
    print(f"  to ({forward}, {left}, {up}): base {base:.0f}, shoulder {shoulder:.0f}, elbow {elbow:.0f}")


arm = Arm(Uno())
BLOCK = 2.5                                   # cm: the blocks are cubes
spots = {"A": (14, -6), "B": (16, 0), "C": (12, 6)}
STACK = (8, -10)

for n, (name, (f, l)) in enumerate(spots.items()):
    print(f"Block {name}")
    arm.move(0.3, gripper=Arm.OPEN)
    go(f, l, 6)                               # above it
    go(f, l, 1.5)                             # down round it
    arm.move(0.3, gripper=Arm.CLOSED)
    go(f, l, 8)                               # lift
    top = 1.5 + BLOCK * n                     # each block goes one higher
    go(STACK[0], STACK[1], top + 4)
    go(STACK[0], STACK[1], top)
    arm.move(0.3, gripper=Arm.OPEN)           # let go
    go(STACK[0], STACK[1], top + 4)
try:
    go(30, 0, 5)
except ValueError as e:
    print("Too far:", e)
arm.move(base=90, shoulder=90, elbow=90)
print("A stack of", len(spots), "blocks")
time.sleep(2)
`,
    files: { 'arm.py': `"""arm.py: the robot arm from the Joints and Angles lesson (import it: from arm import Arm)."""
import math
import time

L1, L2 = 8.0, 12.0     # cm: shoulder to elbow, elbow to the gripper's tip
HEIGHT = 6.0           # cm: the shoulder joint above the table


class Arm:
    """Four servos on the Uno. Angles in degrees; every move is smooth and inside safe limits."""
    # joint: (Uno pin, lowest, highest, start angle)
    JOINTS = {"base": (3, 0, 180, 90), "shoulder": (5, 15, 165, 90), "elbow": (6, 0, 150, 90), "gripper": (9, 20, 70, 70)}
    OPEN, CLOSED = 70, 20

    def __init__(self, uno):
        self.uno = uno
        self.angle = {}
        for name, (pin, low, high, start) in self.JOINTS.items():
            self.angle[name] = start
            uno.servo(pin, start)

    def safe(self, name, angle):
        """The angle, kept between the joint's limits."""
        pin, low, high, start = self.JOINTS[name]
        return max(low, min(high, angle))

    def move(self, seconds=1.0, **targets):
        """Move several joints together, smoothly: arm.move(base=45, elbow=90)."""
        targets = {name: self.safe(name, a) for name, a in targets.items()}
        start = dict(self.angle)
        steps = max(1, int(seconds / 0.03))
        for k in range(1, steps + 1):
            for name, target in targets.items():
                a = start[name] + (target - start[name]) * k / steps
                self.uno.servo(self.JOINTS[name][0], a)
                self.angle[name] = a
            time.sleep(0.03)

    def gripper_at(self):
        """Forward kinematics: where is the gripper's tip? (cm forward, cm left, cm up)"""
        s = math.radians(self.angle["shoulder"])
        f = math.radians(self.angle["shoulder"] - self.angle["elbow"])   # the forearm's angle
        reach = L1 * math.cos(s) + L2 * math.cos(f)
        up = HEIGHT + L1 * math.sin(s) + L2 * math.sin(f)
        turn = math.radians(self.angle["base"] - 90)
        return reach * math.cos(turn), reach * math.sin(turn), up

` },
    fileNotes: 'The Arm class from the last lesson, in its own file. Keep it next to the program.',
    runs: [{ uno: true, speed: 4, driver: 'closed = False\nwhile True:\n    p = uno()["pulses"]\n    closed = closed or 0 < p.get("9", 2000) < 800\n    if closed and all(1460 < p.get(k, 0) < 1490 for k in ("3", "5", "6")):\n        break\n    wait(0.2)\nwait(0.3)\np = uno()["pulses"]\nsay("pulses", " ".join(f"{k}={p.get(k)}" for k in ("3", "5", "6", "9")))', expect: [/Block A\n  to \(14, -6, 6\): base 67, shoulder 51, elbow 83\n  to \(14, -6, 1\.5\): base 67, shoulder 31, elbow 77\n/, /Block B\n  to \(16, 0, 6\): base 90,/, /  to \(8, -10, 6\.5\): base 39,/, /Too far: \(30, 0, 5\) is 30\.0 cm from the shoulder; the arm reaches 4 to 20 cm\n/, /A stack of 3 blocks\n/, /DRIVER: pulses 3=14[5-9]\d 5=14[5-9]\d 6=14[5-9]\d 9=12[5-8]\d\n/] }],
    plan: [
      { title: 'Part 1', say: 'Where is it? Which angles?', steps: [
        'On squared paper, draw the triangle for the point (16, 0, 1.5): the shoulder 6 cm above the table, links 8 and 12 cm. Measure its angles with a protractor.',
        'Run the program in your head for block B: does <code>angles_for()</code> give your angles? Print them to check.',
        'Run it on the arm with three cubes on A, B and C (safety: hand on the supply switch). Does the tower stand?',
        'Why does <code>top</code> grow by 2.5 cm for each block?',
      ] },
      { title: 'Part 2', say: 'The arm\'s limits are maths too.', steps: [
        'Find the furthest point the arm can reach on the table. Then try one 1 cm further: what does the program say?',
        'Change the spots so the blocks are in a row, and stack them in the order C, B, A.',
        'Measure the real tip position for three points with a ruler. How far off is it? Where do the errors come from (servo horns, play in the joints)?',
        'Open the 🐞 version. Watch where the arm goes for block B.',
      ] },
    ],
    bug: {
      symptom: 'For block B, straight in front of the arm, the base turns all the way to the left (base 180). Blocks A and C are found in the wrong places too.',
      hints: ['Block B is at forward 16, left 0. What angle should the base turn by?', 'Look at the order of the two numbers in <code>math.atan2(...)</code>.'],
      answer: 'The 🐞 version says <code>math.atan2(forward, left)</code>. <code>atan2</code> takes the <b>side</b> distance first and the <b>forward</b> distance second: <code>atan2(left, forward)</code>. With them swapped, a block straight ahead (left = 0) gives 90°, so the base turns a quarter turn too far. Many programmers make this mistake: always check atan2 with a point you know.',
      change: ['    base = 90 + math.degrees(math.atan2(left, forward))', '    base = 90 + math.degrees(math.atan2(forward, left))'],
      run: { uno: true, speed: 4, expect: [/Block B\n  to \(16, 0, 6\): base 180,/] },
    },
    challenges: ['Sort by colour: blocks of two colours (you tell the program which is which), red ones to one stack, blue ones to another.', 'Draw with a pen in the gripper: make the tip follow a square on the table, 1 cm at a time.', 'Elbow-down: there is a second solution of the triangle. Work it out and see which one your arm can reach.'],
    words: [['inverse kinematics', 'where the tip should be → the angles'], ['atan2(left, forward)', 'the angle to a point, in all four directions'], ['law of cosines', 'the angles of a triangle from its three sides'], ['workspace', 'every point the arm can reach'], ['raise ValueError', 'stop with a clear message: this cannot be done']],
  },
  {
    slug: 'camera-pick', title: 'The Arm Sees: Camera-Guided Picking', sessions: 2,
    objective: 'I can calibrate a camera above the table, turn the position of a coloured block in the picture into centimetres, and make the arm pick it up wherever it is.',
    about: 'Until now the blocks had to be exactly where the program expected. Now a camera looks down at the mat. The program finds the red block by its colour (as in the colour tracker), takes the middle of the red patch in <b>pixels</b>, and turns that into <b>centimetres from the arm\'s base</b>. That needs a <b>calibration</b>: two black dots 10 cm apart on the mat tell us how many pixels make a centimetre and where the base is. Then inverse kinematics does the rest. Put the block anywhere on the mat: the arm finds it and drops it in the blue bin.',
    learn: ['Calibration: pixels per cm, and where the base is in the picture', 'Two coordinate systems: the picture (pixels, y goes down) and the table (cm, forward and left)', 'Finding a colour: HSV, a mask, the biggest patch, its middle', 'Putting the parts together: camera → position → angles → servos', 'Testing with practice photos before the real camera'],
    applied: 'Fruit-picking robots, recycling sorters and warehouse arms all see where things are, turn pixels into positions and pick them up.',
    realLife: 'Sorting machines in recycling plants use cameras and fast arms (or air jets) to pick out plastic bottles from a moving belt, many per second.',
    funFact: 'Calibrating cameras is so important that factory robots check theirs against a printed pattern (a chessboard) every day.',
    kit: [PI_KIT + ' with the Pi camera on a stand, 30–40 cm above the mat, looking straight down', 'Arduino Uno with CODE AI firmware', ARM_KIT, ARM_POWER, ARM_MAT + ', two black dots 10 cm and 20 cm in front of the base, a red cube and a blue bin (a box lid)'],
    wiring: ARM_WIRING,
    safety: [...ARM_SAFETY, ARM_FW, 'Fix the camera stand so it cannot fall onto the arm; keep its cable away from the moving joints.'],
    code: `# The arm sees: find the red block in the camera picture, work out where it is in cm, pick it up
import time
import cv2
from codeai import Uno, Camera
from arm import Arm, pick, place

PX_PER_CM = 20.0        # from calibrate.py: the two dots are 10 cm apart
BASE_PX = (320, 460)    # where the arm's base is in the picture (from calibrate.py)
BIN = (6, 11)           # the blue bin: 6 cm forward, 11 cm left


def find_red(frame):
    """The middle of the biggest red patch, in pixels, or None."""
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    red = cv2.inRange(hsv, (0, 120, 70), (10, 255, 255)) | cv2.inRange(hsv, (170, 120, 70), (180, 255, 255))
    contours, _ = cv2.findContours(red, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return None
    biggest = max(contours, key=cv2.contourArea)
    if cv2.contourArea(biggest) < 200:        # a few red pixels are not a block
        return None
    m = cv2.moments(biggest)
    return m["m10"] / m["m00"], m["m01"] / m["m00"]


def to_cm(px, py):
    """Pixels in the picture to cm on the table, measured from the arm's base."""
    forward = (BASE_PX[1] - py) / PX_PER_CM   # up the picture = forward
    left = (BASE_PX[0] - px) / PX_PER_CM      # to the left in the picture = left
    return forward, left


camera = Camera(640, 480)
arm = Arm(Uno())
for turn in range(2):
    frame = camera.read()
    spot = find_red(frame)
    if spot is None:
        print("No red block: waiting")
        time.sleep(1)
        continue
    forward, left = to_cm(*spot)
    print(f"Red block at pixel ({spot[0]:.0f}, {spot[1]:.0f}) = {forward:.1f} cm forward, {left:.1f} cm left")
    pick(arm, forward, left)
    place(arm, *BIN)
    print("In the bin")
arm.move(base=90, shoulder=90, elbow=90)
`,
    files: { 'arm.py': `"""arm.py: the robot arm, with inverse kinematics from the Pick and Place lesson."""
import math
import time

L1, L2 = 8.0, 12.0     # cm: shoulder to elbow, elbow to the gripper's tip
HEIGHT = 6.0           # cm: the shoulder joint above the table


class Arm:
    """Four servos on the Uno. Angles in degrees; every move is smooth and inside safe limits."""
    # joint: (Uno pin, lowest, highest, start angle)
    JOINTS = {"base": (3, 0, 180, 90), "shoulder": (5, 15, 165, 90), "elbow": (6, 0, 150, 90), "gripper": (9, 20, 70, 70)}
    OPEN, CLOSED = 70, 20

    def __init__(self, uno):
        self.uno = uno
        self.angle = {}
        for name, (pin, low, high, start) in self.JOINTS.items():
            self.angle[name] = start
            uno.servo(pin, start)

    def safe(self, name, angle):
        """The angle, kept between the joint's limits."""
        pin, low, high, start = self.JOINTS[name]
        return max(low, min(high, angle))

    def move(self, seconds=1.0, **targets):
        """Move several joints together, smoothly: arm.move(base=45, elbow=90)."""
        targets = {name: self.safe(name, a) for name, a in targets.items()}
        start = dict(self.angle)
        steps = max(1, int(seconds / 0.03))
        for k in range(1, steps + 1):
            for name, target in targets.items():
                a = start[name] + (target - start[name]) * k / steps
                self.uno.servo(self.JOINTS[name][0], a)
                self.angle[name] = a
            time.sleep(0.03)

    def gripper_at(self):
        """Forward kinematics: where is the gripper's tip? (cm forward, cm left, cm up)"""
        s = math.radians(self.angle["shoulder"])
        f = math.radians(self.angle["shoulder"] - self.angle["elbow"])   # the forearm's angle
        reach = L1 * math.cos(s) + L2 * math.cos(f)
        up = HEIGHT + L1 * math.sin(s) + L2 * math.sin(f)
        turn = math.radians(self.angle["base"] - 90)
        return reach * math.cos(turn), reach * math.sin(turn), up



def angles_for(forward, left, up):
    """Inverse kinematics: the joint angles that put the gripper's tip at this point (cm)."""
    reach = math.hypot(forward, left)                  # how far out, seen from above
    base = 90 + math.degrees(math.atan2(left, forward))
    z = up - HEIGHT                                    # up or down from the shoulder
    d = math.hypot(reach, z)                           # shoulder to tip, in a straight line
    if d > L1 + L2 or d < abs(L1 - L2):
        raise ValueError(f"({forward}, {left}, {up}) is {d:.1f} cm from the shoulder; the arm reaches {abs(L1 - L2):.0f} to {L1 + L2:.0f} cm")
    # the triangle shoulder - elbow - tip: the law of cosines gives its angles
    inside = math.degrees(math.acos((L1 ** 2 + L2 ** 2 - d ** 2) / (2 * L1 * L2)))
    lift = math.degrees(math.acos((L1 ** 2 + d ** 2 - L2 ** 2) / (2 * L1 * d)))
    shoulder = math.degrees(math.atan2(z, reach)) + lift
    elbow = 180 - inside
    return base, shoulder, elbow


def go(arm, forward, left, up, seconds=0.8):
    base, shoulder, elbow = angles_for(forward, left, up)
    arm.move(seconds, base=base, shoulder=shoulder, elbow=elbow)


def pick(arm, forward, left):
    """Open, come down round a block on the table, close, lift."""
    arm.move(0.3, gripper=Arm.OPEN)
    go(arm, forward, left, 6)
    go(arm, forward, left, 1.5)
    arm.move(0.3, gripper=Arm.CLOSED)
    go(arm, forward, left, 8)


def place(arm, forward, left, up=7):
    go(arm, forward, left, up)
    arm.move(0.3, gripper=Arm.OPEN)
` },
    fileNotes: 'The Arm class, with <code>angles_for()</code> from the last lesson and <code>pick()</code> and <code>place()</code>.',
    runs: [{ uno: true, speed: 4, camera: ['arm-mat-1.jpg', 'arm-mat-2.jpg'], expect: [/Red block at pixel \(400, 180\) = 14\.0 cm forward, -4\.0 cm left\nIn the bin\n/, /Red block at pixel \(180, 280\) = 9\.0 cm forward, 7\.0 cm left\nIn the bin\n/] }],
    extraPrograms: [{ file: 'calibrate.py', title: 'Part 1 program: calibrate.py', about: 'Finds the two black dots in the camera picture and works out <code>PX_PER_CM</code> and <code>BASE_PX</code> for the main program. Run it again whenever the camera moves.', code: `# Calibrate the camera: find the two black dots (10 cm and 20 cm in front of the arm)
import cv2
from codeai import Camera

frame = Camera(640, 480).read()
grey = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
_, dark = cv2.threshold(grey, 60, 255, cv2.THRESH_BINARY_INV)
contours, _ = cv2.findContours(dark, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
dots = []
for c in contours:
    if 100 < cv2.contourArea(c) < 600:        # dot-sized dark patches only
        m = cv2.moments(c)
        dots.append((m["m10"] / m["m00"], m["m01"] / m["m00"]))
dots.sort(key=lambda d: d[1])                 # far dot first (higher in the picture)
if len(dots) != 2:
    print("I need exactly two dots, I found", len(dots))
else:
    far, near = dots
    px_per_cm = (near[1] - far[1]) / 10       # the dots are 10 cm apart
    base = (near[0], near[1] + 10 * px_per_cm)   # the base is another 10 cm below the near dot
    print(f"Dots at ({far[0]:.0f}, {far[1]:.0f}) and ({near[0]:.0f}, {near[1]:.0f})")
    print(f"PX_PER_CM = {px_per_cm:.1f}")
    print(f"BASE_PX = ({base[0]:.0f}, {base[1]:.0f})")
`, runs: [{ camera: ['arm-mat-1.jpg'], expect: [/Dots at \(320, 60\) and \(320, 260\)\nPX_PER_CM = 20\.0\nBASE_PX = \(320, 460\)\n/] }] }],
    plan: [
      { title: 'Part 1', say: 'Teach the camera to measure.', steps: [
        'Fix the camera stand above the mat, looking straight down. Put the two dots at 10 cm and 20 cm in front of the base.',
        'Run <code>calibrate.py</code>. Copy its two numbers into the main program.',
        'Check by hand: put the red cube on a grid crossing you know (say 12 cm forward, 4 cm left). What position does the program print?',
        'Tilt the camera a little and calibrate again. Why do the numbers change, and why must the camera look straight down?',
      ] },
      { title: 'Part 2', say: 'See, think, move.', steps: [
        'Run the main program with the cube in three different places. How many times did the arm pick it up?',
        'Move the lamp: bright light from one side, then dim light. Does the red mask still find the cube? Change the HSV numbers if needed.',
        'Make it pick up every red cube on the mat, one after another, until none is left.',
        'Open the 🐞 version. Where does the arm go?',
      ] },
    ],
    bug: {
      symptom: 'The program says the red block is −14.0 cm forward, behind the arm, and the arm swings round to its far right instead of reaching for the block.',
      hints: ['In a picture, which way does y grow: up or down?', 'The block is above the base in the picture (a smaller y). Is <code>py - BASE_PX[1]</code> positive or negative then?'],
      answer: 'The 🐞 version works out <code>forward = (py - BASE_PX[1]) / PX_PER_CM</code>. In a picture <b>y grows downwards</b>, but forward on the table is <b>up</b> the picture, so the block above the base gets a negative distance. It must be <code>(BASE_PX[1] - py)</code>. Mixing up two coordinate systems is the most common bug in robot vision.',
      change: ['    forward = (BASE_PX[1] - py) / PX_PER_CM   # up the picture = forward', '    forward = (py - BASE_PX[1]) / PX_PER_CM   # up the picture = forward'],
      run: { uno: true, speed: 4, camera: ['arm-mat-1.jpg'], cameraLimit: 1, expect: [/Red block at pixel \(400, 180\) = -14\.0 cm forward, -4\.0 cm left\n/] },
    },
    challenges: ['Sort by colour with the camera: red cubes to the bin, blue cubes to a second place.', 'Show the camera picture with a circle on the block and its position in cm written next to it.', 'Pick from a moving target: a cube on a sheet of paper that a friend pulls slowly. How fast can it move before the arm misses?'],
    words: [['calibration', 'measuring the camera so pixels can become centimetres'], ['PX_PER_CM', 'how many pixels make 1 cm on the mat'], ['coordinate system', 'where 0 is, and which way each number grows'], ['mask', 'a black-and-white picture: white where the colour is'], ['pipeline', 'camera → position → angles → servos']],
  },
];

// ---- Module 5: Make it real -----------------------------------------------------------------------
export const MAKE = [
  {
    slug: 'chassis-design', title: 'Design Your Own Chassis', sessions: 2,
    objective: 'I can design a robot chassis on paper, find its centre of mass by weighing the parts, and place the heavy parts so the robot does not tip.',
    about: 'The kit chassis was designed by someone else. Now you design one for your own robot: where every part goes, how the wires run, where the sensors look. A good chassis is <b>stable</b>: the robot stands on three points (two wheels and a ball caster), and its <b>centre of mass</b> (the balance point of all its parts) must stay well inside that triangle, even when it speeds up, brakes or climbs a ramp. Weigh each part, measure where it sits, and a weighted average tells you where the balance point is. Then build it in cardboard first, and in plywood, acrylic or a 3D print if you can.',
    learn: ['The centre of mass: a weighted average of where the parts are', 'The support triangle: two wheels and the caster', 'Stability margin, and the slope where the robot tips', 'Design drawings: top view and side view, with measurements', 'Prototype in cardboard, test, then improve'],
    applied: 'Car makers put the heavy battery of an electric car flat under the floor: a low centre of mass between the wheels, so it is hard to roll over.',
    realLife: 'A forklift has a heavy counterweight at the back, so it does not tip forwards when it lifts a load in front.',
    funFact: 'The Mars rover Perseverance\'s wheels and "rocker-bogie" legs let it tilt 45° in any direction without tipping over, yet its drivers keep it under 30° to be safe.',
    kit: ['A kitchen scale (1 g steps), a ruler, squared paper', 'Corrugated cardboard (or 3 mm plywood or acrylic, or a 3D printer), a cutter or scissors, a glue gun, cable ties', 'The parts of your car: motors and wheels, caster, battery pack, Uno, L298N, sensors, the Pi and power bank', 'A board as a ramp and a protractor'],
    wiring: [],
    safety: ['Cut away from your hand, on a cutting mat, with a sharp blade (blunt blades slip). The teacher does the hot glue for younger groups, or use a low-temperature glue gun.', 'Keep the battery pack out of the way of screws and sharp edges: a pierced cell is dangerous.', 'Mount the Pi and the Uno on spacers or foam, never directly on metal parts.', 'Test the tip slope with the car switched off.'],
    code: `# Where is your robot's centre of mass? Will it tip? (weigh each part, measure where it sits)
import math

# name, grams, cm forward of the wheel axle (+ = in front), cm left of the middle (+ = left)
PARTS = [
    ("chassis", 120, 2.0, 0.0),
    ("2 motors and wheels", 110, 0.0, 0.0),
    ("battery pack", 210, -4.0, 0.0),
    ("Uno and L298N", 80, 3.0, 1.5),
    ("Raspberry Pi and power bank", 290, 1.0, -1.0),
    ("distance sensor", 15, 9.0, 0.0),
]
WHEEL_GAP = 13.0       # cm between the two wheels
CASTER = 10.0          # cm: the ball caster, in front of the axle
COM_HEIGHT = 5.0       # cm above the floor (estimate: the heavy parts' height)

total = sum(g for _, g, _, _ in PARTS)
forward = sum(g * x for _, g, x, _ in PARTS) / total
left = sum(g * y for _, g, _, y in PARTS) / total
print(f"Total mass {total} g")
print(f"Centre of mass: {forward:.1f} cm in front of the axle, {left:.1f} cm left of the middle")

# The car stands on three points: two wheels and the caster. The centre of mass must be inside
# that triangle. How far is it from each edge? (a small distance = easy to tip that way)
back = forward                                         # to the axle line (tips backwards)
front = CASTER - forward                               # to the caster (tips forwards)
half = WHEEL_GAP / 2 * (1 - forward / CASTER)          # the triangle's half-width at that point
side = half - abs(left)                                # to the nearer side edge
for name, margin in (("backwards", back), ("forwards", front), ("sideways", side)):
    if margin <= 0:
        print(f"Tips {name}: the centre of mass is outside the wheels!")
    else:
        angle = math.degrees(math.atan(margin / COM_HEIGHT))
        print(f"Tips {name} on a slope of {angle:.0f} degrees ({margin:.1f} cm to spare)")
`,
    runs: [{ expect: [/Total mass 825 g\n/, /Centre of mass: 0\.1 cm in front of the axle, -0\.2 cm left of the middle\n/, /Tips backwards on a slope of 1 degrees \(0\.1 cm to spare\)\n/, /Tips forwards on a slope of 63 degrees/, /Tips sideways on a slope of 51 degrees/] }],
    plan: [
      { title: 'Part 1', say: 'Design on paper, check with numbers.', steps: [
        'Run the program with the example car. Which way does it tip easily, and why? (Look at the battery.)',
        'Move the battery pack to 3 cm in front of the axle and run again. What changed?',
        'Weigh each part of your own car and measure where it sits. Put your numbers in <code>PARTS</code>.',
        'Draw your chassis: top view and side view, full size, with every part and the cable routes. Mark the centre of mass with a cross.',
      ] },
      { title: 'Part 2', say: 'Build it, test it, improve it.', steps: [
        'Cut the chassis from cardboard and fix the parts where your drawing says.',
        'Find the real centre of mass: balance the car on a pencil, front to back, then side to side. Is it where the program said?',
        'Tip test: put the car on a board and lift one end slowly until it tips, forwards, backwards and sideways. Measure the angles. Compare with the program.',
        'Drive the PID straight-line test on your new chassis. Does it still drive straight?',
        'Open the 🐞 version of the program. What is wrong with its centre of mass?',
      ] },
    ],
    bug: {
      symptom: 'The program says the centre of mass is 10.8 cm in front of the axle, past the caster, and that the car tips forwards, but the real car stands perfectly well.',
      hints: ['Work out the centre of mass of just two parts by hand: 100 g at 0 cm and 300 g at 4 cm.', 'What is the 🐞 version dividing by?'],
      answer: 'The 🐞 version divides by <code>len(PARTS)</code>, the <b>number</b> of parts (6), instead of the <b>total mass</b> (825 g). A weighted average divides the sum of (mass × position) by the sum of the masses. Dividing by the count would only be right if every part weighed exactly 1 gram.',
      change: ['forward = sum(g * x for _, g, x, _ in PARTS) / total', 'forward = sum(g * x for _, g, x, _ in PARTS) / len(PARTS)'],
      run: { expect: [/Centre of mass: 10\.8 cm in front of the axle/, /Tips forwards: the centre of mass is outside the wheels!/] },
    },
    challenges: ['A ramp test with the encoders: how steep a ramp can your car climb before the wheels slip (the counts go up but the car does not move)?', 'Design a mount for the camera that can be tilted to three fixed angles, and test which angle follows the line best.', 'Draw your chassis in a free 3D design program (Tinkercad) so it could be printed.'],
    words: [['chassis', 'the frame every part is fixed to'], ['centre of mass', 'the balance point of all the parts together'], ['support triangle', 'the area between the wheels and the caster'], ['stability margin', 'how far the centre of mass is from tipping'], ['prototype', 'a quick first version, to test the idea']],
  },
  {
    slug: 'solder-and-power', title: 'Soldering and Battery Power', sessions: 2,
    objective: 'I can join a small circuit safely (soldered, or with screw terminals), check it with a multimeter, and use a voltage divider so the robot knows how full its battery is.',
    about: 'Jumper wires shake loose when a robot drives over bumps: competition robots are <b>soldered</b>. Solder is a metal that melts at about 220 °C and joins wires and pins for good. Today you solder headers onto a small board and build a <b>voltage divider</b> (no soldering iron? build it with <b>screw terminals</b> instead: see the box below the plan): two resistors that make the battery\'s 8.4 V three times smaller, so the Uno\'s analog pin (which takes at most 5 V) can measure it. The robot then knows when its battery is getting tired and stops before the motors get weak and the Pi restarts.',
    learn: ['Soldering: heat the joint, feed the solder, a shiny cone', 'Checking with a multimeter: continuity, resistance and voltage', 'A voltage divider: <code>V_pin = V_battery × R2 / (R1 + R2)</code>', 'Lithium batteries: full, nearly empty, and why we stop early', 'A battery monitor in Python that switches the outputs off'],
    applied: 'Every phone, laptop and electric scooter measures its battery voltage all the time to show the percentage and shut down safely.',
    realLife: 'Electronics factories solder thousands of joints a minute with machines; repair technicians still solder by hand, just as you do today.',
    funFact: 'Old solder had lead in it. Lead-free solder (tin, silver and copper) has been the rule for new electronics in many countries since 2006.',
    kit: ['A temperature-controlled soldering iron with a stand and a wet sponge or brass wool (one per pair)', 'Lead-free solder (0.8 mm), safety glasses, a fan or an open window (or, with no soldering, a 3-way screw terminal block and a small screwdriver)', 'A small piece of perfboard, male header pins, a 20 kΩ and a 10 kΩ resistor, wire, heat-shrink tubing', 'A multimeter', 'The car\'s battery pack (2 × 18650 in a holder with a switch), the Uno with CODE AI firmware'],
    wiring: [['Divider', 'battery + (after the switch)', 'through 20 kΩ to the middle point'], ['Divider', 'middle point', 'Uno A5'], ['Divider', 'middle point', 'through 10 kΩ to battery −'], ['Battery −', 'GND', 'Uno GND']],
    safety: ['The iron\'s tip is about 350 °C: it burns skin in an instant. Hold it only by the handle, always put it back in its stand, never put it down on the table.', 'Wear safety glasses: solder can spit. Work with a fan or an open window, and do not breathe the smoke.', 'Hold small parts with pliers, a clamp or tape, not your fingers. Wash your hands after soldering, before you eat.', 'Switch the iron off and unplug it at the end. It stays hot for several minutes.', 'Never solder onto battery cells, and never short a battery\'s + and −: lithium cells can get hot enough to burn.', 'Check every soldered board with the multimeter <b>before</b> connecting the battery.'],
    code: `# Battery monitor: the motor battery's voltage through your soldered voltage divider on A5
import time
from codeai import Uno

R1, R2 = 20000, 10000          # ohms: battery + -> R1 -> A5 -> R2 -> GND
FULL, EMPTY = 8.4, 6.4         # volts: 2 lithium cells (18650) full and nearly empty
LOW = 6.8                      # below this: warn, and stop the motors

uno = Uno()

def battery_volts():
    reading = uno.analog_read("A5")              # 0-1023 for 0-5 V on the pin
    pin_volts = reading / 1023 * 5
    return pin_volts * (R1 + R2) / R2            # the divider made it 3 times smaller

for i in range(12):
    v = battery_volts()
    percent = max(0, min(100, (v - EMPTY) / (FULL - EMPTY) * 100))
    note = "  LOW: charge me" if v < LOW else ""
    print(f"Battery {v:.2f} V  {percent:3.0f}%{note}")
    if v < LOW:
        uno.all_off()                            # a tired battery: stop before the voltage collapses
    time.sleep(1)
`,
    runs: [{ uno: { analog: { 19: 546 } }, speed: 5, driver: 'wait(4.5)\nuno(analog=[19, 450])', expect: [/Battery 8\.0\d V   80%\n/, /Battery 6\.60 V   10%  LOW: charge me\n/] }],
    plan: [
      { title: 'Part 1', say: 'A good joint is shiny, like a small volcano.', steps: [
        'Watch the teacher\'s demonstration: tin the tip, heat the pad and the pin together for 2 seconds, feed the solder in, take the solder away, then the iron.',
        'Practise on a spare piece of perfboard: 10 header pins. Check each joint with a magnifier: shiny cone, not a ball, no bridges.',
        'Measure: set the multimeter to continuity (beep) and check that neighbouring pins are NOT joined.',
        'Solder the divider: 20 kΩ and 10 kΩ in a row, three wires (battery +, middle, battery −), heat-shrink on the joints. Measure the two resistors.',
      ] },
      { title: 'Part 2', say: 'The robot reads its own battery.', steps: [
        'With the multimeter, measure the battery voltage, then the middle point of the divider. Is it one third?',
        'Connect the middle point to A5 and the battery − to the Uno\'s GND. Run the program: does it agree with the multimeter?',
        'Add <code>battery_volts()</code> to your car program: stop and say "charge me" when it is low.',
        'Why do we stop at 6.8 V and not 6.0 V? (Look up the safe lowest voltage of a lithium cell.)',
        'Open the 🐞 version. What does it say about a full battery?',
      ] },
    ],
    bug: {
      symptom: 'A full battery (the multimeter says 8.0 V) shows as 0.89 V, 0%, "LOW: charge me", and the program switches everything off.',
      hints: ['The divider made the voltage 3 times smaller. To get the battery voltage back, do you multiply or divide by 3?', 'Work out <code>(R1 + R2) / R2</code> and <code>R2 / (R1 + R2)</code>.'],
      answer: 'The 🐞 version multiplies by <code>R2 / (R1 + R2)</code> = 1/3: it makes the voltage smaller <b>again</b> instead of undoing the divider. The pin sees one third of the battery, so the battery is the pin voltage × <code>(R1 + R2) / R2</code> = × 3.',
      change: ['    return pin_volts * (R1 + R2) / R2            # the divider made it 3 times smaller', '    return pin_volts * R2 / (R1 + R2)            # the divider made it 3 times smaller'],
      run: { uno: { analog: { 19: 546 } }, speed: 5, expect: [/Battery 0\.89 V    0%  LOW: charge me\n/] },
    },
    extraSections: `<section><h2>🔩 No soldering? The screw-terminal version</h2>
<p>Soldering is <b>optional</b>. A school without irons, or a student who should not use one, builds the same voltage divider with <b>screw terminals</b>: everything else in the lesson (the multimeter checks, the program, the bug) stays the same.</p>
<ul><li><b>Parts:</b> a 3-way screw terminal block (5 mm pitch) or a 12-way terminal strip cut to 3, the 20 kΩ and 10 kΩ resistors, 3 jumper wires (male end), a small screwdriver.</li>
<li><b>Build:</b> terminal 1 = battery +, terminal 2 = middle point, terminal 3 = battery −. Put the 20 kΩ between terminals 1 and 2 and the 10 kΩ between 2 and 3, sharing each screw with a wire. Tighten, then tug every wire gently: nothing should move.</li>
<li><b>Part 1 instead of soldering practice:</b> strip and twist wire ends neatly (no loose strands), fit ferrules if you have them, and use continuity on the multimeter to check that terminals 1 and 3 are NOT joined.</li>
<li>Stick the block to the chassis with double-sided tape so it does not shake loose. Check it again after every few runs: screws loosen with vibration, solder does not.</li></ul></section>`,
    challenges: ['Show the battery on the web dashboard from Stage 3A, with a colour: green, amber, red.', 'Log the voltage every 10 seconds while the car drives, and plot how it falls. How many minutes does a charge last?', 'Solder (or use a screw-terminal block for) a neat connector for your line sensor array so it plugs in one way only.'],
    words: [['solder', 'a metal that melts at about 220 °C and joins parts'], ['joint', 'one soldered connection'], ['continuity', 'the multimeter beeps: the two points are connected'], ['voltage divider', 'two resistors that make a voltage smaller'], ['heat-shrink', 'tubing that shrinks with heat to cover a joint']],
  },
];

export const ALL_ROBOTICS_3B = [...LINE_FOLLOWING, ...MAZE, ...ARM, ...MAKE];
