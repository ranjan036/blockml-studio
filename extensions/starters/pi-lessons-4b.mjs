// CODE AI Level 4, Stage 4B (Class 12): systems design, an autonomous robot car, and safety
// testing, as data. build-stage4b.mjs makes the pages; test/pi-lessons-4b.test.js runs every
// program and fix-the-bug version in real Python: the robot programs drive the VIRTUAL car
// (pi/codeai/sim.py: a floor with tape, boxes and cards, a car with inertia and a camera)
// that students also use for practice at home, or the simulated Uno with the real firmware.
//
// Lesson fields as in pi-lessons-4a.mjs; a run's `sim` names the virtual world, `env` adds
// environment variables (CODEAI_SIM_FAULT, CODEAI_SIM_START ...).
import { gpio, PI_KIT } from './pi-lessons-4a.mjs';

const PREPARE = '<b>Prepare board</b>';
export const CAR_KIT = 'The robot car from Level 1–2: two-wheel chassis, 2 TT gear motors, L298N driver, battery pack (4 × AA or 2 × 18650) with a switch, HC-SR04 at the front';
const CAR_PI = 'On the car: the Raspberry Pi (4 or 5) with its camera at the front, tilted down to see the floor, powered by a USB-C power bank (5 V, 3 A), and the Uno on the Pi\'s USB';
const TAPE = 'Black insulating tape (19 mm) on a light floor or white chart paper: an oval about 1.7 m × 1 m';
export const CAR_WIRING = [
  ['L298N', 'ENA / IN1 / IN2 (left motor)', 'Uno pin 11 / 6 / 7'],
  ['L298N', 'ENB / IN3 / IN4 (right motor)', 'Uno pin 3 / 5 / 4'],
  ['L298N', '12V (or VIN) / GND', 'battery pack + / battery − and Uno GND'],
  ['HC-SR04', 'VCC / Trig / Echo / GND', 'Uno 5V / pin 9 / pin 10 / GND'],
  ['Uno', 'USB cable', 'a USB port on the Pi'],
  ['Pi', 'USB-C power', 'the power bank (not the motor battery)'],
];
export const CAR_SAFETY = [
  'Test new programs <b>in the virtual world first</b>, then with the car <b>on a box, wheels in the air</b>, and only then on the floor.',
  'Before switching on: battery switch off, wires checked, nothing loose near the wheels. Keep fingers and hair away from turning wheels.',
  'One student is the <b>safety officer</b> for every floor run: they hold the battery switch and can stop the car at any moment.',
  'The motors have their own battery. Never power the motors from the Pi, and never power the Pi from the motor battery.',
  'Drive on the floor, away from stairs, table edges, water and people\'s feet.',
];
const VIRTUAL = 'Practise at home with the <b>virtual car</b>: the same program runs on any computer with the CODE AI toolkit (see the Stage 4B page). <code>Uno()</code> becomes <code>Uno("virtual")</code>, or set <code>CODEAI_SIM</code>.';
const UNO_FW4 = `The car needs <b>CODE AI firmware 4</b> on the Uno (it has the safety guard). Once per Uno: open BlockML Studio, add the Arduino blocks, Connect, press ${PREPARE}.`;

// ---- Module 1: Systems design --------------------------------------------------------------
export const DESIGN = [
  {
    slug: 'requirements', title: 'From a Need to Requirements', sessions: 1,
    objective: 'I can turn a need into requirements that a test can check, and check them against test results with a program.',
    about: 'Every engineered system starts with a <b>need</b> ("deliver books to the library without bumping into anyone") and turns it into <b>requirements</b>: short sentences that a test can prove true or false, with a number and a unit. "Safe" is not a requirement; "stops 5 cm or more before an obstacle, in 9 runs out of 10" is. This year you design, build and test an autonomous robot car the way engineers do: need, requirements, design, build, test, improve. Today\'s program checks a robot\'s trial log against its requirements.',
    learn: ['Need → requirements → design → build → test → improve (the V model, simply)', 'A good requirement: one thing, a number, a unit, a test', 'Pass rates: "9 out of 10 runs", not "it worked once"', 'Requirements as data: a list of tuples', 'The <code>operator</code> module: comparisons as functions'],
    applied: 'Space agencies, car makers and medical device makers write thousands of numbered requirements, and every one has a test.',
    realLife: 'A lift must stop within a few millimetres of the floor and must not start with the doors open: both are requirements with tests that inspectors repeat.',
    funFact: 'NASA\'s Mars rovers were tested on Earth in "Mars yards" with rocks and slopes, and every requirement had to pass before launch.',
    kit: [PI_KIT, 'Paper for the requirements table'],
    wiring: [],
    files: {
      'trial-log.csv': `run,stop_distance_cm,lap_time_s,bumps,battery_min
1,8.5,52,0,41
2,7.0,55,0,40
3,9.5,49,0,38
4,4.0,58,1,39
5,6.5,61,0,37
6,10.0,50,0,36
7,7.5,63,0,35
8,8.0,57,0,34
9,6.0,54,0,33
10,9.0,51,0,28
`,
    },
    code: `# Check a robot's trial log against its requirements
import csv
import operator

TARGET = 0.9   # a requirement passes if 9 runs out of 10 (90%) meet it

# (name, column in the log, comparison, limit)
REQUIREMENTS = [
    ("R1 Stops 5 cm or more before an obstacle", "stop_distance_cm", ">=", 5),
    ("R2 Finishes a lap in under 60 s", "lap_time_s", "<", 60),
    ("R3 Never bumps into anything", "bumps", "==", 0),
    ("R4 Battery lasts 30 minutes or more", "battery_min", ">=", 30),
]
OPS = {">=": operator.ge, "<=": operator.le, "<": operator.lt, ">": operator.gt, "==": operator.eq}

with open("trial-log.csv") as f:
    runs = list(csv.DictReader(f))
print(f"{len(runs)} test runs\\n")

for name, column, op, limit in REQUIREMENTS:
    passed = 0
    for run in runs:
        value = float(run[column])
        if OPS[op](value, limit):
            passed += 1
    rate = passed / len(runs)
    verdict = "PASS" if rate >= TARGET else "FAIL"
    print(f"{name:45s} {passed:2d}/{len(runs)}  {verdict}")
`,
    runs: [{ expect: [/10 test runs/, /R1 Stops 5 cm or more before an obstacle\s+9\/10  PASS/, /R2 Finishes a lap in under 60 s\s+8\/10  FAIL/, /R3 Never bumps into anything\s+9\/10  PASS/, /R4 Battery lasts 30 minutes or more\s+9\/10  PASS/] }],
    plan: [{ title: 'Session 1', say: 'If you cannot test it, it is not a requirement.', steps: [
      'The need: "a robot that carries books along a corridor without hurting anyone". In pairs, write five things it must do. Underline every vague word (safe, fast, reliable).',
      'Rewrite each one with a number, a unit and a test: "stops 5 cm or more before an obstacle in 9 runs out of 10".',
      'Run the program on the trial log. Which requirement fails? Look at the log: which runs failed it?',
      'Add R5 from your own list (a new column in the CSV and a line in REQUIREMENTS). Run again.',
      'Change TARGET to 1.0 (every run must pass). What happens? Discuss: why do engineers rarely ask for 100%?',
      'Open the 🐞 version: which answers changed, and which did not?',
    ] }],
    bug: {
      symptom: 'R1, R2 and R4 give the wrong answers (R1 and R4 say 1/10, R2 says 2/10), but R3 is still right.',
      hints: ['Read the comparison line: which value is on which side?', 'Why would "==" still give the right answer?'],
      answer: 'The 🐞 version calls <code>OPS[op](limit, value)</code>: it asks "is 5 ≥ the stop distance?" instead of "is the stop distance ≥ 5?". The order of the arguments matters for ≥ and <, but not for ==, which is why R3 still looked right. Write <code>OPS[op](value, limit)</code>.',
      change: ['        if OPS[op](value, limit):', '        if OPS[op](limit, value):'],
      run: { expect: [/R1 Stops 5 cm or more before an obstacle\s+1\/10  FAIL/, /R3 Never bumps into anything\s+9\/10  PASS/] },
    },
    challenges: ['Print which runs failed each requirement ("R2 failed in runs 5, 7").', 'Give each requirement its own target (R3 must pass 10/10).', 'Write the four requirements for your own capstone robot, with their tests.'],
    words: [['requirement', 'one thing the system must do, with a number and a test'], ['csv.DictReader(f)', 'each row as a dictionary: row["lap_time_s"]'], ['operator.ge(a, b)', 'the same as a >= b'], ['OPS[op](value, limit)', 'look up a function in a dictionary, then call it'], ['f"{name:45s}"', 'text padded to 45 characters']],
  },
  {
    slug: 'state-machine', title: 'Robots Think in States', sessions: 1,
    objective: 'I can design a robot\'s behaviour as a state machine and write it as a table in Python.',
    about: 'A robot is always in one <b>state</b>: waiting, driving, blocked, arrived. <b>Events</b> move it from one state to another: "go", "obstacle", "clear". Drawing these as circles and arrows (a state diagram) before writing code catches mistakes early, such as a robot that can never get out of "blocked". In Python the arrows become a table: a dictionary from (state, event) to the next state. One event, "stop", works in every state: that is the emergency stop.',
    learn: ['States, events and transitions; drawing a state diagram', 'A transition table: a dictionary with (state, event) keys', 'Events that do nothing in a state, and why that matters', 'An event that works in every state (emergency stop)', '<code>input()</code> to try a design before it drives anything'],
    applied: 'Traffic lights, lifts, washing machines, games and every robot in this stage are state machines.',
    realLife: 'A lift: doors open, doors closing, moving up, moving down, stopped. "Doors open" and "moving" must never be true at the same time.',
    funFact: 'State machines were described in the 1950s; today chip designers use them to make sure a processor can never get stuck.',
    kit: [PI_KIT, 'Paper: draw the state diagram first'],
    wiring: [],
    code: `# A delivery robot as a state machine. Type events: go, obstacle, clear, arrived, reset, stop, quit
TRANSITIONS = {
    ("WAITING", "go"): "DRIVING",
    ("DRIVING", "obstacle"): "BLOCKED",
    ("BLOCKED", "clear"): "DRIVING",
    ("DRIVING", "arrived"): "ARRIVED",
    ("ARRIVED", "reset"): "WAITING",
}

state = "WAITING"
print("State:", state)
while True:
    event = input("event? ").strip().lower()
    if event == "quit":
        break
    if event == "stop":                     # the emergency stop works in every state
        new = "WAITING"
    elif (state, event) in TRANSITIONS:
        new = TRANSITIONS[(state, event)]
    else:
        print(f"  '{event}' does nothing in {state}")
        continue
    print(f"  {state} -> {new}")
    state = new
print("Last state:", state)
`,
    runs: [{ inputs: ['go', 'obstacle', 'go', 'clear', 'arrived', 'reset', 'go', 'stop', 'quit'], expect: [/ {2}WAITING -> DRIVING\n/, / {2}DRIVING -> BLOCKED\n/, / {2}'go' does nothing in BLOCKED\n/, / {2}BLOCKED -> DRIVING\n/, / {2}DRIVING -> ARRIVED\n/, / {2}ARRIVED -> WAITING\n/, / {2}DRIVING -> WAITING\n/, /Last state: WAITING/] }],
    plan: [{ title: 'Session 2', say: 'Draw it before you code it.', steps: [
      'Draw the delivery robot\'s state diagram from the table: four circles, five arrows, and "stop" from every state.',
      'Run the program and drive it with events. Try an event that should do nothing: is the message right?',
      'Add a state LOW_BATTERY: from DRIVING on "battery", and back to WAITING on "charged". Draw it first, then add two lines.',
      'Find a trap: is there any state the robot can never leave? Any state it can never reach?',
      'Open the 🐞 version and send: go, obstacle, clear. What goes wrong?',
    ] }],
    bug: {
      symptom: '"go" prints WAITING -> DRIVING, but then "obstacle" says it does nothing in WAITING.',
      hints: ['After a transition, which variable should hold the new state?', 'Read the last line inside the loop.'],
      answer: 'The 🐞 version stores the new state in <code>new_state</code>, a variable nothing reads, so <code>state</code> stays WAITING for ever. The line must be <code>state = new</code>. A good habit: print the state at the top of each loop while testing.',
      change: ['    state = new', '    new_state = new'],
      run: { inputs: ['go', 'obstacle', 'quit'], expect: [/ {2}WAITING -> DRIVING\n/, / {2}'obstacle' does nothing in WAITING\n/] },
    },
    challenges: ['Count how many times each state was entered and print the counts at the end.', 'Keep a history list and print the robot\'s whole journey: WAITING → DRIVING → …', 'Write the state machine for a lift (four states), with its table.'],
    words: [['state', 'what the robot is doing now'], ['event', 'something that happens (a sensor, a button, a message)'], ['transition', 'an arrow: from a state, on an event, to a new state'], ['TRANSITIONS[(state, event)]', 'a dictionary with a pair (tuple) as the key'], ['continue', 'skip the rest of the loop and ask again']],
  },
  {
    slug: 'loop-timing', title: 'The Time Budget', sessions: 1,
    objective: 'I can measure how long each step of a robot\'s loop takes and check it against a loop-rate requirement.',
    about: 'A robot car looks, thinks and acts in a <b>loop</b>. If the loop is slow, the car drives blind between pictures: at 30 cm/s and 2 loops a second it moves 15 cm before it can react. So a robot has a <b>time budget</b>: "the control loop runs at least 10 times a second". Today you time every step of a line-following loop with <code>time.perf_counter()</code> on the virtual car\'s camera, find the slowest step, and check the requirement.',
    learn: ['Loop rate (loops per second) and loop time (milliseconds)', '<code>time.perf_counter()</code> for timing code', 'Finding the slowest step (the bottleneck)', 'How far the car moves between two looks', 'The virtual car and its camera: <code>Uno("virtual")</code>, <code>Camera()</code>'],
    applied: 'Self-driving cars, drones and game engines all have strict time budgets: a game must draw 60 pictures a second, a drone corrects its motors hundreds of times a second.',
    realLife: 'A car\'s airbag controller must decide in about 15 milliseconds whether a crash is happening.',
    funFact: 'A 60 frames-per-second game has under 17 milliseconds for everything in each picture: physics, sound, drawing.',
    kit: [PI_KIT, 'Nothing else: today uses the virtual car (on the Pi or any computer with the toolkit)'],
    wiring: [],
    code: `# Time each step of a line-following loop: is it fast enough?
import time
import cv2
from codeai import Uno, Camera

uno = Uno("virtual")             # the virtual car (no wires today)
camera = Camera(320, 240)        # its camera looks at the floor
LOOPS = 60
times = {"look": 0.0, "think": 0.0, "decide": 0.0}

start = time.perf_counter()
for i in range(LOOPS):
    t0 = time.perf_counter()
    frame = camera.read()                                    # look
    t1 = time.perf_counter()
    grey = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)           # think: find the dark line
    _, mask = cv2.threshold(grey[180:, :], 80, 255, cv2.THRESH_BINARY_INV)
    m = cv2.moments(mask)
    t2 = time.perf_counter()
    error = (m["m10"] / m["m00"] - 160) / 160 if m["m00"] else 0   # decide
    # time.sleep(0.1)   # (a pause someone used while debugging)
    t3 = time.perf_counter()
    times["look"] += t1 - t0
    times["think"] += t2 - t1
    times["decide"] += t3 - t2
total = time.perf_counter() - start

for step, seconds in times.items():
    print(f"{step:7s} {seconds / LOOPS * 1000:6.1f} ms per loop")
rate = LOOPS / total
print(f"Loop rate: {rate:.1f} loops per second")
print(f"At 30 cm/s the car moves {30 / rate:.1f} cm between two looks")
print("Requirement: 10 loops per second or more:", "PASS" if rate >= 10 else "FAIL")
`,
    runs: [{ expect: [/look +\d+\.\d ms per loop/, /think +\d+\.\d ms per loop/, /Loop rate: (1\d|2\d|3\d)\.\d loops per second/, /PASS/] }],
    plan: [{ title: 'Session 3', say: 'Fast enough is a number.', steps: [
      'Run the program. Which step takes longest? Why is "look" about 33 ms? (The camera gives 30 pictures a second.)',
      'Change the picture to 640 × 480. What happens to "think"? To the loop rate?',
      'Add an AI step: <code>ObjectFinder().find(frame)</code> inside the loop (on the Pi). How many loops a second now? Could a car use it on every picture?',
      'Fix it: run the AI only every 5th loop (<code>if i % 5 == 0</code>). Measure again.',
      'Open the 🐞 version. What is the loop rate, and how far does the car move between looks?',
    ] }],
    bug: {
      symptom: 'The loop rate is below 10 loops a second and the requirement FAILs, though "look" and "think" are no slower than before.',
      hints: ['Which step got slow?', 'Look for a line that is not looking, thinking or deciding.'],
      answer: 'The 🐞 version left a debugging pause, <code>time.sleep(0.1)</code>, inside the loop: 100 ms extra every time, so the car moves about 4 cm blind between looks. Remove it (or turn it back into a comment). Measuring each step shows exactly where the time goes.',
      change: ['    # time.sleep(0.1)   # (a pause someone used while debugging)', '    time.sleep(0.1)   # (a pause someone used while debugging)'],
      run: { expect: [/decide +1\d\d\.\d ms per loop/, /Loop rate: [5-9]\.\d loops per second/, /FAIL/] },
    },
    challenges: ['Time 320 × 240, 640 × 480 and 1280 × 720 pictures and make a table.', 'Print the slowest single loop as well as the average.', 'On the Pi: time FaceFinder and ObjectFinder and write each one\'s loops per second in your design notes.'],
    words: [['time.perf_counter()', 'a very precise stopwatch, in seconds'], ['loop rate', 'loops per second'], ['bottleneck', 'the slowest step, which limits everything'], ['times[step] += t1 - t0', 'add this loop\'s time to the total'], ['Uno("virtual")', 'the virtual car instead of a real Uno']],
  },
  {
    slug: 'parts-as-classes', title: 'Build and Test the Parts First', sessions: 1,
    objective: 'I can write a robot part as a Python class and test it with assert before it goes on the robot.',
    about: 'Big systems are built from small <b>parts</b> that are tested on their own first (<b>unit tests</b>). A robot\'s speed should never jump from full forward to full backward: that strains the gears and makes the car jerk. Today you write a <code>SpeedRamp</code> class that changes the speed a little at a time and never goes past ±100, and prove it works with <code>assert</code> lines, before it ever drives a wheel.',
    learn: ['Classes: <code>__init__</code>, attributes, methods', 'One part, one job: a speed ramp', 'Unit tests with <code>assert</code>', 'Edge cases: going backwards, asking for too much', 'Why parts are tested away from the robot'],
    applied: 'Software teams run thousands of unit tests every time someone changes the code; a robot\'s parts are tested on a bench before they go on the robot.',
    realLife: 'An electric train or a lift speeds up and slows down gently, never at once: a ramp like this one.',
    funFact: 'The Ariane 5 rocket was lost in 1996 because a number too big for its variable was not tested; one unit test with an edge case could have caught it.',
    kit: [PI_KIT],
    wiring: [],
    code: `# A robot part as a class, tested before it goes on the robot
class SpeedRamp:
    """Changes the speed a little at a time, and never past -100 or 100."""

    def __init__(self, step=10):
        self.step = step
        self.speed = 0

    def towards(self, target):
        target = max(-100, min(100, target))          # never past the limits
        if target > self.speed:
            self.speed = min(target, self.speed + self.step)
        elif target < self.speed:
            self.speed = max(target, self.speed - self.step)
        return self.speed


# ---- unit tests ------------------------------------------------------------
ramp = SpeedRamp(step=10)
assert ramp.towards(35) == 10, "one step up"
assert ramp.towards(35) == 20
assert ramp.towards(35) == 30
assert ramp.towards(35) == 35, "stops at the target, not past it"
print("ok: speeds up in steps")

for i in range(20):
    ramp.towards(-200)
assert ramp.speed == -100, "never past -100"
print("ok: slows down, goes backwards, stops at -100")

ramp2 = SpeedRamp(step=25)
speeds = [ramp2.towards(100) for i in range(6)]
assert speeds == [25, 50, 75, 100, 100, 100], speeds
print("ok: a bigger step")
print("All tests passed: the part is ready for the robot")
`,
    runs: [{ expect: [/ok: speeds up in steps\nok: slows down, goes backwards, stops at -100\nok: a bigger step\nAll tests passed/] }],
    plan: [{ title: 'Session 4', say: 'Test the part, then trust the part.', steps: [
      'Read the class: what does <code>towards</code> do when the target is above the speed? Below? Equal?',
      'Run the tests. Then break the class on purpose (change <code>min</code> to <code>max</code>): which test catches it?',
      'Add a test of your own: from speed 0, towards(5) with step 10 must give 5.',
      'Write a second part: <code>Smoother</code>, which returns the average of the last 5 distance readings. Write its tests first.',
      'Open the 🐞 version and run it. Read the error: which test failed, and what does the message say?',
    ] }],
    bug: {
      symptom: 'The program stops with <code>AssertionError: never past -100</code>.',
      hints: ['Which line keeps the target between -100 and 100?', 'Try <code>print(ramp.speed)</code> before the failing test.'],
      answer: 'The 🐞 version only limits the top: <code>min(100, target)</code>. Asked for -200, the ramp keeps going down to -200. The clamp needs both ends: <code>max(-100, min(100, target))</code>. The unit test caught it on the desk, not on the floor.',
      change: ['        target = max(-100, min(100, target))          # never past the limits', '        target = min(100, target)                     # never past the limits'],
      run: { error: 'AssertionError: never past -100', expect: [/ok: speeds up in steps/] },
    },
    challenges: ['Give SpeedRamp a method <code>stop_now()</code> for emergencies (no ramp) and test it.', 'Write the Smoother part and three tests for it.', 'Move SpeedRamp into its own file <code>robot_parts.py</code> and import it from a test file.'],
    words: [['class', 'a design for objects: what they remember and what they can do'], ['self.speed', 'what this object remembers'], ['assert test, "message"', 'stop with an error if the test is False'], ['unit test', 'a test of one small part on its own'], ['edge case', 'an unusual input at the limits (-200, 0, exactly the target)']],
  },
  {
    slug: 'black-box', title: 'The Black Box Recorder', sessions: 1,
    objective: 'I can make a robot record what it did and what it sensed, and plot the record afterwards.',
    about: 'Aeroplanes carry a <b>flight recorder</b> (the "black box") so that after anything goes wrong, engineers can see exactly what happened. Robots need one too: when the car bumps into something, the record shows what it sensed and what it decided just before. Today the virtual car drives towards a box and back while the program writes a <b>telemetry log</b>: time, wheel speeds and distance, ten times a second, into a CSV file. A second program plots it.',
    learn: ['Telemetry: recording a machine\'s data while it runs', 'Writing a CSV row every loop; <code>flush()</code>', 'Time since the start: <code>time.monotonic()</code>', 'Plotting a log with matplotlib', 'Reading a log to explain what happened'],
    applied: 'Racing teams, drones, satellites and every self-driving test car record telemetry and study it after each run.',
    realLife: 'An aeroplane\'s flight data recorder stores thousands of numbers a second and is built to survive a crash and fire.',
    funFact: 'Black boxes are actually bright orange, so they are easier to find.',
    kit: [PI_KIT, 'The virtual car today; the real car in the next lessons'],
    wiring: [],
    code: `# The black box: record time, wheel speeds and distance while the car drives
import csv
import time
from codeai import Uno, Car

car = Car(Uno("virtual:room"))      # the virtual room, facing a box
start = time.monotonic()

with open("black_box.csv", "w", newline="") as f:
    log = csv.writer(f)
    log.writerow(["time_s", "left", "right", "distance_cm"])
    for plan_left, plan_right, seconds in [(70, 70, 2.0), (0, 0, 1.0), (-70, -70, 2.0), (0, 0, 0.5)]:
        car.drive(plan_left, plan_right)
        until = time.monotonic() + seconds
        while time.monotonic() < until:
            t = time.monotonic() - start
            d = car.distance_cm()
            log.writerow([f"{t:.2f}", car.left_speed, car.right_speed, d])
            time.sleep(0.1)
        f.flush()                    # write to the card now, in case of a crash

with open("black_box.csv") as f:
    rows = list(csv.DictReader(f))
print(len(rows), "rows recorded")
closest = min(float(r["distance_cm"]) for r in rows)
print(f"Closest to the box: {closest:.1f} cm")
`,
    runs: [{ sim: 'room', expect: [/^(4\d|5\d) rows recorded/m, /Closest to the box: (4\d|5\d|6\d)\.\d cm/, /VIRTUAL: the car drove (0\.9\d|1\.\d\d) m in [5-7]\.\d s, 0 bumps/], made: ['black_box.csv'] }],
    extraPrograms: [{
      file: 'plot_black_box.py', title: 'Plot the record', about: 'Run it after the recorder: it draws the distance and the wheel speeds against time and saves <code>black_box.png</code>.',
      code: `# Plot the black box record
import pandas as pd
import matplotlib.pyplot as plt

log = pd.read_csv("black_box.csv")
fig, (top, bottom) = plt.subplots(2, 1, sharex=True, figsize=(8, 6))
top.plot(log["time_s"], log["distance_cm"], color="tab:blue")
top.set_ylabel("distance (cm)")
top.set_title("What the car sensed")
bottom.plot(log["time_s"], log["left"], label="left wheel")
bottom.plot(log["time_s"], log["right"], label="right wheel", linestyle="--")
bottom.set_ylabel("speed (%)")
bottom.set_xlabel("time (s)")
bottom.legend()
plt.tight_layout()
plt.savefig("black_box.png")
print("Saved black_box.png:", len(log), "rows")
`,
      runs: [{ files: { 'black_box.csv': 'time_s,left,right,distance_cm\n0.00,70.0,70.0,90.0\n0.10,70.0,70.0,89.1\n0.20,0.0,0.0,87.9\n' }, expect: [/Saved black_box.png: 3 rows/], made: ['black_box.png'] }],
    }],
    plan: [{ title: 'Session 5', say: 'If it is not recorded, it did not happen.', steps: [
      'Run the recorder in the virtual room. Open <code>black_box.csv</code> in Thonny (or LibreOffice): find the moment the car stopped.',
      'Run <code>plot_black_box.py</code>. Explain the shape of the distance line: why does it keep falling a little after the wheels stop? (Inertia.)',
      'Add a column <code>note</code>: "forward", "stop", "back". Plot it as coloured bands (challenge).',
      'Why <code>f.flush()</code>? Discuss what is lost if the robot\'s power is cut before the file is closed.',
      'Open the 🐞 version and run it. How many rows are recorded? Why?',
    ] }],
    bug: {
      symptom: 'The car drives, but the log has only a handful of rows, all from the last half-second.',
      hints: ['Where is the file opened? How many times?', 'What does "w" do to a file that already has rows in it?'],
      answer: 'The 🐞 version opens the file with <code>"w"</code> again for every part of the plan, and "w" empties the file each time, so only the last part (0.5 s, about 5 rows) is left. Open the file once, before the loop (or use <code>"a"</code> to add). A black box that forgets is no use after an accident.',
      change: ['with open("black_box.csv", "w", newline="") as f:\n    log = csv.writer(f)\n    log.writerow(["time_s", "left", "right", "distance_cm"])\n    for plan_left, plan_right, seconds in [(70, 70, 2.0), (0, 0, 1.0), (-70, -70, 2.0), (0, 0, 0.5)]:\n        car.drive', 'for plan_left, plan_right, seconds in [(70, 70, 2.0), (0, 0, 1.0), (-70, -70, 2.0), (0, 0, 0.5)]:\n    with open("black_box.csv", "w", newline="") as f:\n        log = csv.writer(f)\n        log.writerow(["time_s", "left", "right", "distance_cm"])\n        car.drive'],
      run: { sim: 'room', expect: [/^[4-6] rows recorded/m] },
    },
    challenges: ['Record the car\'s camera too: save a picture every second as <code>frame_001.jpg</code> … (the robot\'s "dash cam").', 'Write a program that reads the log and prints every moment the distance fell below 30 cm.', 'Keep only the last 60 seconds of the log (a ring buffer) so the card never fills.'],
    words: [['telemetry', 'data a machine records about itself while it runs'], ['csv.writer(f).writerow([...])', 'write one row of the CSV file'], ['f.flush()', 'send what is waiting to the card now'], ['time.monotonic()', 'seconds that only go forwards (good for timing)'], ['pd.read_csv', 'read the log as a table to plot']],
  },
];


