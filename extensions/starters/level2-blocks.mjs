// Level 2 (Creator) is blocks only (decision 2026-12-23): real code starts at Level 3 with Python.
// The Intermediate Robotics week pages (../advanced/) teach Arduino C++, so Stage 2A and 2B get
// their own blocks-only copies of those weeks: the C++ sections are left out, and the fields
// below replace the sentences that talk about sketches, the Arduino IDE or C++ words.

export const STAGE_WEEKS = {
  'stage-2a': ['bridge-1', 'bridge-2', 'bridge-3', ...range(1, 17)],
  'stage-2b': range(18, 36),
};
function range(a, b) {
  return Array.from({ length: b - a + 1 }, (_, i) => `week-${String(a + i).padStart(2, '0')}`);
}

/** Fields of the week pages that only make sense with C++: left out of the blocks-only copies. */
export const CPP_FIELDS = ['stage2', 'stage3', 'codeConcept', 'codeReading', 'writeIt'];

export const BLOCKS_TITLES = {
  'bridge-1': 'Traffic Light: Plan It, Build It',
  'bridge-2': 'Traffic Light + Buzzer Alarm',
  'bridge-3': 'Automatic Boom Barrier',
  'week-09': 'The Medicine Reminder: Timing Without Freezing',
};

export const BLOCKS_FIELDS = {
  'bridge-1': {
    build: 'Plan a red-yellow-green traffic light on paper, then build it with Arduino blocks and run it on real lights.',
    miniChallenge: 'Change the timing so green lasts twice as long as red. Predict first which numbers you must change, then test.',
    skills: 'Planning a program before building it, reading a block script step by step, running blocks on a real board.',
    buildLog: 'A quick note: what was different between your plan on paper and the program that worked?',
    showFamily: 'A real, working traffic light the student planned and built, and can explain step by step.',
  },
  'bridge-2': {
    build: 'Add a buzzer alarm to the traffic light that sounds a warning during the yellow phase, using a repeat block for the first time.',
    miniChallenge: 'Change the repeat to beep 8 times instead of 5, without any other change. Did the yellow phase get longer?',
    skills: 'Using a repeat block instead of copying blocks, making a My Block for a job you need again.',
    showFamily: 'A working traffic light with a pedestrian-style buzzer alarm, built with a repeat block.',
  },
  'bridge-3': {
    skills: 'Your first complete sense-decide-act system, built in blocks: the same plan every later project in the course reuses.',
    showFamily: 'A real, working automatic boom barrier, like a toll gate or society entrance, built by the student in blocks, ready to begin Week 1.',
  },
  'week-01': {
    codeIt: 'Build a blink program with blocks (light on, wait, light off, wait, forever), run it on your own circuit, and watch it work.',
  },
  'week-03': {
    debugging: 'A toggle program “randomly” skips some presses: diagnose this as a debounce problem using this week’s floating-pin knowledge, not a logic problem.',
  },
  'week-04': {
    codeIt: 'You get a mostly complete reaction-timer project (the random light is done for you) and build the timing part yourself with the millis block.',
  },
  'week-05': {
    experiment: 'Turn a potentiometer while watching the analog read values on the Serial Monitor: see the full 0–1023 range appear live, then use the map block to rescale it and compare.',
    debugging: 'A program reads a constant, unchanging value whatever the knob position: trace it to the wiper not being connected to an analog pin.',
  },
  'week-08': {
    codeIt: 'Build a program that sounds the buzzer the instant the sensor is tipped past its trigger point.',
  },
  'week-09': {
    build: 'Build a periodic reminder with the millis block instead of a long wait, so the Arduino keeps sensing while it also keeps track of time.',
    experiment: 'Compare a blink made with wait blocks (which freezes everything else while waiting) against a blink made with the millis block (which lets a button still be checked at the same time) by pressing a button during each: feel the difference rather than being told about it.',
    codeIt: 'Change a working reminder that uses wait blocks into one that uses the millis block, and check the button now works even while the buzzer countdown is running.',
    debugging: 'A common timer bug is comparing the time the wrong way, so it never triggers or triggers every time round: print the millis values to the Serial Monitor and trace them to find the mistake.',
    skills: 'Timing with the millis block, running two jobs at once, debugging with times printed on the Serial Monitor.',
    buildLog: 'A note explaining, in your own words, why a long wait block would have been a worse choice for this project than the millis block.',
  },
  'week-10': {
    build: 'Combine the fall-detection sensor and the millis-timed reminder into one complete Health Guard device.',
    codeIt: 'Merge the Week 8 and Week 9 projects into one program, and decide which job wins when both are active.',
  },
  'week-13': {
    build: 'Combine light sensing and temperature sensing into one Smart Home Hub that manages a room light and a fan. The fan now reads a DHT11, a real digital thermometer that also measures humidity.',
    components: 'LDR (Week 11), a DHT11 temperature and humidity sensor (new), LED for the light, LED or fan for the fan, Arduino UNO, breadboard, jumper wires. No DHT11? Use the Week 12 thermistor and its numbers instead.',
    circuit: 'LDR divider on A0 (as Week 11). DHT11 module: + to 5V, − to GND, out (data) to pin 4. Light LED on pin 8, fan LED (or a fan through the driver) on pin 9, each LED with a 220 Ω resistor.',
    experiment: 'Breathe gently on the DHT11 or hold it in your closed hand: watch the temperature and humidity climb on the Serial Monitor. Then test the hub under four conditions (dark+cool, dark+warm, bright+cool, bright+warm) and record what it does in each.',
    electronics: 'The DHT11 sends its reading as 40 short pulses on one wire (a digital sensor), so it needs a digital pin, not A0-A5. It measures about once a second, which is plenty for a room. Compare: the thermistor gives a number from 0 to 1023 that you must learn; the DHT11 gives degrees.',
    codeIt: 'Merge the Week 11 and Week 12 projects into one program, and decide how the two jobs should (or should not) affect each other.',
  },
  'week-14': {
    codeIt: 'Build a program that takes five readings in a row, adds them up and works out the average.',
    debugging: 'A program giving wildly wrong distances (far too big, or 0) usually has the Trig and Echo pins swapped: use your hand calculation from the tracing exercise to find the mistake.',
  },
  'week-15': {
    codeIt: 'Build a program that runs the motor forward for 2 seconds, stops, reverses for 2 seconds, and stops.',
  },
  'week-16': {
    codeIt: 'Run the Week 15 forward / reverse / speed project again, unchanged, to test the finished chassis with the same blocks.',
  },
  'week-18': {
    codeIt: 'Build a program that sounds the alarm the instant motion is detected and prints the time (from the millis block) when it happened.',
  },
  'week-19': {
    codeIt: 'Build a program where the button switches an armed variable between 0 and 1, and the motion alarm only runs while armed is 1.',
  },
  'week-20': {
    codeIt: 'Tidy the combined Week 18–19 program into clearly named My Blocks (arm system, check motion, sound alarm) so the plan is easy to follow.',
  },
  'week-21': {
    electronics: 'Servo motors use three wires (power, ground, signal) and are controlled by the width of a pulse; the servo block does this for you.',
  },
  'week-23': {
    codeIt: 'Merge the Week 21 and Week 22 projects into one program with two clearly separate jobs that each keep working on their own.',
  },
  'week-24': {
    codeIt: 'Build a program that ramps the vibration motor up and down smoothly with the analog write (PWM) block, and find the PWM value where the buzz first becomes strong enough to feel.',
  },
  'week-25': {
    debugging: 'If the vibration does not change smoothly with distance, check that the ranges in the map block match the sensor’s real smallest and biggest readings: a calibration problem, not a wiring problem.',
  },
  'week-28': {
    debugging: 'If both alert levels sound or look the same, check that the right My Block runs for each condition: a classic “the program ran, but the wrong branch” bug.',
  },
  'week-30': {
    codeIt: 'Print all five sensor values in a neat row on the Serial Monitor while you pass the sensor bar slowly over the path by hand.',
  },
  'week-31': {
    codeIt: 'Merge the Week 30 line-following project and the Park Assist distance project into one forever loop with a clear priority: safety first.',
  },
};