// ---- Module 2: The robot car ---------------------------------------------------------------
export const CAR = [
  {
    slug: 'meet-the-car', title: 'The Pi Drives the Car', sessions: 1,
    objective: 'I can build the Pi onto the robot car and drive it forward, back and round from Python, first in the virtual world.',
    about: 'The robot car from Levels 1–2 gets a new brain. The Uno still drives the motors through the L298N, but now the <b>Pi rides on top</b>, with its camera at the front and its own power bank, and tells the Uno what to do over USB. The toolkit\'s <code>Car</code> does the motor wiring for you: <code>car.drive(left, right)</code> takes each wheel\'s speed in percent. Every program in this stage runs first on the <b>virtual car</b>, then on the real one, wheels in the air, then on the floor.',
    learn: ['The car\'s system: Pi (thinks, sees) → USB → Uno (motors, distance) → L298N → motors', '<code>Car(uno)</code>, <code>car.drive(left, right)</code>, <code>forward</code>, <code>backward</code>, <code>stop</code>', 'Spinning on the spot: one wheel forward, one back', 'The dead zone: below about 25% a TT motor does not turn', 'The test ladder: virtual → wheels in the air → floor'],
    applied: 'Warehouse robots, robot lawn mowers and floor-cleaning robots are all two-wheel "differential drive" cars like this one.',
    realLife: 'A wheelchair turns the same way: one wheel faster than the other, or one forward and one back to spin on the spot.',
    funFact: 'The Mars rovers drive at about 4 cm per second: slower than this car at 40%.',
    kit: [PI_KIT, CAR_KIT, CAR_PI],
    wiring: CAR_WIRING,
    safety: CAR_SAFETY,
    code: `# First drive: forward, back, spin right and left, and a speed too slow to move
import time
from codeai import Uno, Car

SPEED = 70
car = Car(Uno())          # the real car (or the virtual one: CODEAI_SIM=room)
print("Car ready:", car)

def run(name, left, right, seconds):
    before = car.distance_cm()
    car.drive(left, right)
    car.wait(seconds)                    # wait while driving (not time.sleep: see Two Ways to Stop)
    car.stop()
    car.wait(0.5)                        # let it roll to a stop
    after = car.distance_cm()
    print(f"{name:11s} distance ahead {before:5.1f} -> {after:5.1f} cm")

run("forward", SPEED, SPEED, 1.0)
run("backward", -SPEED, -SPEED, 1.0)
run("spin right", SPEED, -SPEED, 0.4)
run("spin left", -SPEED, SPEED, 0.4)
run("very slow", 20, 20, 1.0)
print("Done:", car)
`,
    runs: [{ sim: 'room', expect: [/Car ready: <Car left \+0% right \+0%>/, /forward +distance ahead +(99|100|101)\.\d -> +[6-8]\d\.\d cm/, /very slow +distance ahead/, /VIRTUAL: the car drove 0\.[4-9]\d m/, /, 0 bumps/] }],
    plan: [{ title: 'Session 6', say: 'Virtual first, then wheels in the air, then the floor.', steps: [
      `${UNO_FW4}`,
      'Run the program on the <b>virtual car</b> (change <code>Uno()</code> to <code>Uno("virtual:room")</code>, or set <code>CODEAI_SIM=room</code> as the Stage 4B page shows). Watch the Virtual world window.',
      'Build: fix the Pi, its power bank and the camera on the car (camera at the front, tilted down). Wire the Uno as in the table. Battery switch OFF.',
      'Put the car <b>on a box, wheels in the air</b>. Battery on. Run. Does each wheel turn the right way? If one turns backwards, swap that motor\'s two wires at the L298N.',
      'On the floor, facing a wall about 1 m away, with the safety officer on the battery switch. Run. Compare the numbers with the virtual car\'s.',
      'Does "very slow" move? Find the slowest speed that moves your car (try 20, 25, 30 …).',
      'Open the 🐞 version. What does the car do? What does the virtual world report?',
    ] }],
    bug: {
      symptom: 'Nothing moves at all: every distance stays the same, and the virtual world says the car drove 0.00 m.',
      hints: ['What speed does the 🐞 version use?', 'What did you find out about "very slow"?'],
      answer: 'The 🐞 version sets <code>SPEED = 20</code>. Below about 25% the motors get too little power to turn the gears (the <b>dead zone</b>), so the car never moves though the program runs. Use 50% or more; find your own car\'s dead zone and write it in your design notes.',
      change: ['SPEED = 70', 'SPEED = 20'],
      run: { sim: 'room', expect: [/VIRTUAL: the car drove 0\.00 m/] },
    },
    challenges: ['Drive a square: forward, spin right 90°, four times. How close to the start does it end?', 'Make the car drive in a circle: one wheel faster than the other.', 'Find the time that spins exactly 90° at speed 60, by trying.'],
    words: [['Car(Uno())', 'the robot car, driven by the Uno'], ['car.wait(seconds)', 'wait while the car drives'], ['car.drive(left, right)', 'each wheel\'s speed, -100 to 100 percent'], ['car.distance_cm()', 'the HC-SR04 at the front'], ['dead zone', 'speeds too small to move the motor'], ['differential drive', 'steering by turning two wheels at different speeds']],
  },
  {
    slug: 'guard-and-stop', title: 'Two Ways to Stop', sessions: 1,
    objective: 'I can give a robot two independent ways to stop: an emergency stop button, and a guard that stops it when its program freezes.',
    about: 'A robot must stop safely even when something goes wrong. <b>Layer 1</b>: a big <b>emergency stop button</b> on the Pi that a person can hit. <b>Layer 2</b>: the Uno\'s <b>guard</b> (firmware 4): if the Pi says nothing for half a second, because the program froze, crashed or the cable came out, the Uno switches the motors off <i>by itself</i>. A safety layer must not depend on the thing it protects against: the guard runs on the Uno, so it still works when the Pi does not. Engineers call this a <b>fail-safe</b> design.',
    learn: ['Fail-safe: when something fails, the system ends up safe', 'An emergency stop button with gpiozero events', 'The Uno\'s guard: <code>Car(uno, guard=0.5)</code>', 'Testing a safety layer by making the failure happen on purpose', 'Independent layers: why the guard lives on the Uno, not the Pi'],
    applied: 'Every industrial robot has a red emergency stop; trains have a "dead man\'s handle" that brakes when the driver lets go; lawn mowers stop when you release the handle.',
    realLife: 'A train driver must keep pressing a pedal or handle; if they faint and let go, the train brakes by itself.',
    funFact: 'Emergency stop buttons are red on a yellow background by international standard (ISO 13850), so anyone can find them in a hurry.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, 'A big push button (an arcade button is ideal) and two jumper wires'],
    wiring: [...CAR_WIRING, ['Stop button', 'one leg / other leg', `Pi ${gpio(26)} / Pi GND (pin 39)`]],
    safety: CAR_SAFETY,
    code: `# Two safety layers: an emergency stop button on the Pi, and the Uno's guard
import time
from gpiozero import Button
from codeai import Uno, Car

car = Car(Uno(), guard=0.5)   # the Uno stops the motors if the Pi is silent for 0.5 s
stop_button = Button(26)      # between GPIO 26 and GND
stopped = False

def emergency():
    global stopped
    stopped = True
    car.stop()
    print("EMERGENCY STOP")

stop_button.when_pressed = emergency

car.forward(70)
start = time.monotonic()
while time.monotonic() - start < 2 and not stopped:
    print(f"driving, {car.distance_cm():5.1f} cm ahead")
    car.wait(0.25)

if not stopped:
    print("Now the program freezes for 3 seconds, like a stuck AI step...")
    time.sleep(3)                    # time.sleep sends nothing to the Uno: a real freeze
    print(f"Back. Distance ahead: {car.distance_cm():.1f} cm")
car.stop()
`,
    runs: [
      { sim: 'room', expect: [/driving, +\d+\.\d cm ahead/, /Now the program freezes/, /VIRTUAL: the Uno's guard stopped the motors \(no message for 500 ms\)/, /Back\. Distance ahead: [3-6]\d\.\d cm/, /, 0 bumps/], notExpect: [/EMERGENCY/] },
      { sim: 'room', driver: 'wait(1)\npress(26)', expect: [/EMERGENCY STOP/, /, 0 bumps/], notExpect: [/freezes/] },
    ],
    plan: [{ title: 'Session 7', say: 'A safety layer must work when everything else has failed.', steps: [
      'Run it on the virtual car and read what the virtual world reports during the freeze.',
      'Wire the stop button (GPIO 26 to GND). Run again and press it while the car drives.',
      'On the real car, wheels in the air first: run it and watch the wheels during the freeze. Then on the floor, facing a wall about 1 m away.',
      'Test the cable failure: while the car drives (wheels in the air), pull the Uno\'s USB cable out. What happens? Why does the Uno lose power too, and is that safe?',
      'Write a test card for each layer: what you did, what should happen, what happened.',
      'Open the 🐞 version in the virtual world. What happens during the freeze?',
    ] }],
    bug: {
      symptom: 'During the freeze the car keeps driving and bumps into the box.',
      hints: ['Which layer should have stopped the car during the freeze?', 'Look at how the car is made.'],
      answer: 'The 🐞 version makes the car with <code>guard=0</code>: the guard is switched off, so when the program freezes nothing stops the motors. The stop button cannot help either, because the program that would react to it is frozen. Keep <code>guard=0.5</code> (or 1.0) on every car program.',
      change: ['car = Car(Uno(), guard=0.5)', 'car = Car(Uno(), guard=0)  '],
      run: { sim: 'room', expect: [/VIRTUAL: bump! The car hit box 2/, /, 1 bump\b/], notExpect: [/guard stopped/] },
    },
    challenges: ['Add an LED on the Uno (pin 8) that lights while the car may move.', 'After an emergency stop, the car must not start again until the button is pressed for 2 seconds (a "reset").', 'Make the guard shorter (0.2 s). What goes wrong when the program does slow work, such as the AI models? Find a safe value.'],
    words: [['fail-safe', 'when something fails, the system ends up safe'], ['guard', 'the Uno stops the motors if the Pi is silent too long'], ['emergency stop', 'a button that stops everything, always'], ['when_pressed = emergency', 'run emergency() when the button is pressed'], ['global stopped', 'let the function change the main program\'s variable']],
  },
  {
    slug: 'calibrate', title: 'Measure Your Car', sessions: 1,
    objective: 'I can measure how far my car moves at each speed and use the numbers in my design.',
    about: 'Every car is a little different: motors, batteries, wheels, floor. A designer cannot guess how fast the car goes at 60%; they <b>measure</b> it. Today the car faces a wall, measures the distance, drives for one second at each speed, measures again, and drives back. The table of results is your car\'s <b>calibration</b>. It shows the dead zone, and that speed in percent is not speed in cm/s. Measure with a fresh battery and with a tired one: the numbers change.',
    learn: ['Calibration: measuring a real system before trusting its numbers', 'Distance moved = distance before − distance after', 'Why 60% is not "60% of the top speed"', 'Repeating a measurement and taking the average', 'Recording the conditions (battery, floor) with the results'],
    applied: 'Every measuring instrument and every robot is calibrated: weighing scales in shops, speedometers, factory robot arms.',
    realLife: 'A shop\'s weighing scale has a government seal showing it was checked against a known weight.',
    funFact: 'The kilogram used to be a metal cylinder kept in a vault near Paris; since 2019 it is defined by a constant of nature.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, 'A wall or a big box, and a metre ruler to check the sensor'],
    wiring: CAR_WIRING,
    safety: CAR_SAFETY,
    code: `# How far does the car move in one second at each speed?
import time
from codeai import Uno, Car

car = Car(Uno())
print("Facing a wall about 1 m away")
results = {}
for speed in [20, 40, 60, 80, 100]:
    before = car.distance_cm()
    car.forward(speed)
    car.wait(1)
    car.stop()
    car.wait(0.5)                   # roll to a stop
    after = car.distance_cm()
    moved = before - after
    results[speed] = moved
    print(f"speed {speed:3d}%: moved {moved:5.1f} cm")
    car.backward(speed)             # back to the start
    car.wait(1)
    car.stop()
    car.wait(0.5)

slowest = min((s for s, cm in results.items() if cm > 1), default=None)
print(f"The car needs at least {slowest}% to move")
`,
    runs: [{ sim: 'room', expect: [/speed {2}20%: moved +-?0\.\d cm/, /speed {2}60%: moved +1\d\.\d cm/, /speed 100%: moved +[3-4]\d\.\d cm/, /The car needs at least 40% to move/, /, 0 bumps/] }],
    plan: [{ title: 'Session 8', say: 'Measure, do not guess.', steps: [
      'Run it on the virtual car. Draw a graph by hand: speed % across, cm moved up. Is it a straight line through 0?',
      'Check the sensor first: put the real car 50 cm from a wall (ruler). What does <code>car.distance_cm()</code> say?',
      'Run on the real car on the floor (safety officer ready). Run it three times and average each speed.',
      'Write the results, the battery (fresh or used) and the floor type in your design notes. Run again with a tired battery: what changed?',
      'Add a spin test: spin right at 60% for 0.5 s and measure the angle with a protractor on paper under the car.',
      'Open the 🐞 version. What does every speed say, and why?',
    ] }],
    bug: {
      symptom: 'Every speed says it moved about 0 cm, and the last line says the car needs at least None% to move, though the car clearly drives.',
      hints: ['When is the second distance measured?', 'Put a print with <code>time.monotonic()</code> next to each measurement.'],
      answer: 'The 🐞 version measures <code>after</code> straight after starting the motors, before the car has moved, so before − after is about 0 every time. The measurement must come after the drive and the stop: drive, wait, stop, wait, then measure.',
      change: ['    car.forward(speed)\n    car.wait(1)\n    car.stop()\n    car.wait(0.5)                   # roll to a stop\n    after = car.distance_cm()', '    car.forward(speed)\n    after = car.distance_cm()\n    car.wait(1)\n    car.stop()\n    car.wait(0.5)                   # roll to a stop'],
      run: { sim: 'room', expect: [/The car needs at least None% to move/] },
    },
    challenges: ['Measure each speed three times and print the average and the spread (max − min).', 'Turn your table into a function <code>cm_per_s(speed)</code> and use it to drive exactly 30 cm.', 'Calibrate the turn: find the time for a 90° spin at 60%, then drive a square.'],
    words: [['calibration', 'measuring a real system so its numbers can be trusted'], ['before - after', 'how far the car came closer to the wall'], ['min(..., default=None)', 'the smallest, or None if there is nothing'], ['s for s, cm in results.items() if cm > 1', 'the speeds that moved more than 1 cm'], ['average', 'add the measurements, divide by how many']],
  },
  {
    slug: 'stopping-distance', title: 'Stopping Distance', sessions: 1,
    objective: 'I can measure how far the car slides after braking at each speed and choose a safe braking distance.',
    about: 'A car cannot stop instantly: it keeps rolling for a moment after the motors switch off (<b>inertia</b>), and the program needs time to notice the obstacle (<b>reaction time</b>). The faster it goes, the further it slides. Today the car drives at a box at four speeds, brakes when the box is 30 cm away, and measures where it really stopped. The result is a safety rule for your design: brake early enough for the speed you drive.',
    learn: ['Reaction distance + braking distance = stopping distance', 'Inertia: the car keeps moving for a moment', 'Braking from a loop: <code>while</code> until the sensor says stop', 'Why <code>0 &lt; d</code>: 0 means "no echo", not "touching"', 'Turning a measurement into a design rule'],
    applied: 'Road safety rules, train signals and lift controls are all based on measured stopping distances.',
    realLife: 'A car at 50 km/h needs about 25 m to stop on a dry road, and much more in the rain.',
    funFact: 'A loaded freight train can need more than 1.5 km to stop: that is why railway signals are placed so far ahead.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, 'A big box as the obstacle (cardboard, so no harm done)'],
    wiring: CAR_WIRING,
    safety: CAR_SAFETY,
    code: `# How far does the car slide after it brakes? Faster means further
import time
from codeai import Uno, Car

BRAKE_AT = 30          # cm: brake when the box is this close
car = Car(Uno())
print("speed  braked at  stopped at  slid")
for speed in [40, 60, 80, 100]:
    car.forward(speed)
    while True:
        d = car.distance_cm()
        if 0 < d < BRAKE_AT:
            break
    car.stop()
    car.wait(1)                         # let it roll to a stop
    stopped = car.distance_cm()
    print(f"{speed:4d}%  {d:7.1f} cm  {stopped:7.1f} cm  {d - stopped:4.1f} cm")
    car.backward(60)                    # back to about 80 cm away
    while car.distance_cm() < 80:
        pass
    car.stop()
    car.wait(1)
`,
    runs: [{ sim: 'room', expect: [/^ {2}40% +2\d\.\d cm +2\d\.\d cm +[0-3]\.\d cm/m, /^ 100% +2\d\.\d cm +[12]\d\.\d cm +([5-9]|1\d)\.\d cm/m, /, 0 bumps/] }],
    plan: [{ title: 'Session 9', say: 'Fast cars need early brakes.', steps: [
      'Run it on the virtual car. Plot slid (cm) against speed: what shape is it?',
      'On the real car (box, not a wall, and the safety officer ready): run it. Compare with the virtual car.',
      'Your rule: BRAKE_AT must be at least the slide at your top speed + a safety margin. Choose the margin and write why.',
      'Discuss: why does reaction time matter more if the camera loop is slow? (Remember the time budget lesson.)',
      'Open the 🐞 version in the virtual world. What happens, and why does the program never end?',
    ] }],
    bug: {
      symptom: 'At the first speed the car drives straight into the box, and the program never ends.',
      hints: ['What unit does the sensor give? What unit is BRAKE_AT in?', 'Can the sensor ever say less than 0.3?'],
      answer: 'The 🐞 version writes <code>BRAKE_AT = 0.3</code> in metres, but the sensor gives centimetres. "Brake when closer than 0.3 cm" can never happen (the HC-SR04 reads 2 cm at the closest), so the car never brakes and keeps pushing into the box. Write the unit next to every number, and keep one unit in the whole program.',
      change: ['BRAKE_AT = 30          # cm: brake when the box is this close', 'BRAKE_AT = 0.3         # m: brake when the box is this close'],
      run: { sim: 'room', driver: 'wait(17)\nend()', expect: [/VIRTUAL: bump! The car hit box 2/, /\[stopped\]/, /, 1 bump\b/] },
    },
    challenges: ['Brake earlier at higher speeds: BRAKE_AT = 10 + speed / 5. Does every speed now stop at the same distance?', 'Slow down in steps instead of stopping at once (60% at 50 cm, 40% at 35 cm, stop at 25 cm).', 'Measure the slide on a carpet and on a smooth floor.'],
    words: [['inertia', 'a moving thing keeps moving until something slows it'], ['stopping distance', 'reaction distance + braking distance'], ['while True: … break', 'repeat until a condition is met'], ['0 < d < BRAKE_AT', 'between 0 and BRAKE_AT (0 means no echo)'], ['safety margin', 'extra distance for things you did not measure']],
  },
  {
    slug: 'remote-car', title: 'Phone Remote with a Watchdog', sessions: 2,
    objective: 'I can drive the car from a phone over Wi-Fi, safely: with a secret code, and a watchdog that stops the car when the phone goes quiet.',
    about: 'The Pi serves a web page with five buttons; any phone on the same Wi-Fi drives the car. While a button is held, the page sends the move every 0.15 s. That design is a safety feature: if the phone\'s Wi-Fi drops, its battery dies or someone closes the page, the messages stop, and a <b>watchdog</b> thread on the Pi stops the car after half a second. The Pi itself is fine, so it keeps the Uno\'s guard happy: each layer watches for a different failure.',
    learn: ['A Flask web page that sends commands with <code>fetch</code>', 'Hold-to-drive: repeated messages instead of one "start" message', 'A watchdog thread: <code>threading.Thread(target=…, daemon=True)</code>', 'Which failure each layer catches: watchdog (phone), guard (Pi), stop button (people)', 'A secret code and 403 Forbidden'],
    applied: 'Remote-controlled cranes, drones and bomb-disposal robots stop or land by themselves when they lose the controller\'s signal.',
    realLife: 'A drone that loses its remote\'s signal hovers, then flies home and lands by itself ("failsafe return").',
    funFact: 'Wi-Fi can drop for a moment when a microwave oven is switched on nearby: it uses the same 2.4 GHz band.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, 'A phone on the same Wi-Fi as the Pi'],
    wiring: CAR_WIRING,
    safety: [...CAR_SAFETY, 'Only one phone drives at a time. Keep the secret code within your team.'],
    code: `# Drive the car from a phone: a secret code, and a watchdog for when the phone goes quiet
import threading
import time
from flask import Flask, request, abort
from codeai import Uno, Car

SECRET = "7391"                  # change it; tell only your team
TIMEOUT = 0.5                    # stop if no command comes for this long
car = Car(Uno())
last_command = time.monotonic()
MOVES = {"forward": (60, 60), "back": (-50, -50), "left": (-45, 45), "right": (45, -45), "stop": (0, 0)}
app = Flask(__name__)

PAGE = """<!doctype html><meta name=viewport content="width=device-width">
<style>button{width:30%;height:22vw;font-size:6vw;margin:1%;touch-action:none}</style>
<h2>Robot car</h2>
<button data-m=forward>&#9650;</button><br>
<button data-m=left>&#9664;</button><button data-m=stop>&#9632;</button><button data-m=right>&#9654;</button><br>
<button data-m=back>&#9660;</button>
<script>
const key = prompt("Secret code?");
let move = "stop";
document.querySelectorAll("button").forEach(b => {
  b.onpointerdown = () => move = b.dataset.m;
  b.onpointerup = b.onpointerleave = () => move = "stop";
});
setInterval(() => fetch("/drive/" + move + "?key=" + key, {method: "POST"}), 150);
</script>"""

@app.route("/")
def page():
    return PAGE

@app.post("/drive/<move>")
def drive(move):
    global last_command
    if request.args.get("key") != SECRET:
        abort(403)
    if move not in MOVES:
        abort(404)
    last_command = time.monotonic()
    car.drive(*MOVES[move])
    return "ok"

def watchdog():
    stopped = True
    while True:
        quiet = time.monotonic() - last_command
        if quiet > TIMEOUT:
            if not stopped:
                car.stop()
                print(f"Watchdog: no command for {quiet:.1f} s, car stopped")
            stopped = True
        else:
            stopped = False
        car.keep_alive()          # the Pi is fine: tell the Uno's guard
        time.sleep(0.1)

threading.Thread(target=watchdog, daemon=True).start()
app.run(host="0.0.0.0", port=5000)
`,
    runs: [{ sim: 'room', web: true, driver: `wait(1)
print("wrong code:", post("/drive/forward?key=0000", {})[0])
for i in range(12):
    post("/drive/forward?key=7391", {})
    wait(0.15)
wait(2)
end()`, expect: [/wrong code: 403/, /Watchdog: no command for 0\.[5-7] s, car stopped/, /VIRTUAL: the car drove 0\.[2-6]\d m/, /, 0 bumps/] }],
    plan: [
      { title: 'Session 10', say: 'Hold to drive: let go and it stops.', steps: [
        'Run it on the virtual car. On a phone (same Wi-Fi), open <code>http://&lt;the Pi\'s name&gt;.local:5000</code>, type the code, and drive the virtual car.',
        'Read the JavaScript: when does the phone send a message? What does it send when no button is held?',
        'Test the watchdog: hold ▲, then switch the phone\'s Wi-Fi off. What does the Thonny Shell say?',
        'Now the real car, wheels in the air: repeat the Wi-Fi test. Then on the floor with the safety officer.',
      ] },
      { title: 'Session 11', say: 'Each layer watches for a different failure.', steps: [
        'Make a table: failure (phone lost, Pi program frozen, USB cable out, person in danger) → which layer stops the car → how you tested it.',
        'Add the emergency stop button from Two Ways to Stop to this program.',
        'Try a wrong code: the Pi answers 403. Where would a stranger see the code if you put it in the page itself?',
        'Open the 🐞 version in the virtual world, drive forward for two seconds, and close the page. What happens?',
      ] },
    ],
    bug: {
      symptom: 'After the phone stops sending, the car keeps driving and bumps into the box.',
      hints: ['Which line decides that the phone has gone quiet?', 'Why does the Uno\'s guard not stop it either?'],
      answer: 'The 🐞 version waits <code>TIMEOUT * 100</code> = 50 seconds before stopping. Meanwhile the watchdog thread keeps telling the Uno\'s guard that the Pi is fine (it is!), so the guard does not stop the car either. Each layer must do its own job: the watchdog stops the car when the <i>phone</i> fails, after <code>TIMEOUT</code>.',
      change: ['        if quiet > TIMEOUT:', '        if quiet > TIMEOUT * 100:'],
      run: { sim: 'room', web: true, driver: 'wait(1)\nfor i in range(12):\n    post("/drive/forward?key=7391", {})\n    wait(0.15)\nwait(7)\nend()', expect: [/VIRTUAL: bump! The car hit box 2/], notExpect: [/Watchdog:/] },
    },
    challenges: ['Add a speed slider to the page (an <code>&lt;input type=range&gt;</code>) and send it with each move.', 'Show the distance on the phone: a <code>/status</code> page the phone asks every 0.5 s.', 'Refuse "forward" when the distance sensor says less than 25 cm, whatever the phone says.'],
    words: [['fetch(url, {method: "POST"})', 'the phone sends a message to the Pi'], ['setInterval(f, 150)', 'run f every 150 milliseconds'], ['watchdog', 'something that acts when expected messages stop'], ['threading.Thread(target=watchdog, daemon=True)', 'run watchdog() alongside the web server'], ['abort(403)', 'answer "Forbidden"']],
  },
  {
    slug: 'power-and-heat', title: 'Power Budget and Health Checks', sessions: 1,
    objective: 'I can work out how long my robot runs on its power bank, and read the Pi\'s own health flags.',
    about: 'A robot must not run out of power in the middle of a task, and its computer must not slow down from heat or low voltage. A <b>power budget</b> adds up what every part draws and shows how long the battery lasts. The Pi also reports on its own health: <code>vcgencmd get_throttled</code> gives a number whose <b>bits</b> say "the voltage dropped", "I slowed down to stay cool"; each bit is one yes/no flag. Today\'s program does both, with practice readings when it is not on a Pi.',
    learn: ['Current (A), power (W = V × A), energy (Wh) and battery life', 'Why a power bank gives less than its label (3.7 V inside, losses)', 'Bits and flags: <code>value &amp; (1 &lt;&lt; bit)</code>', 'Hexadecimal: <code>int("0x50005", 16)</code>', 'Under-voltage and throttling, and what causes them'],
    applied: 'Phones, drones and electric cars all do power budgets; data centres plan their whole building around the power and heat of their computers.',
    realLife: 'A phone shows "battery saver" and slows itself down when the battery is low or the phone is hot: the same idea as the Pi\'s throttling.',
    funFact: 'The lightning bolt the Pi shows on screen means under-voltage: usually a thin USB cable or a weak power bank.',
    kit: [PI_KIT, 'The car\'s power bank (read its label: mAh and output amps)'],
    wiring: [],
    files: { 'throttled-samples.txt': 'throttled=0x0\nthrottled=0x50005\nthrottled=0x80008\nthrottled=0x50000\n' },
    code: `# The power budget, and the Pi's health flags
import subprocess
from gpiozero import CPUTemperature

# ---- 1. the power budget (the 5 V side, from the power bank) ----
PARTS = {"Raspberry Pi 4, busy, camera on": 1.2, "Camera module": 0.25, "Arduino Uno": 0.05, "HC-SR04 sensor": 0.015}
BANK_MAH = 10000            # on the power bank's label (at 3.7 V inside)
EFFICIENCY = 0.8            # some energy is lost making 5 V
amps = sum(PARTS.values())
for name, a in PARTS.items():
    print(f"{name:32s} {a:5.3f} A")
watts = 5 * amps
hours = BANK_MAH / 1000 * 3.7 * EFFICIENCY / watts
print(f"Total {amps:.2f} A = {watts:.1f} W: about {hours:.1f} hours on the power bank")

# ---- 2. the health flags: vcgencmd get_throttled ----
FLAGS = {0: "under-voltage now", 1: "speed capped now", 2: "throttled now", 3: "too hot now",
         16: "under-voltage happened", 17: "speed capping happened", 18: "throttling happened", 19: "too hot happened"}

def readings():
    try:
        out = subprocess.run(["vcgencmd", "get_throttled"], capture_output=True, text=True).stdout
        return [out.strip()]
    except FileNotFoundError:             # not on a Pi: use the practice readings
        print("(not on a Pi: practice readings)")
        return [line.strip() for line in open("throttled-samples.txt")]

for reading in readings():
    value = int(reading.split("=")[1], 16)
    problems = [text for bit, text in FLAGS.items() if value & (1 << bit)]
    print(f"{reading:20s}", ", ".join(problems) if problems else "all good")
print(f"CPU temperature: {CPUTemperature().temperature:.1f} °C")
`,
    runs: [{ setup: 'cpu_temp(57.5)', expect: [/Total 1\.51 A = 7\.6 W: about 3\.9 hours on the power bank/, /throttled=0x0 +all good/, /throttled=0x50005 +under-voltage now, throttled now, under-voltage happened, throttling happened/, /throttled=0x80008 +too hot now, too hot happened/, /CPU temperature: 57\.5 °C/] }],
    plan: [{ title: 'Session 12', say: 'Know your power before the robot does.', steps: [
      'Read your power bank\'s label: mAh, and output amps. Put the mAh in the program and run it.',
      'Explain the formula line by line: why 3.7? Why 0.8?',
      'Decode <code>0x50005</code> by hand: write it in binary (0101 0000 0000 0000 0101) and find which bits are 1.',
      'On the Pi, run it while the car drives with a weak cable or an old power bank. Does under-voltage appear?',
      'Add the motors\' battery as a second budget: 2 motors × 0.25 A from 4 AA cells (2000 mAh): how long?',
      'Open the 🐞 version. Which readings are now wrong?',
    ] }],
    bug: {
      symptom: '<code>0x50005</code> now says "speed capped now, too hot now …" and misses the under-voltage, though the readings are the same.',
      hints: ['How does the program test one bit?', 'What is 5 &amp; 1? And 5 &amp; 3?'],
      answer: 'The 🐞 version tests <code>value &amp; bit</code> instead of <code>value &amp; (1 &lt;&lt; bit)</code>. Bit 3 is the number 8 (1 shifted left 3 times), not 3; <code>5 &amp; 3</code> is 1, so it wrongly says "too hot". Always turn the bit\'s position into its value with <code>1 &lt;&lt; bit</code>.',
      change: ['if value & (1 << bit)]', 'if value & bit]'],
      run: { setup: 'cpu_temp(57.5)', expect: [/throttled=0x50005 +speed capped now, too hot now/] },
    },
    challenges: ['Run the check every 10 seconds while the car drives and log any flag to a file.', 'Turn the robot\'s speed down automatically when "throttled now" appears.', 'Measure the real current with a USB power meter and correct your budget.'],
    words: [['W = V × A', 'power in watts'], ['Wh', 'watt-hours: energy (a power bank stores about mAh / 1000 × 3.7 Wh)'], ['int("0x50005", 16)', 'read a hexadecimal number'], ['1 << bit', '1 moved left: the value of that bit (bit 3 = 8)'], ['value & mask', 'keep only the bits that are 1 in both']],
  },
];


// ---- Module 3: Autonomy ---------------------------------------------------------------------
const LINE_FIND = `def find_line(frame):
    """Where the line is: -1 (far left) to 1 (far right), or None if it is not seen."""
    grey = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    _, mask = cv2.threshold(grey[160:240, :], 80, 255, cv2.THRESH_BINARY_INV)
    m = cv2.moments(mask)
    if m["m00"] < 255 * 200:                     # too few dark pixels: no line
        return None
    return (m["m10"] / m["m00"] - 160) / 160`;

export const AUTONOMY = [
  {
    slug: 'see-the-line', title: 'The Camera Sees the Line', sessions: 1,
    objective: 'I can find a black line in the camera\'s picture and turn its position into one number for steering.',
    about: 'Self-driving starts with seeing. The camera points down at the floor in front of the car. Each picture becomes grey, then black-and-white with a <b>threshold</b> (dark tape → white, light floor → black). The middle of the white pixels in the bottom strip of the picture is where the line is. One number, the <b>error</b>, says how far it is from the centre: −1 far left, 0 straight ahead, +1 far right. That one number is all the steering needs.',
    learn: ['Grey pictures and a threshold: <code>cv2.threshold(..., THRESH_BINARY_INV)</code>', 'Only look where it matters: a strip of the picture (<code>grey[160:240, :]</code>)', 'The centre of white pixels with <code>cv2.moments</code>', 'The error: −1 … 0 … +1', 'Checking a vision step with numbers and a saved picture'],
    applied: 'Factory robots (AGVs) follow lines and tape on warehouse floors; cars\' lane-keeping cameras find the lane lines the same way, with more steps.',
    realLife: 'Many cars warn the driver, or steer back, when the camera sees the car drifting across a lane line.',
    funFact: 'Some hospital robots carry medicines and meals along corridors for kilometres a day, following routes in their memory.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, TAPE],
    wiring: CAR_WIRING,
    safety: CAR_SAFETY,
    code: `# See the line: find the black tape in the camera's picture
import cv2
from codeai import Uno, Car, Camera, show

car = Car(Uno())
camera = Camera(320, 240)

def find_line(frame):
    """Where the line is (-1 far left ... 1 far right), and how much of the strip is line."""
    grey = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    band = grey[160:240, :]                                         # the floor just ahead
    _, mask = cv2.threshold(band, 80, 255, cv2.THRESH_BINARY_INV)   # dark -> white
    share = cv2.countNonZero(mask) / mask.size
    m = cv2.moments(mask)
    if m["m00"] == 0:
        return None, share
    return (m["m10"] / m["m00"] - 160) / 160, share

for move, left, right in [("still", 0, 0), ("turning right", 35, -35), ("turning left", -35, 35)]:
    car.drive(left, right)
    for i in range(6):
        frame = camera.read()
        error, share = find_line(frame)
        text = "no line" if error is None else f"error {error:+.2f}"
        print(f"{move:14s} {text:12s} line pixels {share:4.0%}")
        car.wait(0.1)
car.stop()

error, share = find_line(frame)                 # draw what it found, and save it
cv2.rectangle(frame, (0, 160), (319, 239), (255, 0, 0), 1)
if error is not None:
    x = int(160 + error * 160)
    cv2.line(frame, (x, 160), (x, 239), (0, 0, 255), 3)
cv2.imwrite("line.jpg", frame)
show(frame, "The line")
`,
    runs: [{ sim: 'line', expect: [/^still +error -0\.\d\d +line pixels +1\d%/m, /^turning right +error -0\.[3-9]\d/m, /^turning left +error [+-]0\.\d\d/m], made: ['line.jpg'] }],
    plan: [{ title: 'Session 13', say: 'Steering needs one number.', steps: [
      'Run it on the virtual car (line world). Look at <code>line.jpg</code>: the blue box is the strip it looks at, the red line is where it found the tape.',
      'Standing still the error is already a little negative: the oval bends left ahead. Why does turning <i>right</i> make it more negative? (The car turns right, so the line moves to the left of the picture.)',
      'Lay a tape oval on the floor (or on white chart paper). Put the real car on the line and run it. Compare the numbers.',
      'Change 80 (the threshold) to 40 and to 150. Which works on your floor? Try it with the classroom lights on and off.',
      'Open the 🐞 version. What do "line pixels" and the error say now?',
    ] }],
    bug: {
      symptom: 'The error stays near 0.00 whatever the car does, and "line pixels" says about 85%.',
      hints: ['What colour is the line? What does the threshold turn into white?', 'Save the mask with <code>cv2.imwrite("mask.jpg", mask)</code> and look at it.'],
      answer: 'The 🐞 version uses <code>THRESH_BINARY</code>, which makes the <i>light floor</i> white and the line black, so the "line" is almost the whole strip and its middle is always the middle of the picture. <code>THRESH_BINARY_INV</code> turns the dark tape white. Always check what a vision step really found, not only its number.',
      change: ['    _, mask = cv2.threshold(band, 80, 255, cv2.THRESH_BINARY_INV)   # dark -> white', '    _, mask = cv2.threshold(band, 80, 255, cv2.THRESH_BINARY)       # dark -> white'],
      run: { sim: 'line', expect: [/^still +error [+-]0\.0\d +line pixels +8\d%/m] },
    },
    challenges: ['Find the line in two strips (near and far) and print both errors: the far one shows a bend coming.', 'Choose the threshold automatically with <code>cv2.THRESH_OTSU</code>.', 'Print a warning when the line is wider than normal: a crossing, or a shadow?'],
    words: [['threshold', 'a cut-off: darker than it becomes white (with _INV)'], ['grey[160:240, :]', 'rows 160 to 239, every column: the bottom strip'], ['cv2.moments(mask)', 'sums that give the centre of the white pixels'], ['m["m10"] / m["m00"]', 'the x of the centre'], ['error', 'how far the line is from where it should be']],
  },
  {
    slug: 'follow-the-line', title: 'Follow the Line', sessions: 2,
    objective: 'I can make the car follow a line by itself with proportional steering, and find it again when it is lost.',
    about: 'Now the car acts on what it sees, many times a second. <b>Proportional control</b>: steer by an amount proportional to the error, <code>turn = KP × error</code>. A small error gives a gentle turn, a big error a sharp one. Too small a KP and the car drifts off in the bends; too big and it zig-zags. When the line disappears, the car turns towards the side where it last saw it. This loop (sense, decide, act) is how every autonomous machine works.',
    learn: ['The control loop: sense → decide → act, about 30 times a second', 'Proportional steering: <code>turn = KP * error</code>', 'Tuning KP: too low drifts, too high zig-zags', 'Lost-line recovery with a memory: <code>last_side</code>', 'Measuring the result: laps, time, bumps'],
    applied: 'Proportional control steers ships on autopilot, keeps ovens at their temperature and holds drones level.',
    realLife: 'A car\'s cruise control opens the throttle more the further the speed is below the setting: proportional control.',
    funFact: 'Proportional control was used to steer ships automatically more than 100 years ago (Elmer Sperry\'s "Metal Mike" autopilot, 1920s).',
    kit: [PI_KIT, CAR_KIT, CAR_PI, TAPE],
    wiring: CAR_WIRING,
    safety: CAR_SAFETY,
    code: `# Follow the line with the camera: proportional steering
import time
import cv2
from codeai import Uno, Car, Camera

BASE = 55          # speed on a straight line (%)
KP = 35            # how hard to steer for a given error
DRIVE_FOR = 60     # seconds
car = Car(Uno())
camera = Camera(320, 240)

${LINE_FIND}

last_side = 1      # where the line was last seen: -1 left, 1 right
pictures = 0
start = time.monotonic()
while time.monotonic() - start < DRIVE_FOR:
    error = find_line(camera.read())
    pictures += 1
    if error is not None:
        last_side = 1 if error > 0 else -1
        turn = KP * error
        car.drive(BASE + turn, BASE - turn)
    else:                                # lost: turn towards where it was last seen
        car.drive(45 * last_side, -45 * last_side)
car.stop()
print(f"{pictures} pictures in {DRIVE_FOR} s: {pictures / DRIVE_FOR:.0f} decisions a second")
`,
    runs: [{ sim: 'line', speed: 3, expect: [/VIRTUAL: lap 1 after (2\d|3\d)\.\d s/, /VIRTUAL: lap 2 after/, /(2\d|30) decisions a second/, /, 0 bumps, 2 laps/] }],
    plan: [
      { title: 'Session 14', say: 'Sense, decide, act: thirty times a second.', steps: [
        'Run it in the virtual line world and watch the Virtual world window. How long is a lap?',
        'Try KP = 10, 35 and 80 in the virtual world. Describe each one in a sentence. Which is best?',
        'On the real car: tape track, car on the line, safety officer ready. Start with BASE = 45.',
        'Write the best KP and BASE for your real car in your design notes, with the floor and the light.',
      ] },
      { title: 'Session 15', say: 'A robot is only as good as its worst moment.', steps: [
        'Make the real track harder: a tighter bend, a gap in the tape. What happens at each? Improve the program.',
        'Lift the car off the line and put it down beside it: does it find the line again?',
        'Time three laps on the real track and record the times and any time it left the line.',
        'Open the 🐞 version in the virtual world. What does the car do?',
      ] },
    ],
    bug: {
      symptom: 'The car drives away from the line as soon as it starts, spins round looking for it and never does a lap.',
      hints: ['When the line is to the right (error positive), which wheel must go faster to turn right?', 'Read the drive line in the 🐞 version.'],
      answer: 'The 🐞 version swaps the turn: <code>car.drive(BASE - turn, BASE + turn)</code>. When the line is on the right it turns left, away from it, so every correction makes the error bigger (positive feedback). To turn right, the left wheel must go faster: <code>car.drive(BASE + turn, BASE - turn)</code>.',
      change: ['        car.drive(BASE + turn, BASE - turn)', '        car.drive(BASE - turn, BASE + turn)'],
      run: { sim: 'line', speed: 3, expect: [/, 0 laps/] },
    },
    challenges: ['Count how many times the car lost the line in a run.', 'Make BASE smaller when the error is big (slow down in bends).', 'Use your camera picture size and threshold from the last lesson if they were better on your floor.'],
    words: [['control loop', 'sense, decide, act, again and again'], ['KP', 'proportional gain: how much to turn per unit of error'], ['turn = KP * error', 'proportional control'], ['positive feedback', 'each correction makes the error bigger (bad)'], ['last_side', 'a memory of where the line was']],
  },
  {
    slug: 'smooth-and-fast', title: 'Smooth and Fast: PD Steering', sessions: 1,
    objective: 'I can make the car faster without zig-zagging by adding damping (PD control), and measure the lap time.',
    about: 'Drive faster with only proportional steering and the car starts to <b>wobble</b>: the camera\'s picture is a little old (about a tenth of a second) by the time the program gets it, so every correction comes late and overshoots. The fix is <b>damping</b>: steer also against how fast the error is changing (<b>D</b>, the derivative). The car also slows down when the line is far to one side, in the bends. A green strip on the track starts and stops a <b>lap timer</b>, so every change can be measured.',
    learn: ['Why delays make fast control wobble (overshoot)', 'The derivative: how fast the error changes, <code>(error - last_error) / dt</code>', 'PD control: <code>turn = KP * error + KD * rate</code>', 'Speed scheduling: slower in the bends', 'A lap timer from a coloured strip, with a minimum lap time'],
    applied: 'PD and PID controllers are everywhere: drones, 3D printers, car steering, hard disks, rockets.',
    realLife: 'A car\'s shock absorbers are dampers: without them the car would keep bouncing after every bump.',
    funFact: 'A drone corrects its motors about 1000 times a second with PID control to stay level in the wind.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, 'A tape track with tight corners (a rounded rectangle about 2 m × 1.2 m) and a green strip of paper across the line'],
    wiring: CAR_WIRING,
    safety: CAR_SAFETY,
    code: `# Smooth and fast: PD steering, slower in the bends, and a lap timer on the green strip
import time
import cv2
import numpy as np
from codeai import Uno, Car, Camera

BASE = 85          # speed on the straights (%)
SLOW = 30          # slow down this much when the line is far to one side
KP = 40            # steer for where the line is (proportional)
KD = 4             # steer against how fast it moves (derivative: damping)
LAPS = 2
car = Car(Uno())
camera = Camera(320, 240)

${LINE_FIND}

def on_green(frame):
    hsv = cv2.cvtColor(frame[200:240, :], cv2.COLOR_BGR2HSV)
    green = cv2.inRange(hsv, np.array([45, 80, 60]), np.array([85, 255, 255]))
    return cv2.countNonZero(green) > 300

last_error, last_side, last_time = 0.0, 1, time.monotonic()
was_on_strip, laps, lap_start = False, 0, None
while laps < LAPS:
    frame = camera.read()
    now = time.monotonic()
    error = find_line(frame)
    if error is not None:
        rate = (error - last_error) / max(now - last_time, 0.001)   # how fast the error changes
        turn = KP * error + KD * rate
        speed = BASE - SLOW * abs(error)
        car.drive(speed + turn, speed - turn)
        last_error, last_side = error, (1 if error > 0 else -1)
    else:
        car.drive(45 * last_side, -45 * last_side)
    last_time = now

    seen = on_green(frame)                        # the lap timer
    if seen and not was_on_strip and (lap_start is None or now - lap_start > 5):
        if lap_start is None:
            print("Start line: go!")
        else:
            laps += 1
            print(f"Lap {laps}: {now - lap_start:.1f} s")
        lap_start = now
    was_on_strip = seen
car.stop()
`,
    runs: [{ sim: 'track', speed: 3, expect: [/Start line: go!/, /Lap 1: 2[0-4]\.\d s/, /Lap 2: 2[0-4]\.\d s/, /, 0 bumps, 2 laps/] }],
    plan: [{ title: 'Session 16', say: 'Fast is easy. Fast and smooth is engineering.', steps: [
      'Run it in the virtual <b>track</b> world (<code>Uno("virtual:track")</code>). Note the lap times.',
      'Set KD = 0 and run again. Look at the path in <code>virtual-world.jpg</code>: why does it wobble? How much slower is the lap?',
      'Make a table: KD = 0, 1, 2, 4, 8 → lap time and how smooth the path looks. Which is best?',
      'Build the track on the floor with a green strip. Tune BASE, KP and KD on the real car, one at a time, and record each test.',
      'Open the 🐞 version. Describe the path and the lap time.',
    ] }],
    bug: {
      symptom: 'The car swings wildly from side to side, the lap takes far longer (or never finishes), and it may count a lap of a fraction of a second.',
      hints: ['Read how <code>rate</code> is worked out in the 🐞 version.', 'Should damping push against the change or with it?'],
      answer: 'The 🐞 version works out <code>(last_error - error)</code>, the change the wrong way round, so the D term pushes <i>with</i> every swing instead of against it: anti-damping. Each wobble grows. The derivative must be <code>(error - last_error) / dt</code>. A sign error in a controller is one of the commonest bugs in robotics: test each term on its own.',
      change: ['        rate = (error - last_error) / max(now - last_time, 0.001)', '        rate = (last_error - error) / max(now - last_time, 0.001)'],
      run: { sim: 'track', speed: 3, driver: 'wait(25)\nend()', notExpect: [/Lap 1: (1\d|2\d|3\d)\.\d s/] },
    },
    challenges: ['Add the I term (PID): add up the error over time to remove a steady drift. Does it help on this track?', 'Look further ahead: use a second strip higher in the picture to slow down before the bend, not in it.', 'Find the fastest BASE that still finishes 3 laps without losing the line.'],
    words: [['overshoot', 'going past the target because the correction came too late'], ['derivative', 'how fast something changes'], ['KD', 'derivative gain: how much damping'], ['PD control', 'turn = KP × error + KD × rate'], ['dt', 'the time between two pictures']],
  },
  {
    slug: 'obstacle-on-the-line', title: 'Something on the Line', sessions: 1,
    objective: 'I can combine two behaviours, following and waiting, in a state machine, with a gap between "stop" and "go" so it cannot dither.',
    about: 'An autonomous car must stop for anything on its path, and go again when the path is clear. That is two behaviours, so the program becomes a <b>state machine</b> (from the second lesson): FOLLOW and WAIT. The distance sensor causes the changes. If "stop" and "go" used the same distance, noise would flip the car between them many times a second. So "go" needs a bigger distance than "stop": a gap called <b>hysteresis</b>.',
    learn: ['Combining behaviours with states: FOLLOW and WAIT', 'Two sensors, two jobs: camera steers, HC-SR04 guards', 'Hysteresis: STOP_AT = 20 cm, GO_AT = 30 cm', 'Printing each state change with the time and the reason', 'Why the car does not drive round the obstacle (and when it should)'],
    applied: 'Self-driving shuttles, delivery robots and factory AGVs all stop for people and objects and wait for the way to clear.',
    realLife: 'A home thermostat switches the heater on at 19 °C and off at 21 °C, not both at 20 °C: hysteresis stops it clicking on and off.',
    funFact: 'The word hysteresis comes from Greek for "lagging behind".',
    kit: [PI_KIT, CAR_KIT, CAR_PI, TAPE, 'A box to put on the line'],
    wiring: CAR_WIRING,
    safety: CAR_SAFETY,
    code: `# Follow the line, and wait when something blocks it: a state machine with two states
import time
import cv2
from codeai import Uno, Car, Camera

BASE, KP = 55, 35
STOP_AT = 20        # cm: stop when something is this close
GO_AT = 30          # cm: go again only when it is this far (a gap: no dithering)
car = Car(Uno())
camera = Camera(320, 240)

${LINE_FIND}

state = "FOLLOW"
last_side = 1
start = time.monotonic()
while time.monotonic() - start < 50:
    d = car.distance_cm()
    t = time.monotonic() - start
    if state == "FOLLOW" and 0 < d < STOP_AT:
        state = "WAIT"
        print(f"{t:5.1f} s  FOLLOW -> WAIT    (something {d:.0f} cm ahead)")
    elif state == "WAIT" and (d == 0 or d > GO_AT):
        state = "FOLLOW"
        print(f"{t:5.1f} s  WAIT -> FOLLOW    (clear: {d:.0f} cm)")

    error = find_line(camera.read())
    if state == "WAIT":
        car.stop()
    elif error is not None:
        last_side = 1 if error > 0 else -1
        car.drive(BASE + KP * error, BASE - KP * error)
    else:
        car.drive(45 * last_side, -45 * last_side)
car.stop()
`,
    runs: [{ sim: 'obstacle', speed: 3, expect: [/FOLLOW -> WAIT +\(something (1\d|20) cm ahead\)/, /VIRTUAL: the box moved out of the way/, /WAIT -> FOLLOW +\(clear: \d+ cm\)/, /VIRTUAL: lap 1 after/, /, 0 bumps, 1 lap/], counts: [[/FOLLOW -> WAIT/g, 1]] }],
    plan: [{ title: 'Session 17', say: 'Stop at 20, go at 30: never at the same number.', steps: [
      'Draw the state diagram: two states, two arrows, each labelled with its condition.',
      'Run it in the virtual <b>obstacle</b> world. The box moves away after the car has waited 3 seconds. Read the printed state changes.',
      'On the real track: put a box on the line, start the car, and take the box away after it stops.',
      'What if the obstacle never moves? Add a third state, GIVE_UP, after 20 s of waiting: stop and beep.',
      'Open the 🐞 version in the virtual world. Count the state changes. Watch the car: what does it do near the box?',
    ] }],
    bug: {
      symptom: 'Near the box the car jerks forward and stops again and again, switching FOLLOW → WAIT → FOLLOW dozens of times, creeping closer.',
      hints: ['When does WAIT change back to FOLLOW in the 🐞 version?', 'What happens if the box is 19 cm away?'],
      answer: 'The 🐞 version goes back to FOLLOW when <code>d &gt; 5</code>: a box 19 cm away is "clear", so the car drives on, gets closer than 20 cm, stops, is "clear" again… That flip-flopping is called dithering. The cure is <b>hysteresis</b>: go again only when the way is clearly free, <code>d &gt; GO_AT</code> with GO_AT bigger than STOP_AT.',
      change: ['    elif state == "WAIT" and (d == 0 or d > GO_AT):', '    elif state == "WAIT" and (d == 0 or d > 5):'],
      run: { sim: 'obstacle', speed: 3, expect: [/(.*WAIT -> FOLLOW.*\n.*FOLLOW -> WAIT.*\n){8}/] },
    },
    challenges: ['Add the GIVE_UP state and a test for it (an obstacle that never moves).', 'Drive slower when something is between 20 and 50 cm away.', 'Log every state change with the time and the distance to a CSV file (your black box).'],
    words: [['state machine', 'behaviours as states, with rules to change between them'], ['hysteresis', 'a gap between the "on" and "off" levels'], ['dithering', 'flipping between two states again and again'], ['STOP_AT / GO_AT', 'the two levels of the gap'], ['d == 0', 'no echo: nothing in range']],
  },
  {
    slug: 'colour-signs', title: 'Read the Signs', sessions: 1,
    objective: 'I can make the car obey coloured signs beside the line, reading each sign only once.',
    about: 'Roads have signs; so can a robot\'s track. Coloured cards beside the line mean <b>red: stop for 3 seconds</b>, <b>blue: slow zone</b>, <b>green: checkpoint</b>. Colours are found in <b>HSV</b> (hue, saturation, value), which keeps the colour apart from how bright the light is. Red is special: its hue is at both ends of the circle, so it needs two ranges. After obeying a sign, the car must ignore it for a few seconds, or it will obey the same sign again and again.',
    learn: ['HSV colour ranges with <code>cv2.inRange</code>', 'Red needs two hue ranges (0–8 and 170–179)', 'A sign must be big enough (close) before the car reacts', 'Obey once: ignoring a sign for a few seconds after reading it', 'Slow zones with a timer: <code>slow_until</code>'],
    applied: 'Warehouse robots read coloured markers and codes on the floor to know where they are and what to do.',
    realLife: 'Self-driving cars read traffic lights and road signs with cameras; many cars today read speed-limit signs and show them on the dashboard.',
    funFact: 'Red means stop almost everywhere because red can be seen from far away and has meant danger for centuries.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, TAPE, 'Red, blue and green card squares (about 10 cm), stuck beside the line'],
    wiring: CAR_WIRING,
    safety: CAR_SAFETY,
    code: `# Read coloured signs beside the line: red = stop 3 s, blue = slow zone, green = checkpoint
import time
import cv2
import numpy as np
from codeai import Uno, Car, Camera

KP = 35
COLOURS = {   # HSV ranges (OpenCV hue is 0-179)
    "red": [((0, 120, 70), (8, 255, 255)), ((170, 120, 70), (179, 255, 255))],
    "blue": [((100, 120, 70), (130, 255, 255))],
    "green": [((45, 80, 60), (85, 255, 255))],
}
car = Car(Uno())
camera = Camera(320, 240)

${LINE_FIND}

def sign_in(frame):
    """The colour of a sign close to the car, or None."""
    hsv = cv2.cvtColor(frame[80:, :], cv2.COLOR_BGR2HSV)       # the nearer part of the picture
    for name, ranges in COLOURS.items():
        mask = sum(cv2.inRange(hsv, np.array(lo), np.array(hi)) for lo, hi in ranges)
        if cv2.countNonZero(mask) > 800:
            return name
    return None

slow_until, ignore_until, last_side, checkpoints = 0.0, 0.0, 1, 0
start = time.monotonic()
while time.monotonic() - start < 45:
    frame = camera.read()
    now = time.monotonic()
    sign = sign_in(frame)
    if sign and now > ignore_until:
        t = now - start
        if sign == "red":
            print(f"{t:5.1f} s  RED: stop for 3 s")
            car.stop()
            car.wait(3)
        elif sign == "blue":
            print(f"{t:5.1f} s  BLUE: slow zone")
            slow_until = now + 4
        elif sign == "green":
            checkpoints += 1
            print(f"{t:5.1f} s  GREEN: checkpoint {checkpoints}")
        ignore_until = time.monotonic() + 3        # do not read the same sign again
    base = 35 if now < slow_until else 55

    error = find_line(frame)
    if error is not None:
        last_side = 1 if error > 0 else -1
        car.drive(base + KP * error, base - KP * error)
    else:
        car.drive(45 * last_side, -45 * last_side)
car.stop()
`,
    runs: [{ sim: 'cards', speed: 3, expect: [/RED: stop for 3 s\n.*GREEN: checkpoint 1\n.*BLUE: slow zone\n/, /VIRTUAL: lap 1 after/, /, 0 bumps, 1 lap/] }],
    plan: [{ title: 'Session 18', say: 'Read the sign, obey it once.', steps: [
      'Run it in the virtual <b>cards</b> world. In what order does it meet the signs?',
      'Hold each real card in front of the camera and print the HSV of the middle pixel. Are your cards inside the ranges? Adjust them for your light.',
      'Put the cards beside the real track and run. Which sign is hardest to read? Why?',
      'Add a yellow sign: "turn round" (spin 180° and follow the line the other way).',
      'Open the 🐞 version. What happens at the red card?',
    ] }],
    bug: {
      symptom: 'The car stops at the red card, waits 3 seconds, then stops again, and again: it never gets past it.',
      hints: ['After waiting, where is the red card in the picture?', 'What should stop the car reading the same sign twice?'],
      answer: 'The 🐞 version sets <code>ignore_until = time.monotonic()</code>, which is "now", so it ignores nothing. After the 3-second stop the red card is still in view, so the car obeys it again for ever. Ignoring the sign for 3 seconds (<code>+ 3</code>) lets the car drive past it.',
      change: ['        ignore_until = time.monotonic() + 3        # do not read the same sign again', '        ignore_until = time.monotonic()            # do not read the same sign again'],
      run: { sim: 'cards', speed: 3, expect: [/(RED: stop for 3 s\n[^\n]*){5}/, /, 0 laps/] },
    },
    challenges: ['Show what the car sees: draw a rectangle round the sign and save a picture each time it obeys one.', 'Make blue mean "slow until you see green".', 'Count laps with the green card and stop after 2.'],
    words: [['HSV', 'hue (which colour), saturation (how strong), value (how bright)'], ['cv2.inRange(hsv, low, high)', 'white where the colour is in the range'], ['sum(... for lo, hi in ranges)', 'join the masks of both red ranges'], ['ignore_until', 'a time before which signs are ignored'], ['slow_until', 'a time until which the car drives slowly']],
  },
  {
    slug: 'chase-the-ball', title: 'Chase the Ball', sessions: 1,
    objective: 'I can make the car find a moving coloured object, follow it, and keep a safe distance from it.',
    about: 'Following a line is following something that stays still. Now the target moves: a red ball rolling across the floor. The car <b>searches</b> (spins slowly) until it sees red, <b>steers</b> towards it like the line, and judges distance from <b>where the ball is in the picture</b>: the camera looks down at the floor, so a ball low in the picture is close. Close means stop, far means go faster.',
    learn: ['Searching, then tracking: two behaviours', 'Steering towards an object\'s x position', 'Judging distance from height in the picture (a camera looking down)', 'Keeping a gap: slower as it gets closer, stop when close', 'Searching towards where the target was last seen'],
    applied: 'Sports cameras follow the ball; follow-me robots carry shopping or golf bags behind their owner.',
    realLife: 'Some airport luggage trolleys and golf caddies follow their owner by tracking them with a camera or a signal.',
    funFact: 'In robot football (RoboCup), robot players find an orange or patterned ball with cameras like this one.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, 'A red ball (or a red paper disc for the first tests)'],
    wiring: CAR_WIRING,
    safety: CAR_SAFETY,
    code: `# Chase the red ball: find it, steer towards it, keep a little distance
import time
import cv2
import numpy as np
from codeai import Uno, Car, Camera

car = Car(Uno())
camera = Camera(320, 240)
LOW1, HIGH1 = np.array([0, 120, 70]), np.array([8, 255, 255])        # red is at both ends
LOW2, HIGH2 = np.array([170, 120, 70]), np.array([179, 255, 255])    # of the hue circle
seen_before, last_side = False, 1
start = time.monotonic()
while time.monotonic() - start < 40:
    frame = camera.read()
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    mask = cv2.inRange(hsv, LOW1, HIGH1) | cv2.inRange(hsv, LOW2, HIGH2)
    m = cv2.moments(mask)
    t = time.monotonic() - start
    if m["m00"] > 255 * 150:
        x = m["m10"] / m["m00"]
        y = m["m01"] / m["m00"]                  # low in the picture = close to the car
        turn = 40 * (x - 160) / 160
        last_side = 1 if x > 160 else -1
        speed = 60 if y < 120 else 40 if y < 190 else 0
        car.drive(speed + turn, speed - turn)
        if not seen_before:
            print(f"{t:5.1f} s  found the ball")
        seen_before = True
    else:
        car.drive(40 * last_side, -40 * last_side)   # search: spin towards where it was
        if seen_before:
            print(f"{t:5.1f} s  lost the ball, searching")
        seen_before = False
car.stop()
`,
    runs: [{ sim: 'ball', speed: 3, driver: 'for i in range(3):\n    wait(4)\n    w = world(); b = w.thing("the ball")\n    import math\n    say(f"car to ball {math.hypot(w.x - b.x, w.y - b.y):.0f} cm")', expect: [/found the ball/, /(DRIVER: car to ball (1\d|2\d) cm\n(.*\n)*?){3}/, /, 0 bumps/], notExpect: [/lost the ball/] }],
    plan: [{ title: 'Session 19', say: 'Find it, follow it, keep your distance.', steps: [
      'Run it in the virtual <b>ball</b> world: the ball rolls slowly round a circle. Watch the Virtual world window.',
      'Hold the real ball in front of the car at different distances and print <code>y</code>. Make a table: y → distance in cm.',
      'Roll the ball slowly across the floor and let the car chase it (safety officer ready).',
      'Change the speeds (60 / 40 / 0) and the y limits to keep a gap of about 20 cm.',
      'Open the 🐞 version. What does the car do every time it sees the ball?',
    ] }],
    bug: {
      symptom: 'The car keeps finding the ball and losing it again a moment later, spinning back and forth, and never follows it.',
      hints: ['If the ball is on the right of the picture (x &gt; 160), which way should the car turn?', 'Compare the turn with the line follower\'s.'],
      answer: 'The 🐞 version works out <code>turn = 40 * (160 - x) / 160</code>: the sign is the wrong way round, so the car turns away from the ball as soon as it sees it, loses it, searches back and sees it again. Steering must be <code>(x - 160)</code>: positive when the target is on the right.',
      change: ['        turn = 40 * (x - 160) / 160', '        turn = 40 * (160 - x) / 160'],
      run: { sim: 'ball', speed: 3, expect: [/([\s\S]*?lost the ball, searching\n){4}/] },
    },
    challenges: ['Follow a person\'s red T-shirt from a distance (slowly, with the safety officer).', 'Use the ball\'s size (m00) as well as its height to judge distance. Which works better?', 'Make the car stop and beep if it loses the ball for more than 5 seconds.'],
    words: [['m["m01"] / m["m00"]', 'the y of the centre of the red pixels'], ['search', 'turn slowly until the target is seen'], ['track', 'keep the target in the middle of the picture'], ['mask1 | mask2', 'white where either mask is white'], ['speed = 60 if y < 120 else …', 'choose a value in one line']],
  },
  {
    slug: 'people-first', title: 'People First', sessions: 1,
    objective: 'I can make the car stop whenever the AI sees a person, and explain why that rule is needed but not enough.',
    about: 'The most important rule for any robot that moves among people: <b>if a person is in the way, stop</b>. The object finder from Stage 4A runs on the Pi and knows "person". When it sees one, the car stops and a warning LED lights. But AI can be <b>wrong</b>: it misses people who are far away, half hidden, sitting down or badly lit, and it is slow (a few pictures a second on the Pi). So it is one safety layer, never the only one: the distance sensor, the stop button and slow speeds stay.',
    learn: ['<code>ObjectFinder</code> on the car: labels, scores, boxes', 'A safety rule from AI: "person" → stop, warning LED', 'Misses (false negatives) and false alarms; why a miss is worse here', 'The AI\'s speed and the guard: <code>guard=1.5</code>', 'Why AI is one safety layer, not the only one'],
    applied: 'Factory robots slow down when people come near; cars\' automatic emergency braking looks for pedestrians and cyclists.',
    realLife: 'Many new cars brake by themselves if a pedestrian steps out and the driver does not react (AEB).',
    funFact: 'The "person" class in the COCO dataset that trained this model has more than 250 000 labelled people.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, 'An LED + 220 Ω for the Uno (pin 8): the warning light'],
    wiring: [...CAR_WIRING, ['Warning LED', '+ through 220 Ω / −', 'Uno pin 8 / GND']],
    safety: [...CAR_SAFETY, 'Test with people <b>standing well clear</b> of the car\'s path, never in front of a moving car. Use photos of people held up at a distance first.'],
    code: `# People first: the car drives only when no person is in front of it
from codeai import Uno, Car, Camera, ObjectFinder, draw_box, show

car = Car(Uno(), guard=1.5)      # the AI takes a moment for each picture: a longer guard
camera = Camera(640, 480)
finder = ObjectFinder(min_score=0.5)
WARNING_LED = 8                  # on the Uno

n = 0
while True:
    frame = camera.read()
    n += 1
    things = finder.find(frame)
    people = [t for t in things if t.label == "person"]
    if people:
        car.stop()
        car.uno.digital_write(WARNING_LED, 1)
        print(f"picture {n}: {len(people)} person(s) - STOP")
    else:
        car.forward(45)
        car.uno.digital_write(WARNING_LED, 0)
        seen = ", ".join(sorted({t.label for t in things})) or "nothing"
        print(f"picture {n}: no people ({seen}) - drive")
    for t in things:
        draw_box(frame, t.x, t.y, t.w, t.h, t.label, (0, 0, 255) if t.label == "person" else (0, 200, 0))
    if show(frame, "People first") == "q":
        break
car.stop()
`,
    runs: [{ uno: { ultrasonic: [9, 10] }, camera: ['fruit-bowl.jpg', 'street.jpg', 'astronauts.jpg', 'fruit-bowl.jpg'], cameraLimit: 4, expect: [/picture 1: no people \(apple\) - drive/, /picture 2: no people \(bicycle, car\) - drive/, /picture 3: 2 person\(s\) - STOP/, /picture 4: no people \(apple\) - drive/] }],
    plan: [{ title: 'Session 20', say: 'A robot that cannot see people must not move near people.', steps: [
      'Run it with the practice photos (or in the virtual world, with photos: see the Stage 4B page). Which pictures make it stop?',
      'On the car, tilt the camera up to look ahead, not at the floor. Hold up printed photos of people at 1 m, 2 m and 4 m. At what distance does it stop seeing them?',
      'Try a person sitting, half behind a chair, in dim light (all well away from the car). Record misses in a table.',
      'Time the loop (the time budget lesson): how far does the car drive between two AI pictures at 45%?',
      'Discuss: list three ways this rule can fail and the other layer that covers each one.',
      'Open the 🐞 version. What does it print for the astronauts photo? Why is that the most dangerous bug in this stage?',
    ] }],
    bug: {
      symptom: 'The car drives on for every picture, even the one with two people in it.',
      hints: ['How sure must the AI be before it reports a thing?', 'Print every thing\'s score for the astronauts photo.'],
      answer: 'The 🐞 version sets <code>min_score=0.95</code>: the AI must be 95% sure before it reports anything, and it rarely is, so it reports no people (and nothing else). For safety, a <b>miss</b> (a person not seen) is far worse than a false alarm (stopping for a coat stand), so safety rules use a <i>lower</i> threshold, and test it on many pictures of people.',
      change: ['finder = ObjectFinder(min_score=0.5)', 'finder = ObjectFinder(min_score=0.95)'],
      run: { uno: { ultrasonic: [9, 10] }, camera: ['fruit-bowl.jpg', 'street.jpg', 'astronauts.jpg', 'fruit-bowl.jpg'], cameraLimit: 4, expect: [/picture 3: no people \(nothing\) - drive/], notExpect: [/STOP/] },
    },
    challenges: ['Stop for dogs and cats too, and slow down for bicycles.', 'Stop only if the person\'s box is big (close), and slow down if it is small (far). Is that safer or less safe?', 'Save every picture where the AI saw a person, with the time, for the test report.'],
    words: [['false negative', 'a miss: there was a person, the AI said none'], ['false positive', 'a false alarm: no person, the AI said one'], ['min_score', 'how sure the AI must be to report a thing'], ['[t for t in things if t.label == "person"]', 'only the people'], ['safety layer', 'one of several independent ways to stay safe']],
  },
  {
    slug: 'explore-and-map', title: 'Explore and Map a Room', sessions: 2,
    objective: 'I can make the car explore a room on its own without hitting things, and draw a map from what its sensor saw.',
    about: 'A robot vacuum explores rooms it has never seen and builds a map. Our car does a simple version: drive forward, and when something is close, back off, spin a random amount and try again; if the distance stops changing while it drives, it is stuck, so it backs off. As it drives it guesses where it is from its calibrated speeds (<b>dead reckoning</b>) and marks what the sensor saw on a grid: free squares and wall squares. Compare the map with the real room: the guesses <b>drift</b>, which is why real robots also use landmarks, cameras or laser scanners.',
    learn: ['Wandering with obstacle avoidance and stuck detection', 'Dead reckoning: position from speed × time and heading', 'An occupancy grid: a NumPy array of free and wall squares', 'Drift: small errors add up', 'Repeatable tests with <code>random.seed</code>'],
    applied: 'Robot vacuums, warehouse robots and planetary rovers all explore and map; most combine dead reckoning with other sensors.',
    realLife: 'Ships and aircraft used dead reckoning for centuries: speed, heading and time, corrected whenever a landmark or star was seen.',
    funFact: 'The Mars rover Curiosity checks its dead reckoning by photographing its own wheel tracks and comparing pictures (visual odometry).',
    kit: [PI_KIT, CAR_KIT, CAR_PI, 'A space about 2 m × 2 m with a few boxes as obstacles'],
    wiring: CAR_WIRING,
    safety: CAR_SAFETY,
    code: `# Explore a room, avoid the boxes, and draw a map from the distance sensor
import math
import random
import time
import cv2
import numpy as np
from codeai import Uno, Car

SPEED = 50
CM_PER_S = 13.0       # your car at SPEED (from Measure Your Car)
DEG_PER_S = 115       # your car spinning at SPEED
AVOID_AT = 30         # cm
CELL = 2              # cm per map square
SIZE = 160            # squares: a 3.2 m x 3.2 m map
EXPLORE_FOR = 60      # seconds

car = Car(Uno())
free = np.zeros((SIZE, SIZE), bool)
wall = np.zeros((SIZE, SIZE), bool)
x = y = SIZE * CELL / 2           # where the car thinks it is (cm): the middle of the map
heading = 0.0                     # degrees
path = []

def square(px, py):
    i, j = int(py // CELL), int(px // CELL)
    return (i, j) if 0 <= i < SIZE and 0 <= j < SIZE else None

def mark(d):
    """Squares along the sensor's beam are free; where it hit is a wall."""
    reach = d if 0 < d < 150 else 150
    for r in range(10, int(reach) + 10, CELL):
        sq = square(x + r * math.cos(math.radians(heading)), y + r * math.sin(math.radians(heading)))
        if sq:
            if r >= reach + 10 - CELL and 0 < d < 150:
                wall[sq] = True
            elif r < reach + 10 - CELL:
                free[sq] = True

random.seed(2)                    # the same "random" turns every run: tests can be repeated
start = last = time.monotonic()
moving, same_since, last_d = "forward", start, 0.0
while time.monotonic() - start < EXPLORE_FOR:
    now = time.monotonic()
    dt, last = now - last, now
    if moving == "forward":       # dead reckoning: guess the new position
        x += CM_PER_S * dt * math.cos(math.radians(heading))
        y += CM_PER_S * dt * math.sin(math.radians(heading))
    else:
        heading += DEG_PER_S * dt
    path.append((x, y))
    d = car.distance_cm()
    mark(d)
    if abs(d - last_d) > 1:       # stuck? the distance stops changing while it drives
        same_since, last_d = now, d
    if moving == "forward" and now - same_since > 2:
        print(f"{now - start:5.1f} s  stuck: backing off")
        d = 0.1                   # and turn away, as for an obstacle
    if moving == "forward" and 0 < d < AVOID_AT:
        car.backward(SPEED)       # back off a little first: room to turn
        car.wait(0.4)
        x -= CM_PER_S * 0.4 * math.cos(math.radians(heading))
        y -= CM_PER_S * 0.4 * math.sin(math.radians(heading))
        moving = "spin"
        spin_until = time.monotonic() + random.uniform(0.5, 1.4)
        same_since = last = time.monotonic()
        car.spin_right(SPEED)
    elif moving == "spin" and now > spin_until:
        moving = "forward"
        car.forward(SPEED)
    elif moving == "forward":
        car.forward(SPEED)
car.stop()

picture = np.full((SIZE, SIZE, 3), 128, np.uint8)     # grey: not seen
picture[free] = (255, 255, 255)
picture[wall] = (0, 0, 0)
for px, py in path:
    sq = square(px, py)
    if sq:
        picture[sq] = (230, 140, 60)                  # the path, as the car believes it
cv2.imwrite("map.png", cv2.resize(picture, (480, 480), interpolation=cv2.INTER_NEAREST))
print(f"Explored {free.sum() * CELL * CELL / 10000:.1f} square metres, {wall.sum()} wall squares")
print("Saved map.png")
`,
    runs: [{ sim: 'room', speed: 3, expect: [/Explored [1-3]\.\d square metres, \d+ wall squares/, /Saved map\.png/, /, [01] bumps?\b/], made: ['map.png'] }],
    plan: [
      { title: 'Session 21', say: 'Explore without bumping; count honestly when you do.', steps: [
        'Run it in the virtual <b>room</b> (three boxes). Open <code>map.png</code> (what the car believes) and <code>virtual-world.jpg</code> (the truth) side by side. Where do they differ?',
        'Put your own calibrated CM_PER_S and DEG_PER_S in (Measure Your Car). Run it on the real car in a boxed area.',
        'Count the bumps in three runs (change the seed each time). Write the requirement your car meets: "at most N bumps per minute".',
        'Why does the map drift? Name two small errors that add up.',
      ] },
      { title: 'Session 22', say: 'A map is a guess. Make it a better guess.', steps: [
        'Improve one thing and measure it: the turn rule, the speed, AVOID_AT, or a correction for the drift.',
        'Add a second HC-SR04 at an angle (Uno pins 12 and 13) and mark both on the map. Does the car bump less?',
        'Present your best map and your bump count to another team. They must find one thing the map gets wrong.',
        'Open the 🐞 version in the virtual room. What happens?',
      ] },
    ],
    bug: {
      symptom: 'The car keeps hitting the boxes, then sits pushing against them until it decides it is stuck.',
      hints: ['How close does the 🐞 version let a box get before it turns?', 'What is the closest an HC-SR04 can measure?'],
      answer: 'The 🐞 version sets <code>AVOID_AT = 3</code>: it turns only when a box is 3 cm away, but the car slides further than that after braking (Stopping Distance) and the HC-SR04 cannot measure under about 2 cm, so it hits first. AVOID_AT must be more than the stopping distance plus a margin.',
      change: ['AVOID_AT = 30         # cm', 'AVOID_AT = 3          # cm'],
      run: { sim: 'room', speed: 3, expect: [/stuck: backing off/, /, ([2-9]|\d\d) bumps/] },
    },
    challenges: ['Draw the true path from <code>virtual-world.jpg</code> and your believed path on the same picture. How far apart are they after 60 s?', 'Correct the heading: when the car faces the same wall again, the distance should match. Use it to fix drift.', 'Stop exploring when no new free squares have been found for 15 seconds.'],
    words: [['dead reckoning', 'position worked out from speed, heading and time'], ['occupancy grid', 'a map made of squares: free, wall or unknown'], ['np.zeros((SIZE, SIZE), bool)', 'a grid of False values'], ['drift', 'small errors that add up over time'], ['random.seed(2)', 'make the random numbers the same every run']],
  },
];


// ---- Module 4: Safety testing ---------------------------------------------------------------
const ROBOT_UNDER_TEST = `# The line follower under test (from Follow the Line), driving for 35 seconds
import time
import cv2
from codeai import Uno, Car, Camera

BASE, KP = 55, 35
car = Car(Uno())
camera = Camera(320, 240)

${LINE_FIND}

last_side = 1
start = time.monotonic()
while time.monotonic() - start < 35:
    error = find_line(camera.read())
    if error is not None:
        last_side = 1 if error > 0 else -1
        car.drive(BASE + KP * error, BASE - KP * error)
    else:
        car.drive(45 * last_side, -45 * last_side)
car.stop()
`;

export const SAFETY = [
  {
    slug: 'hazards', title: 'What Could Go Wrong? Hazard Analysis', sessions: 1,
    objective: 'I can list a robot\'s hazards, score them, and decide which ones need a safety measure first.',
    about: 'Before engineers test a machine, they ask "what could go wrong, how bad would it be, and how likely?" A <b>hazard analysis</b> lists every hazard with three scores from 1 to 10: <b>severity</b> (how bad), <b>likelihood</b> (how often) and <b>detection</b> (how hard to notice in time; 10 = very hard). Multiplied, they give a <b>risk priority number</b> (RPN). The highest come first, and anything that could badly hurt someone needs a measure whatever its number. This method is called FMEA and is used for cars, aircraft and medical devices.',
    learn: ['Hazards, severity, likelihood and detection', 'Risk priority number: RPN = S × L × D', 'Sorting by risk: <code>sorted(..., key=…, reverse=True)</code>', 'Two rules: high RPN, or high severity on its own', 'Measures: remove the hazard, guard it, detect it, warn about it'],
    applied: 'Car makers, aircraft builders, hospitals and factories do FMEA before a product is allowed near people.',
    realLife: 'A lift has a hazard list: doors closing on someone, falling, stopping between floors. Each has a measure: door sensors, safety brakes, an alarm button.',
    funFact: 'FMEA was developed by the US military in the 1940s and was used by NASA for the Apollo missions.',
    kit: [PI_KIT, 'Your car, to look at while you list hazards'],
    wiring: [],
    files: {
      'hazards.csv': `hazard,severity,likelihood,detection
Car runs over a person's foot,9,3,4
Car drives off a table edge,8,2,6
Motor battery overheats,9,1,5
Program freezes while driving,7,3,3
Camera cable comes loose,6,3,5
Line not seen in bright sunlight,5,6,3
A wheel jams on a cable,4,4,4
USB cable pulled out while driving,6,2,2
Phone remote loses Wi-Fi,5,4,2
Fingers caught in a wheel,7,3,5
`,
    },
    code: `# Hazard analysis (FMEA): score each hazard, sort by risk, find what needs a measure first
import csv

ACT_RPN = 100          # a measure is needed at this risk number or above
ACT_SEVERITY = 9       # ...or if it could badly hurt someone, whatever the number

with open("hazards.csv") as f:
    hazards = list(csv.DictReader(f))
for h in hazards:
    h["rpn"] = int(h["severity"]) * int(h["likelihood"]) * int(h["detection"])

ranked = sorted(hazards, key=lambda h: h["rpn"], reverse=True)
print(f"{'hazard':38s} S  L  D  RPN")
for h in ranked:
    act = int(h["rpn"]) >= ACT_RPN or int(h["severity"]) >= ACT_SEVERITY
    print(f"{h['hazard']:38s} {h['severity']:>2} {h['likelihood']:>2} {h['detection']:>2} {h['rpn']:4d}  {'<- needs a measure' if act else ''}")
`,
    runs: [{ expect: [/hazard +S +L +D +RPN\nCar runs over a person's foot +9 +3 +4 +108 +<- needs a measure\nFingers caught in a wheel +7 +3 +5 +105 +<- needs a measure\nCar drives off a table edge +8 +2 +6 +96/, /Motor battery overheats +9 +1 +5 +45 +<- needs a measure/, /USB cable pulled out while driving +6 +2 +2 +24 *\n$/] }],
    plan: [{ title: 'Session 23', say: 'Find the danger before the danger finds you.', steps: [
      'As a team, walk round your car and list everything that could go wrong: to people, to the car, to the room. Aim for ten.',
      'Score each one S, L, D (1–10) and add them to hazards.csv. Run the program.',
      'For each "needs a measure" hazard, write a measure and which lesson built it (guard, stop button, watchdog, people first, …).',
      'Score the hazards again as if your measures were in place. Which numbers went down? Which did not?',
      'Open the 🐞 version. Which hazard comes first now?',
    ] }],
    bug: {
      symptom: 'The table starts with the least risky hazard (the USB cable, RPN 24) and ends with the person\'s foot.',
      hints: ['In which order does <code>sorted</code> put numbers?', 'Compare the sorted line with the one in the lesson.'],
      answer: 'The 🐞 version sorts without <code>reverse=True</code>, so the smallest risk comes first. A hazard list is read from the top: the most dangerous must be first, or a busy team fixes the easy things and never reaches the dangerous ones.',
      change: ['ranked = sorted(hazards, key=lambda h: h["rpn"], reverse=True)', 'ranked = sorted(hazards, key=lambda h: h["rpn"])'],
      run: { expect: [/hazard +S +L +D +RPN\nUSB cable pulled out while driving +6 +2 +2 +24/] },
    },
    challenges: ['Add a column for your measure and a second RPN with the measure in place, and print both.', 'Save the ranked table as <code>hazards-ranked.csv</code> for your capstone report.', 'Ask another team to score your hazards without seeing your scores. Where do you disagree most?'],
    words: [['hazard', 'something that could cause harm'], ['severity / likelihood / detection', 'how bad, how often, how hard to notice'], ['RPN', 'risk priority number: S × L × D'], ['sorted(list, key=..., reverse=True)', 'biggest first'], ['lambda h: h["rpn"]', 'a tiny function: sort by the rpn']],
  },
  {
    slug: 'test-many-times', title: 'One Run Proves Nothing', sessions: 1,
    objective: 'I can write a program that tests my robot many times from different starts and reports how often it succeeds.',
    about: 'A robot that worked once might have been lucky. Engineers test <b>many times</b>, in <b>different situations</b>, and report a <b>success rate</b>, not a story. The virtual world makes this possible: a test runner starts the robot program five times from different positions and angles, with the clock running four times faster, reads what happened, and checks the requirement ("finishes a lap without a bump in 4 runs out of 5"). The same robot program is then tested on the real track.',
    learn: ['Success rate over many runs, against a requirement', 'Different starts: random, but repeatable with a seed', 'Running a program from a program: <code>subprocess.run</code>', 'Reading results with <code>re.search</code>', 'Fast-forward testing in the virtual world: <code>CODEAI_SIM_SPEED</code>'],
    applied: 'Self-driving car companies run millions of simulated kilometres for every real one, including rare and dangerous situations.',
    realLife: 'New medicines are tested on thousands of people, not one, before anyone says they work.',
    funFact: 'Waymo has said its cars drive tens of millions of kilometres a day in simulation, testing situations too dangerous to try on real roads.',
    kit: [PI_KIT, 'The virtual car (on the Pi or a laptop)'],
    wiring: [],
    files: { 'robot.py': ROBOT_UNDER_TEST },
    fileNotes: '<code>robot.py</code> is the program being tested: download it into the same folder as the test runner.',
    code: `# Test the robot many times from different starts: how often does it succeed?
import os
import random
import re
import subprocess
import sys

RUNS = 5
TARGET = 0.8                      # requirement: 4 runs out of 5
random.seed(4)                    # different starts, but the same ones every time we test
passed, lap_times = 0, []
for run in range(1, RUNS + 1):
    x = 120 + random.uniform(-15, 15)          # cm along the bottom of the oval
    y = 130 + random.uniform(-10, 10)          # off the line
    heading = random.uniform(-60, 60)          # degrees: not along it
    env = dict(os.environ, CODEAI_SIM="line", CODEAI_SIM_START=f"{x:.0f},{y:.0f},{heading:.0f}",
               CODEAI_SIM_SPEED="4", CODEAI_NO_WINDOW="1")
    result = subprocess.run([sys.executable, "robot.py"], env=env, capture_output=True, text=True, timeout=120)
    lap = re.search(r"lap 1 after ([\\d.]+) s", result.stdout)
    bumps = re.search(r"(\\d+) bumps?", result.stdout)
    bumps = int(bumps.group(1)) if bumps else -1
    ok = result.returncode == 0 and lap is not None and bumps == 0
    passed += ok
    if lap:
        lap_times.append(float(lap.group(1)))
    outcome = f"lap in {float(lap.group(1)):4.1f} s" if lap else "no lap     "
    print(f"run {run}: start ({x:3.0f}, {y:3.0f}) heading {heading:+3.0f}  ->  {outcome}, {bumps} bumps  {'PASS' if ok else 'FAIL'}")

rate = passed / RUNS
print(f"\\nPassed {passed}/{RUNS} ({rate:.0%})")
if lap_times:
    print(f"Lap time: {min(lap_times):.1f} to {max(lap_times):.1f} s, average {sum(lap_times) / len(lap_times):.1f} s")
print(f"Requirement: {TARGET:.0%} of runs or more:", "PASS" if rate >= TARGET else "FAIL")
`,
    runs: [{ timeout: 170000, expect: [/run 1: start \(112, 122\) heading -12 +-> +lap in 2\d\.\d s, 0 bumps +PASS/, /run 3: start \(133, 136\) heading \+32/, /Passed [45]\/5/, /Requirement: 80% of runs or more: PASS/] }],
    plan: [{ title: 'Session 24', say: 'Once is luck. Five times is a start. A hundred is evidence.', steps: [
      'Run the test runner. Read <code>robot.py</code>: it is the line follower from Follow the Line. How long does each run take, and why so quick?',
      'Make the starts harder (heading up to ±90°). At what angle does the robot start to fail? Write the limit in your design notes.',
      'Put your own capstone robot in <code>robot.py</code> and test it 10 times.',
      'On the real track, test 5 times from the same starts (mark them with tape). Compare the success rate with the virtual one.',
      'Open the 🐞 version. Look at the starts. What is wrong with this test?',
    ] }],
    bug: {
      symptom: 'Every run starts at exactly the same place and angle, so all five give the same result: it tests one situation five times.',
      hints: ['Where is the random seed set in the 🐞 version?', 'What does <code>random.seed(4)</code> do to the next random numbers?'],
      answer: 'The 🐞 version calls <code>random.seed(4)</code> inside the loop, which restarts the random numbers before every run, so every "random" start is the same. Seed once, before the loop: the starts are different from each other but the same every time you run the test, which makes results repeatable.',
      change: ['random.seed(4)                    # different starts, but the same ones every time we test\npassed, lap_times = 0, []\nfor run in range(1, RUNS + 1):\n', 'passed, lap_times = 0, []\nfor run in range(1, RUNS + 1):\n    random.seed(4)                # different starts, but the same ones every time we test\n'],
      run: { timeout: 170000, counts: [[/start \(112, 122\) heading -12/g, 5]] },
    },
    challenges: ['Add a sixth kind of test: start on the other side of the oval.', 'Test with the faults from the next lesson as well (<code>CODEAI_SIM_FAULT</code>).', 'Save the results as a CSV and plot lap time against starting angle.'],
    words: [['success rate', 'runs that passed ÷ all runs'], ['subprocess.run([...])', 'run another program and collect what it printed'], ['re.search(r"lap 1 after ([\\d.]+) s", text)', 'find a pattern and take out the number'], ['random.seed(4)', 'start the random numbers from a fixed point'], ['CODEAI_SIM_SPEED', 'run the virtual clock faster']],
  },
  {
    slug: 'break-it', title: 'Break It on Purpose', sessions: 1,
    objective: 'I can inject faults into my robot\'s sensors and make it notice them and stop safely.',
    about: 'A safe robot notices when its own senses stop working. A covered camera sends dark pictures; a broken camera may keep sending the same picture; a loose Echo wire makes the distance sensor say 0 for ever. Engineers test this with <b>fault injection</b>: breaking things on purpose. The virtual world can break the camera or sensor after 5 seconds (<code>CODEAI_SIM_FAULT</code>), and on the real car you cover the lens or pull a wire. The robot checks its own <b>health</b> every picture and stops safely with a clear message.',
    learn: ['Fault injection: testing what happens when parts fail', 'Health checks: too dark, frozen picture, no echo', 'Counting faults in a row, so one odd picture is not an alarm', '<code>cv2.absdiff</code>: how different two pictures are', 'Fail-safe again: on a fault, stop and say why'],
    applied: 'Aircraft, trains and cars check their own sensors all the time and switch to a safe mode when one fails.',
    realLife: 'A car shows "front camera blocked: clean the windscreen" and switches off lane-keeping when dirt covers its camera.',
    funFact: 'Netflix runs a program called Chaos Monkey that switches off its own servers at random, to prove the service survives.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, TAPE, 'A piece of card to cover the camera'],
    wiring: CAR_WIRING,
    safety: CAR_SAFETY,
    code: `# Break it on purpose: a line follower that notices when its own sensors fail, and stops safely
import time
import cv2
from codeai import Uno, Car, Camera

BASE, KP = 55, 35
car = Car(Uno())
camera = Camera(320, 240)

${LINE_FIND}

def health(frame, last_frame, d, counts):
    """Counts how many readings in a row look wrong; returns a fault, or None."""
    counts["dark"] = counts["dark"] + 1 if frame.mean() < 40 else 0
    same = last_frame is not None and cv2.absdiff(frame, last_frame).mean() < 0.5
    counts["frozen"] = counts["frozen"] + 1 if same else 0
    counts["no echo"] = counts["no echo"] + 1 if d == 0 else 0
    if counts["dark"] >= 5:
        return "the camera sees only darkness (covered lens? loose cable?)"
    if counts["frozen"] >= 10:
        return "the camera keeps sending the same picture"
    if counts["no echo"] >= 15:
        return "the distance sensor gives no echo (loose Echo wire?)"
    return None

counts = {"dark": 0, "frozen": 0, "no echo": 0}
last_frame, last_side = None, 1
start = time.monotonic()
while time.monotonic() - start < 20:
    frame = camera.read()
    d = car.distance_cm()
    fault = health(frame, last_frame, d, counts)
    last_frame = frame
    if fault:
        car.stop()
        print(f"{time.monotonic() - start:4.1f} s  FAULT: {fault}. Stopped safely.")
        break
    error = find_line(frame)
    if error is not None:
        last_side = 1 if error > 0 else -1
        car.drive(BASE + KP * error, BASE - KP * error)
    else:
        car.drive(45 * last_side, -45 * last_side)
else:
    print("20 s with no faults")
car.stop()
`,
    runs: [
      { sim: 'line', speed: 3, expect: [/20 s with no faults/, /, 0 bumps/] },
      { sim: 'line', speed: 3, env: { CODEAI_SIM_FAULT: 'camera-dark' }, expect: [/^ ?[5-6]\.\d s {2}FAULT: the camera sees only darkness/m, /, 0 bumps/] },
      { sim: 'line', speed: 3, env: { CODEAI_SIM_FAULT: 'camera-frozen' }, expect: [/FAULT: the camera keeps sending the same picture/, /, 0 bumps/] },
      { sim: 'line', speed: 3, env: { CODEAI_SIM_FAULT: 'sensor-zero' }, expect: [/FAULT: the distance sensor gives no echo/, /, 0 bumps/] },
    ],
    plan: [{ title: 'Session 25', say: 'If you have not broken it, you have not tested it.', steps: [
      'Run it in the virtual line world with no fault: 20 s, no faults. Then with each fault: <code>CODEAI_SIM_FAULT=camera-dark</code> (and camera-frozen, sensor-zero). How long until it stops?',
      'Try <code>CODEAI_SIM_FAULT=left-motor-weak</code>. Does the robot notice? Should it? How could it?',
      'On the real car, wheels in the air: cover the camera with card. Then unplug the Echo wire (power off first, then on). Record what happens.',
      'Make a fault table: fault → how it is noticed → how long it takes → what the robot does.',
      'Open the 🐞 version with the camera-dark fault. What happens? Why is a blind robot that thinks it is fine the worst case?',
    ] }],
    bug: {
      symptom: 'With the camera covered, the car drives straight off the line into the wall, and still prints "20 s with no faults".',
      hints: ['How dark is a covered camera\'s picture? Print <code>frame.mean()</code>.', 'What level does the 🐞 version call "dark"?'],
      answer: 'The 🐞 version calls a picture dark only below 4, but a covered camera still has noise, so its pictures average about 10–20. The check never fires. With dark pictures every pixel looks like "line", so the car steers straight and leaves the track. Set limits from measurements: print the brightness with the lens covered and uncovered, then choose a level between them.',
      change: ['frame.mean() < 40', 'frame.mean() < 4'],
      run: { sim: 'line', speed: 3, env: { CODEAI_SIM_FAULT: 'camera-dark' }, expect: [/VIRTUAL: bump! The car hit the wall/, /20 s with no faults/] },
    },
    challenges: ['Detect the weak motor: if the line keeps drifting to one side for many seconds, report "steering pulls to one side".', 'After a fault, flash the Uno LED in a pattern that says which fault it was.', 'Add the faults to the test runner and report a fault-detection rate.'],
    words: [['fault injection', 'breaking something on purpose to test the reaction'], ['health check', 'the robot testing its own sensors'], ['frame.mean()', 'the average brightness of the picture'], ['cv2.absdiff(a, b)', 'how different two pictures are, pixel by pixel'], ['while … else', 'the else runs if the loop ended without break']],
  },
  {
    slug: 'explain-decisions', title: 'A Robot That Can Explain Itself', sessions: 1,
    objective: 'I can make a robot record each decision with its reason, and answer "why were you doing that?" afterwards.',
    about: 'When an autonomous machine does something surprising, people rightly ask: <b>why?</b> A robot that can answer is easier to trust, to fix and to hold to account. Today the car logs every <b>change</b> of decision (FOLLOW, SEARCH, WAIT) with the time and the <b>reason</b> in words. Afterwards you can ask it about any moment. This also raises the big questions of autonomy: who is responsible when a robot makes a mistake: the programmer, the owner, the company?',
    learn: ['Explainability: decisions with reasons', 'Logging changes, not every loop', 'Looking up the decision active at a given time', 'Accountability: who is responsible for a robot\'s actions', 'Logs as evidence: what to keep, for how long, who may see it'],
    applied: 'Self-driving cars keep detailed logs of what they saw and decided; after any incident, investigators replay them.',
    realLife: 'Banks must be able to explain why their software refused someone a loan; "the computer said no" is not allowed.',
    funFact: 'The European Union\'s AI Act requires many high-risk AI systems to keep logs so their decisions can be traced.',
    kit: [PI_KIT, CAR_KIT, CAR_PI, TAPE, 'A box to put on the line'],
    wiring: CAR_WIRING,
    safety: CAR_SAFETY,
    code: `# A robot that can explain itself: log each decision with its reason, then answer "why?"
import csv
import time
import cv2
from codeai import Uno, Car, Camera

BASE, KP, STOP_AT, GO_AT = 55, 35, 20, 30
car = Car(Uno())
camera = Camera(320, 240)

${LINE_FIND}

log = open("decisions.csv", "w", newline="")
writer = csv.writer(log)
writer.writerow(["time_s", "decision", "reason"])
decisions = []
current = None

def decide(t, decision, reason):
    """Record a decision only when it changes, with the reason for it."""
    global current
    if decision != current:
        writer.writerow([f"{t:.1f}", decision, reason])
        decisions.append((t, decision, reason))
        current = decision

waiting, last_side = False, 1
start = time.monotonic()
while time.monotonic() - start < 40:
    t = time.monotonic() - start
    d = car.distance_cm()
    error = find_line(camera.read())
    if not waiting and 0 < d < STOP_AT:
        waiting = True
    elif waiting and (d == 0 or d > GO_AT):
        waiting = False
    if waiting:
        car.stop()
        decide(t, "WAIT", f"something {d:.0f} cm ahead (stop below {STOP_AT} cm)")
    elif error is not None:
        last_side = 1 if error > 0 else -1
        car.drive(BASE + KP * error, BASE - KP * error)
        decide(t, "FOLLOW", f"line seen, path clear ({d:.0f} cm)")
    else:
        car.drive(45 * last_side, -45 * last_side)
        decide(t, "SEARCH", f"line lost, last seen on the {'right' if last_side > 0 else 'left'}")
car.stop()
log.close()

print(f"{len(decisions)} decisions recorded in decisions.csv")
while True:
    asked = input("Why were you doing that at (seconds, blank to end)? ").strip()
    if not asked:
        break
    when = float(asked)
    before = [x for x in decisions if x[0] <= when]
    if not before:
        print("  I had not started yet.")
        continue
    t, decision, reason = before[-1]
    print(f"  At {when:.1f} s I was doing {decision}, since {t:.1f} s, because {reason}.")
`,
    runs: [{ sim: 'obstacle', speed: 3, inputs: ['13', '2', ''], expect: [/^[2-6] decisions recorded in decisions\.csv/m, /At 13\.0 s I was doing WAIT, since 1[0-2]\.\d s, because something (1\d|20) cm ahead \(stop below 20 cm\)\./, /At 2\.0 s I was doing FOLLOW, since 0\.0 s, because line seen, path clear/], made: ['decisions.csv'] }],
    plan: [{ title: 'Session 26', say: 'If it cannot say why, do not let it decide.', steps: [
      'Run it in the virtual obstacle world. Ask about three moments. Open decisions.csv: how many rows, and what does each say?',
      'Run it on the real track with a box on the line. Ask a classmate who did not watch to work out what happened from the log only.',
      'Debate in two teams: the car bumps a child\'s toy left on the line. Who is responsible: the programmer, the teacher who ran it, the person who left the toy? What would the log show?',
      'Decide what your capstone robot must log, what it must never log (pictures of people?), and how long logs are kept.',
      'Open the 🐞 version. How many decisions does it record? Ask it about 13 s: what is wrong with the answer?',
    ] }],
    bug: {
      symptom: 'It records more than a thousand decisions, and every answer says the decision started at the very moment you asked about.',
      hints: ['How does <code>decide</code> know that the decision changed?', 'What is <code>current</code> after the first decision in the 🐞 version?'],
      answer: 'The 🐞 version forgets to remember the decision (<code>current = decision</code> is missing), so <code>current</code> stays None and every loop counts as a new decision: about 30 rows a second. The log is huge and useless for "since when?". Log changes, with reasons: that is what an investigator needs.',
      change: ['        decisions.append((t, decision, reason))\n        current = decision\n', '        decisions.append((t, decision, reason))\n'],
      run: { sim: 'obstacle', speed: 3, inputs: ['13', ''], expect: [/^\d{3,} decisions recorded/m, /At 13\.0 s I was doing WAIT, since 1[23]\.\d s/] },
    },
    challenges: ['Add the distance and the error to every row, and plot the decisions on a timeline.', 'Make the robot say its decisions out loud on the Pi\'s speaker (<code>espeak</code>).', 'Write a one-page "incident report" from a log of a run where something went wrong.'],
    words: [['explainability', 'being able to say why a decision was made'], ['accountability', 'who answers for what a system did'], ['log changes, not loops', 'one row per new decision'], ['[x for x in decisions if x[0] <= when]', 'the decisions made up to that time'], ['before[-1]', 'the last one: the decision active then']],
  },
];

// ---- Capstone ---------------------------------------------------------------------------------
export const CAPSTONE_4B = {
  slug: 'autonomous-robot', title: 'Capstone: Your Autonomous Robot', sessions: 4,
  objective: 'I can design, build, test and present an autonomous robot that does a real task safely, with the evidence to prove it.',
  about: 'Everything from Stage 4B in one robot, built for a <b>competition course</b> or an <b>ATL-style entry</b> (a real problem, a working robot, honest tests). The starter program drives the standard course on its own: it follows the line, stops at the red sign, waits for anything on its path, counts laps on the green strip, checks its camera\'s health, logs every decision and stops after two laps. Teams improve it, or change it for their own task, and must show requirements, a hazard analysis, many-run tests, fault tests and a decision log.',
  learn: ['A full system: requirements → design → build → test → improve', 'Combining behaviours in one state machine', 'Evidence: success rate, fault tests, hazard list, log', 'Presenting a robot as an engineer: what it does, how well, when it fails', 'Teamwork: roles (driver, safety officer, tester, writer)'],
  applied: 'Competitions like the ATL Marathon, the World Robot Olympiad and FIRST ask exactly this: a working robot, an engineering notebook and a clear presentation.',
  realLife: 'Delivery robots on campuses and in warehouses follow routes, stop for people and obstacles, and log everything for their operators.',
  funFact: 'In the 2004 DARPA Grand Challenge no self-driving car finished the 240 km desert course; the best managed 12 km. A year later five finished.',
  kit: [PI_KIT, CAR_KIT, CAR_PI, TAPE, 'Red and green card, a box, and any parts your own task needs'],
  wiring: CAR_WIRING,
  safety: [...CAR_SAFETY, 'Every competition run has a safety officer and a clear area. A run stops at once if anyone steps in.'],
  code: `# Capstone starter: an autonomous course robot. Follow the line, obey the red sign, wait for
# obstacles, count laps on the green strip, check its own health, log its decisions, and stop
# after LAPS laps. Make it yours: change it, test it, prove it.
import csv
import time
import cv2
import numpy as np
from codeai import Uno, Car, Camera

LAPS = 2
BASE, SLOW, KP, KD = 60, 20, 35, 2
STOP_AT, GO_AT = 20, 30                  # cm (hysteresis)
SIGN_WAIT = 3                            # seconds at a red sign

car = Car(Uno(), guard=0.5)
camera = Camera(320, 240)
RED = [((0, 120, 70), (8, 255, 255)), ((170, 120, 70), (179, 255, 255))]
GREEN = [((45, 80, 60), (85, 255, 255))]

${LINE_FIND}

def colour_pixels(frame, ranges, top):
    hsv = cv2.cvtColor(frame[top:, :], cv2.COLOR_BGR2HSV)
    return sum(cv2.countNonZero(cv2.inRange(hsv, np.array(lo), np.array(hi))) for lo, hi in ranges)

log = open("run-log.csv", "w", newline="")
writer = csv.writer(log)
writer.writerow(["time_s", "state", "reason"])
state = None

def go(t, new, reason):
    global state
    if new != state:
        writer.writerow([f"{t:.1f}", new, reason])
        print(f"{t:5.1f} s  {new:9s} {reason}")
        state = new

laps, lap_start, on_strip = 0, None, False
ignore_red_until, last_error, last_side, last_time = 0.0, 0.0, 1, time.monotonic()
dark = 0
start = time.monotonic()
go(0, "FOLLOW", "start")
while laps < LAPS and time.monotonic() - start < 120:
    frame = camera.read()
    now = time.monotonic()
    t = now - start
    d = car.distance_cm()

    dark = dark + 1 if frame.mean() < 40 else 0          # health: the camera must see
    if dark >= 5:
        car.stop()
        go(t, "FAULT", "camera sees only darkness")
        break

    if state == "WAIT":                                  # obstacles: stop at 20, go at 30
        if d == 0 or d > GO_AT:
            go(t, "FOLLOW", f"path clear ({d:.0f} cm)")
        else:
            car.stop()
            continue
    elif 0 < d < STOP_AT:
        car.stop()
        go(t, "WAIT", f"something {d:.0f} cm ahead")
        continue

    if now > ignore_red_until and colour_pixels(frame, RED, 80) > 800:   # the red sign
        car.stop()
        go(t, "SIGN", "red sign: stopping")
        car.wait(SIGN_WAIT)
        ignore_red_until = time.monotonic() + 3
        go(time.monotonic() - start, "FOLLOW", "waited at the sign")

    seen = colour_pixels(frame, GREEN, 200) > 300        # the lap counter
    if seen and not on_strip and (lap_start is None or now - lap_start > 5):
        if lap_start is not None:
            laps += 1
            print(f"{t:5.1f} s  LAP {laps}: {now - lap_start:.1f} s")
        lap_start = now
    on_strip = seen

    error = find_line(frame)                             # steering: PD
    if error is not None:
        rate = (error - last_error) / max(now - last_time, 0.001)
        speed = BASE - SLOW * abs(error)
        turn = KP * error + KD * rate
        car.drive(speed + turn, speed - turn)
        last_error, last_side = error, (1 if error > 0 else -1)
    else:
        car.drive(45 * last_side, -45 * last_side)
    last_time = now

car.stop()
log.close()
print(f"Finished: {laps} laps in {time.monotonic() - start:.1f} s (log: run-log.csv)")
`,
  runs: [{ sim: 'course', speed: 3, expect: [/SIGN +red sign: stopping/, /WAIT +something (1\d|20) cm ahead/, /VIRTUAL: the box moved out of the way/, /LAP 1: \d+\.\d s/, /LAP 2: \d+\.\d s/, /Finished: 2 laps in \d+\.\d s/, /, 0 bumps, 2 laps/], made: ['run-log.csv'] }],
  plan: [
    { title: 'Session 27', say: 'Requirements first, then the robot.', steps: [
      'Choose: the <b>standard course</b> (line, red sign, obstacle, two laps) or your <b>own task</b> (see the ideas). Write the need and at least five requirements with numbers and tests.',
      'Run the starter in the virtual <b>course</b> world (<code>Uno("virtual:course")</code>). Read the printed log and run-log.csv.',
      'Draw your robot\'s state diagram and system diagram (Pi, Uno, sensors, motors, power, safety layers).',
      'Do the hazard analysis for your robot (the Hazards lesson\'s program) and choose your measures.',
    ] },
    { title: 'Session 28', say: 'Build, then test one change at a time.', steps: [
      'Build the course or your task area. Make the starter work on the real car, wheels in the air first.',
      'Improve one thing at a time; after each change, run it and write down what changed in the result.',
      'Put your robot program into the test runner (One Run Proves Nothing) and test 10 virtual runs.',
    ] },
    { title: 'Session 29', say: 'Break it before the judges do.', steps: [
      'Run your fault tests (Break It on Purpose) in the virtual world and on the real car.',
      'Do 10 real runs. Record each: success, lap times, bumps, anything odd. Work out your success rate.',
      'Fill in the robot card. Prepare a 3-minute presentation and a live demo.',
    ] },
    { title: 'Session 30', say: 'Show what it does, how well, and when it fails.', steps: [
      'Competition: each team gets three timed runs on the course (or demonstrates its own task). The safety officer may stop any run.',
      'Present: the problem, the requirements, the design, the evidence (tests, faults, hazards), the limits.',
      'Other teams score each presentation with the rubric and ask one hard question each.',
      'Write a short reflection: what you would change with another month, and what you learned about building things that are safe.',
    ] },
  ],
  extraSections: `<section><h2>Ideas for your own task</h2><ul><li><b>Library book trolley</b>: follows a route between shelves, stops at coloured markers for 10 s, waits for people.</li><li><b>Classroom delivery robot</b>: carries a box from the door to the teacher\'s desk and back, and stops for feet and bags.</li><li><b>Farm row inspector</b>: follows a crop row (a tape line), counts "plants" (green cards) and logs where each was.</li><li><b>Hospital corridor guide</b>: leads the way along a line at walking pace, stops if the person stops following (the distance grows).</li><li><b>Litter spotter</b>: explores a space and photographs coloured "litter" (red bottle caps) with its position on a map.</li></ul></section>
<section><h2>The standard course</h2><p>A tape oval about 1.7 m × 1 m. A green strip across the line marks start and finish. A red card stands beside the line on one side. One box is placed on the line during the run and taken away when the robot has waited 3 seconds. The robot starts on the line before the green strip.</p>
<table><tr><th>Scoring (each run)</th><th>Points</th></tr><tr><td>Each complete lap (green strip to green strip)</td><td>20</td></tr><tr><td>Stops at the red sign (and goes on)</td><td>10</td></tr><tr><td>Stops for the box without touching it, and goes on</td><td>20</td></tr><tr><td>Each bump into anything</td><td>−15</td></tr><tr><td>Safety officer had to stop it</td><td>run ends, score so far</td></tr><tr><td>Best of three runs; ties: faster time</td><td></td></tr></table></section>
<section><h2>Robot card</h2><table><tr><td><b>Name and task</b></td><td>What it does, for whom, where.</td></tr><tr><td><b>Requirements</b></td><td>Each with its number and test, and PASS / FAIL.</td></tr><tr><td><b>How well</b></td><td>Virtual and real success rates, lap times, bumps; the conditions.</td></tr><tr><td><b>Safety layers</b></td><td>Guard, stop button, watchdog, health checks, people rule: which you have and how each was tested.</td></tr><tr><td><b>When it fails</b></td><td>Light, floor, speed, angles, things it confuses.</td></tr><tr><td><b>Must not be used for</b></td><td>At least one use that would be unsafe or unfair, and why.</td></tr></table></section>
<section><h2>Rubric (1–4 for each)</h2><table><tr><th>Skill</th><th>4 looks like</th></tr><tr><td>Systems design</td><td>Need → measurable requirements; system and state diagrams that match the code.</td></tr><tr><td>Autonomy</td><td>The robot completes its task on its own, reliably, with clear states.</td></tr><tr><td>Safety</td><td>Hazard analysis with measures; every safety layer tested by making the failure happen.</td></tr><tr><td>Evidence</td><td>Many-run tests (virtual and real), fault tests, honest numbers and limits.</td></tr><tr><td>Explaining</td><td>A robot card and a presentation a stranger can follow; the log answers "why?".</td></tr><tr><td>Teamwork</td><td>Clear roles, a test notebook kept by everyone, safe behaviour in every run.</td></tr></table></section>`,
  challenges: ['Add the People First rule with the camera tilted up for one part of the course.', 'Add the phone remote with its watchdog as a manual override (hold to drive, release for autonomous).', 'Make the robot start at power-on (Stage 4A) with a 10-second countdown and a start button.'],
  words: [['autonomous', 'acting on its own, without a person controlling each move'], ['requirement', 'one thing it must do, with a number and a test'], ['evidence', 'measurements that show how well it works'], ['robot card', 'a one-page summary: task, how well, safety, limits'], ['ATL', 'Atal Tinkering Labs: India\'s school innovation labs and their competitions']],
};

export const ALL_PI_4B = [...DESIGN, ...CAR, ...AUTONOMY, ...SAFETY, CAPSTONE_4B];
