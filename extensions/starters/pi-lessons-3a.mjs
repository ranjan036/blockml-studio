// CODE AI Level 3, Stage 3A (Class 8): the Raspberry Pi lessons, as data. build-stage3a.mjs
// makes the pages; test/pi-lessons.test.js runs every program and fix-the-bug version in real
// Python with pretend hardware (gpiozero mock pins, the simulated Uno with the real CODE AI
// firmware, practice photos for the camera, the real AI models).
//
// A lesson: slug, title, sessions, objective, about, learn, applied, realLife, funFact, kit,
// wiring [[part, leg, pin]], safety (optional), code, files {name: text}, fileNotes,
// runs [{setup, driver, speed, uno, camera, cameraLimit, web, inputs, expect, notExpect, error}],
// plan [{title, say, steps}], bug {symptom, hints, answer, change: [right, wrong], run},
// challenges, words, extraSections, extraPrograms [{file, title, about, code, runs}].

// Raspberry Pi 40-pin header: GPIO number → physical pin.
const PHYSICAL = { 2: 3, 3: 5, 4: 7, 5: 29, 6: 31, 7: 26, 8: 24, 9: 21, 10: 19, 11: 23, 12: 32, 13: 33, 16: 36, 17: 11, 18: 12, 19: 35, 20: 38, 21: 40, 22: 15, 23: 16, 24: 18, 25: 22, 26: 37, 27: 13 };
export const gpio = (n) => `GPIO ${n} (pin ${PHYSICAL[n]})`;
const GND = 'GND (pin 6, 9, 14, 20, 25, 30, 34 or 39)';

export const PI_KIT = 'Raspberry Pi 4 or 5 with its CODE AI card, power supply, and a screen, keyboard and mouse (or a laptop with Raspberry Pi Connect)';
const BREADBOARD = 'Breadboard and female-to-male jumper wires';
const GPIO_SAFETY = [
  'Wire with the Pi <b>switched off</b>, and check every wire before switching on.',
  'GPIO pins work at <b>3.3 V</b>. Never connect 5 V to a GPIO pin: it can destroy the Pi.',
  'Every LED needs a resistor (220 Ω to 330 Ω). Never connect a 5 V or 3.3 V pin straight to GND.',
];

// ---- Module 1: Meet the Raspberry Pi ------------------------------------------------------
export const MEET_PI = [
  {
    slug: 'set-up-pi', title: 'Set Up Your Raspberry Pi and Say Hello in Python', sessions: 2,
    objective: 'I can set up a Raspberry Pi and write my first Python program on it: print, variables, input and maths.',
    about: 'A Raspberry Pi is a whole computer on one small board: a processor, memory, USB, Wi-Fi, a camera connector and 40 <b>GPIO pins</b> for electronics. It runs Linux from a memory card. The Arduino in Levels 1–2 runs one small program; the Pi runs a full operating system, Python, a web server and AI models, all at once. Today you prepare the card, start the Pi and install the CODE AI toolkit. Then you type your first <b>Python</b>: the blocks you know become words. <code>say</code> becomes <code>print()</code>, <code>ask and wait</code> becomes <code>input()</code>, and <code>set [name] to</code> becomes <code>name =</code>.',
    learn: ['The parts of a Raspberry Pi 4 / 5: processor, RAM, USB, HDMI, camera connector, GPIO header', 'Writing Raspberry Pi OS to a card with Raspberry Pi Imager', 'First start: user name, Wi-Fi, updates', 'Installing the CODE AI toolkit with one command', 'Thonny: write, run and stop Python on the Pi', '<code>print()</code>, variables, <code>input()</code> and <code>int()</code>: the first Python words', 'Reading an error message: the line, and the line just before it'],
    applied: 'Raspberry Pis run information screens, weather stations, factory sensors and many school robots. More than 60 million have been sold.',
    realLife: 'Some railway stations and airports show their departure boards from small Linux computers like the Pi.',
    funFact: 'The Raspberry Pi was made in 2012 in Cambridge, UK, to help children learn to program cheaply.',
    kit: [PI_KIT, 'A 32 GB (or bigger) microSD card', 'A laptop with Raspberry Pi Imager (free, from raspberrypi.com/software), and a card reader', 'The Raspberry Pi camera module and its ribbon cable (for Module 4: fit it today)'],
    wiring: [],
    safety: ['Hold the Pi by its edges. Do not touch the board while it is switched on.', 'Use the official power supply: a weak phone charger makes the Pi restart or corrupt its card.', 'Switch off properly (menu > Shutdown, or <code>sudo shutdown now</code>), wait for the green light to stop, then unplug.', 'Fit the camera ribbon cable only with the power off. The contacts face the right way when you push it in: check the picture on raspberrypi.com/documentation (camera).'],
    code: `# My first Python program on the Raspberry Pi
import socket

print("Hello! I am a Raspberry Pi called", socket.gethostname())
name = input("What is your name? ")
print("Nice to meet you,", name)
year = int(input("Which year were you born? "))
age = 2030 - year
print("In 2030 you will be", age, "years old")
`,
    runs: [{ inputs: ['Asha', '2013'], expect: [/Hello! I am a Raspberry Pi called \S+\n/, /What is your name\? Asha\nNice to meet you, Asha\n/, /In 2030 you will be 17 years old\n/] }],
    plan: [{ title: 'Part 1: Set up the Pi', say: 'Card, cables, power, toolkit: the Pi is ready for the whole year.', steps: [
      'On the laptop, open <b>Raspberry Pi Imager</b>. Choose your Pi model, <b>Raspberry Pi OS (64-bit)</b>, and the card.',
      'Press <b>Edit settings</b>: set the host name (for example <code>codeai-07</code>, your team number), a user name and password (write them down), and the school Wi-Fi. Then write the card.',
      'Pi switched off: fit the camera ribbon cable. Put the card in, connect screen, keyboard, mouse, and power last.',
      'When the desktop appears, open the <b>Terminal</b> (the black icon) and type the CODE AI set-up command below. It takes about 10 minutes and ends with a check list.',
      'Note your Pi\'s name. You will use it to reach the Pi from a phone or laptop later.',
    ] }, { title: 'Part 2: Say hello in Python', say: 'The blocks you know, as words you type.', steps: [
      'Open <b>Thonny</b> (menu > Programming). Type the program yourself (do not copy it: typing is how you learn the words). Save it as <code>hello.py</code> in <code>codeai/projects</code> and press <b>Run</b>.',
      'Answer the questions in the box at the bottom (the <b>Shell</b>). Find each block from the table below in your program.',
      'Make a mistake on purpose: remove one <code>"</code>. Run. Read the red message: which line does it name? Put it back.',
      'Change the program: ask for a favourite food too, and print a sentence that uses both answers.',
      'Why is <code>int(...)</code> needed around the year? Remove it and run: what does Python say?',
      'Open the 🐞 version. Read the error before you change anything.',
    ] }],
    extraSections: `<section><h2>The CODE AI set-up command</h2><p>Type it in the Terminal exactly (one line), then press Enter. It asks for your password once.</p><pre style="background:#0f172a;color:#e2e8f0;border-radius:10px;padding:12px;overflow:auto;font-size:14px">curl -sSL https://studio.blockml.codeai.ltd/pi/setup.sh | bash</pre><p class="small">It installs the Python libraries from Raspberry Pi OS, the CODE AI toolkit, three AI models and practice photos into <code>~/codeai</code>. Run it again any time: it only updates. At the end it runs <code>python3 -m codeai</code>, which checks everything; run that yourself whenever something does not work.</p></section>
<section><h2>No screen for every Pi?</h2><p>A Pi can be used from a laptop instead: in Raspberry Pi Imager's settings turn on <b>SSH</b>, then on the Pi turn on <b>Raspberry Pi Connect</b> (menu > Preferences) and open its desktop from the laptop's browser. The teacher needs a free Raspberry Pi ID for this; one per school is enough.</p></section>`,
    bug: {
      symptom: 'Thonny will not run the program: it says <b>SyntaxError</b> and marks the first print line.',
      hints: ['Look closely at the first print: what separates the text from <code>name</code>?'],
      answer: 'The 🐞 version leaves out the comma: <code>print("Nice to meet you," name)</code>. In Python, the things you print are separated by commas, like the gaps in a <b>join</b> block. Thonny marks the line where it got confused: look there and just before it.',
      change: ['print("Nice to meet you,", name)', 'print("Nice to meet you," name)'],
      run: { error: 'SyntaxError' },
    },
    challenges: ['Ask for two numbers and print their sum, difference and product.', 'Print how many CPU cores the Pi has: <code>import os</code> and <code>os.cpu_count()</code>.', 'Change the Pi\'s desktop picture to a photo of your team.'],
    fromBlocks: [['say [Hello!]', 'print("Hello!")', 'Text goes in quotes. Commas join several things, with a space between.'], ['ask [What is your name?] and wait', 'name = input("What is your name? ")', 'The answer goes straight into a variable you name.'], ['set [age v] to ((2030) - (year))', 'age = 2030 - year', 'The variable is on the left; = means "becomes".'], ['(answer) as a number', 'int(...)', 'input() always gives text; int() makes it a whole number for maths.']],
    home: [['hello-python', 'Hello, Python!'], ['name-card', 'Variables and Input: Name Card'], ['unit-converter', 'Numbers and Maths: Unit Converter']],
    words: [['print(...)', 'show something in the Shell'], ['name = ...', 'make a variable and put a value in it'], ['input("question")', 'ask, and get the typed answer as text'], ['int(...)', 'turn text like "2013" into the number 2013'], ['import', 'use a library of ready code']],
  },
  {
    slug: 'terminal', title: 'The Terminal: Talking to Linux', sessions: 1,
    objective: 'I can use the Linux terminal to move around, make files, run programs and check how my Pi is doing.',
    about: 'Behind the desktop, the Pi runs <b>Linux</b>, the same family of operating system that runs most of the internet\'s servers and every Android phone. The <b>terminal</b> lets you give it commands by typing. It is faster than clicking for many jobs, and it is the only way in when a Pi has no screen. Today\'s program is a health report for your Pi: temperature, free space and its address.',
    learn: ['Folders and paths: <code>pwd</code>, <code>ls</code>, <code>cd</code>, <code>mkdir</code>, <code>~</code> (home)', 'Running Python from the terminal: <code>python3 pi_report.py</code>', 'Administrator commands with <code>sudo</code>, installing with <code>apt</code>', 'Checking the Pi: temperature, disk space, IP address', 'If / elif / else in the right order'],
    applied: 'People who look after servers, robots and satellites use the terminal every day: most of them have no screen at all.',
    realLife: 'When an app or website is down, engineers log in to its servers with a terminal to find out why.',
    funFact: 'Linux was started in 1991 by Linus Torvalds, a 21-year-old student in Finland, as a hobby.',
    kit: [PI_KIT],
    wiring: [],
    code: `# A health report for your Raspberry Pi
import shutil
import socket
from gpiozero import CPUTemperature

def my_address():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))   # sends nothing: it only picks the network
        return s.getsockname()[0]
    except OSError:
        return "no network"
    finally:
        s.close()

temp = CPUTemperature().temperature
disk = shutil.disk_usage("/")

print("Name:      ", socket.gethostname())
print("Address:   ", my_address())
print("CPU temp:  ", round(temp, 1), "°C")
print("Card space:", round(disk.free / 1e9, 1), "GB free of", round(disk.total / 1e9, 1), "GB")

if temp > 80:
    print("Too hot! The Pi slows itself down at about 80 °C: give it air, a heatsink or a fan.")
elif temp > 70:
    print("Warm. A heatsink or a fan helps when the camera and AI run.")
else:
    print("Cool and happy.")
`,
    runs: [
      { setup: 'cpu_temp(48.3)', expect: [/CPU temp:   48\.3 °C\n/, /Card space: [\d.]+ GB free of [\d.]+ GB\n/, /Cool and happy\.\n/] },
      { setup: 'cpu_temp(83)', expect: [/Too hot!/] },
      { setup: 'cpu_temp(74)', expect: [/Warm\./] },
    ],
    plan: [{ title: 'Steps', say: 'Everything you click on the desktop, you can also type.', steps: [
      'Open the Terminal. Try each command in the table below and say what it did.',
      'Make a folder for this lesson: <code>mkdir ~/codeai/projects/terminal</code>, then <code>cd</code> into it.',
      'Type the program with <code>nano pi_report.py</code> (save: Ctrl+O, Enter; leave: Ctrl+X), or in Thonny. Run it: <code>python3 pi_report.py</code>.',
      'Check the temperature another way: <code>vcgencmd measure_temp</code>. Do both agree?',
      'Make the Pi work hard for a minute (run the program in a loop, or open five browser tabs) and run the report again. How much warmer?',
      'Open the 🐞 version. Test it with a hot Pi in mind: what does it say at 85 °C?',
    ] }],
    extraSections: `<section><h2>Terminal commands to try</h2><table><tr><th>Type</th><th>It does</th></tr>
<tr><td><code>pwd</code></td><td>Where am I? (print working directory)</td></tr>
<tr><td><code>ls</code> &nbsp; <code>ls -l</code></td><td>List the files here (with sizes and dates)</td></tr>
<tr><td><code>cd codeai</code> &nbsp; <code>cd ..</code> &nbsp; <code>cd ~</code></td><td>Go into a folder, up one folder, home</td></tr>
<tr><td><code>mkdir test</code></td><td>Make a folder</td></tr>
<tr><td><code>nano notes.txt</code></td><td>Edit a text file (Ctrl+O saves, Ctrl+X leaves)</td></tr>
<tr><td><code>python3 hello.py</code></td><td>Run a Python program</td></tr>
<tr><td><code>hostname -I</code></td><td>The Pi's address on the network</td></tr>
<tr><td><code>df -h</code> &nbsp; <code>free -h</code></td><td>Free space on the card, free memory</td></tr>
<tr><td><code>sudo apt update</code></td><td>As the administrator: fetch the list of new software</td></tr>
<tr><td><code>sudo shutdown now</code></td><td>Switch off safely</td></tr></table>
<p class="small">The up-arrow key brings back the last command. The Tab key completes a file name. Ctrl+C stops a program.</p></section>`,
    bug: {
      symptom: 'With the Pi at 85 °C the report says only "Warm" instead of "Too hot".',
      hints: ['Read the if and elif tests in order. At 85, which test is true first?', 'Python stops at the first true test in an if / elif chain.'],
      answer: 'The 🐞 version asks <code>temp &gt; 70</code> first. 85 is above 70, so it prints "Warm" and never reaches the <code>temp &gt; 80</code> test. In an if / elif chain, put the strictest test first.',
      change: ['if temp > 80:\n    print("Too hot! The Pi slows itself down at about 80 °C: give it air, a heatsink or a fan.")\nelif temp > 70:\n    print("Warm. A heatsink or a fan helps when the camera and AI run.")', 'if temp > 70:\n    print("Warm. A heatsink or a fan helps when the camera and AI run.")\nelif temp > 80:\n    print("Too hot! The Pi slows itself down at about 80 °C: give it air, a heatsink or a fan.")'],
      run: { setup: 'cpu_temp(85)', expect: [/Warm\./], notExpect: [/Too hot/] },
    },
    challenges: ['Add how long the Pi has been on: read the first number in <code>/proc/uptime</code> (seconds).', 'Add the free memory: <code>import os</code>, <code>os.sysconf("SC_AVPHYS_PAGES") * os.sysconf("SC_PAGE_SIZE")</code>.', 'Make the report run every time you open a terminal: add <code>python3 ~/codeai/projects/terminal/pi_report.py</code> to the end of the file <code>~/.bashrc</code>.'],
    words: [['CPUTemperature()', 'the processor\'s temperature (gpiozero)'], ['shutil.disk_usage("/")', 'total, used and free bytes on the card'], ['1e9', '1 000 000 000 (a billion bytes = 1 GB)'], ['if / elif / else', 'the first true test wins']],
  },
  {
    slug: 'files-and-logs', title: 'Files and Logs: The Pi Remembers', sessions: 1,
    objective: 'I can save readings with the time into a CSV file, add to it every run, and read it back to find the lowest, highest and average.',
    about: 'A device that only prints forgets everything when it switches off. A <b>log file</b> remembers. Today the Pi writes its own temperature into a CSV file every 5 seconds, with the time, and then reads the file back. A CSV file is a table saved as text: one row per line, commas between the columns. Spreadsheets open it, and so does Python. Every smart device in Module 4 keeps a log like this.',
    learn: ['Opening a file to <b>add</b> (<code>"a"</code>) or to <b>replace</b> (<code>"w"</code>)', 'Writing rows with <code>csv.writer</code>, reading them with <code>csv.DictReader</code>', 'The time now: <code>datetime.now().strftime(...)</code>', '<code>f.flush()</code>: save now, in case the power goes off', 'Paths with <code>pathlib.Path</code>'],
    applied: 'Every aeroplane has a flight recorder: a log of hundreds of readings every second that survives a crash.',
    realLife: 'Your phone keeps logs of battery level and app crashes, which engineers use to fix problems.',
    funFact: 'The word "log" comes from ships: sailors threw a wooden log on a rope overboard to measure speed, and wrote it in the "log book".',
    kit: [PI_KIT],
    wiring: [],
    code: `# Log the CPU temperature to a CSV file, then read it all back
import csv
import time
from datetime import datetime
from pathlib import Path
from gpiozero import CPUTemperature

cpu = CPUTemperature()
log = Path("cpu-log.csv")
new_file = not log.exists()

with open(log, "a", newline="") as f:     # "a": add to the end of the file
    writer = csv.writer(f)
    if new_file:
        writer.writerow(["time", "cpu_c"])
    for i in range(10):
        now = datetime.now().strftime("%H:%M:%S")
        temp = round(cpu.temperature, 1)
        writer.writerow([now, temp])
        f.flush()                          # save now, in case the power goes off
        print(now, temp, "°C")
        time.sleep(5)

with open(log, newline="") as f:
    rows = list(csv.DictReader(f))
temps = [float(row["cpu_c"]) for row in rows]
print(len(rows), "readings in", log)
print("Lowest", min(temps), " Highest", max(temps), " Average", round(sum(temps) / len(temps), 1))
`,
    runs: [
      { setup: 'cpu_temp(45)', driver: 'wait(23)\ncpu_temp(55)', speed: 20, expect: [/10 readings in cpu-log\.csv\n/, /Lowest 45\.0 {2}Highest 55\.0 {2}Average \d+\.\d\n/] },
      { setup: 'cpu_temp(50)', speed: 50, files: { 'cpu-log.csv': 'time,cpu_c\n09:00:00,44.0\n09:00:05,46.0\n' }, expect: [/12 readings in cpu-log\.csv\n/, /Lowest 44\.0 {2}Highest 50\.0/] },
    ],
    plan: [{ title: 'Steps', say: 'A device that remembers can tell you what happened while you were away.', steps: [
      'Run the program. Open <code>cpu-log.csv</code> in the file manager or with <code>cat cpu-log.csv</code> in the Terminal.',
      'Run it again. How many readings now? Why did the header row not appear twice?',
      'Change <code>range(10)</code> and <code>time.sleep(5)</code> to log for 5 minutes, one reading every 10 seconds. Open a video in the browser meanwhile: does the temperature show it?',
      'Open the log in the Python Lab on a laptop (or with pandas on the Pi) and draw a line chart.',
      'Open the 🐞 version and run it twice. What happened to the first run\'s readings?',
    ] }],
    bug: {
      symptom: 'The second time you run it, the program stops with <b>KeyError: \'cpu_c\'</b>, and the readings from the first run are gone.',
      hints: ['Which letter does the 🐞 version open the log file with?', 'When the file already exists, is the header row written?'],
      answer: 'The 🐞 version opens the file with <code>"w"</code>, which empties it. Because the file existed, <code>new_file</code> is False and no header row is written, so the first data row becomes the header and there is no <code>cpu_c</code> column. Use <code>"a"</code> to add to a log; <code>"w"</code> only for a brand-new file.',
      change: ['with open(log, "a", newline="") as f:     # "a": add to the end of the file', 'with open(log, "w", newline="") as f:     # "a": add to the end of the file'],
      run: { setup: 'cpu_temp(50)', speed: 50, files: { 'cpu-log.csv': 'time,cpu_c\n09:00:00,44.0\n' }, error: 'KeyError' },
    },
    challenges: ['Add the date to every row, and start a new file each day: <code>datetime.now().strftime("cpu-%Y-%m-%d.csv")</code>.', 'Print a warning line in the log when the temperature goes above 70 °C.', 'Log only when the temperature changes by 0.5 °C or more, so the file stays small.'],
    words: [['open(name, "a")', 'add to the end of a file'], ['open(name, "w")', 'empty the file, then write'], ['csv.writer(f).writerow([...])', 'write one row'], ['csv.DictReader(f)', 'read rows as {column: value}'], ['datetime.now().strftime("%H:%M:%S")', 'the time as text, like 14:05:09']],
  },
];

// ---- Module 2: GPIO with gpiozero ----------------------------------------------------------
export const GPIO = [
  {
    slug: 'blink', title: 'Blink: Your First GPIO Pin', sessions: 2,
    objective: 'I can wire an LED to a GPIO pin safely and blink it from Python with a for loop that I control with input.',
    about: 'The 40 pins along the edge of the Pi are its <b>GPIO</b> (general purpose input/output) header. Like the Arduino\'s pins, a program can switch them on (3.3 V) or off (0 V). In Python on the Pi, the <b>gpiozero</b> library makes each part an object: <code>led = LED(17)</code>, then <code>led.on()</code>. Careful: pins have two numbers, the GPIO number (17) and the position on the header (pin 11). gpiozero uses the <b>GPIO number</b>.',
    learn: ['GPIO numbers vs physical pin positions (GPIO 17 is pin 11)', 'Why the Pi\'s pins are 3.3 V, and why that matters', 'An LED with a resistor, from a pin to GND', '<code>from gpiozero import LED</code>, <code>.on()</code>, <code>.off()</code>, <code>.blink()</code>', 'A loop with <code>for</code> and <code>sleep</code>'],
    applied: 'Every status light on a router, a washing machine or a car dashboard is switched by a pin on a chip, like this.',
    realLife: 'The light on a phone charger or a smoke alarm blinks to say "I am working".',
    funFact: 'The Pi 5\'s processor can switch a pin on and off millions of times a second; Python manages a few hundred thousand.',
    kit: [PI_KIT, BREADBOARD, 'Red LED and a 220 Ω or 330 Ω resistor'],
    wiring: [['Red LED', 'long leg (+) through the 220 Ω resistor to', gpio(17)], ['Red LED', 'short leg (−)', GND]],
    safety: GPIO_SAFETY,
    code: `# Blink an LED on GPIO 17 (pin 11 on the header)
from gpiozero import LED
from time import sleep

led = LED(17)          # the GPIO number, not the pin position

for i in range(10):
    led.on()
    print("on")
    sleep(0.5)
    led.off()
    print("off")
    sleep(0.5)
print("Done: 10 blinks")
`,
    runs: [{ setup: 'watch(17)', speed: 10, expect: [/PIN 17: 0( 1 0){10}\n/, /Done: 10 blinks\n/] }],
    plan: [{ title: 'Part 1: Blink', say: 'Same idea as the Arduino\'s first LED, now in Python on a Linux computer.', steps: [
      'Pi switched off. Find GPIO 17 (pin 11) and a GND pin on the header picture. Wire the LED and resistor.',
      'Ask your partner to check the wiring. Then switch on.',
      'Type and run the program. Count the blinks.',
      'Make it blink faster, then slower. What is the fastest blink you can still see?',
      'Replace the loop with one line: <code>led.blink(on_time=0.2, off_time=0.8)</code> and then <code>input("Press Enter to stop")</code>. Why is the <code>input</code> needed?',
      'Open the 🐞 version. The program runs, but nothing lights up: why?',
    ] }, { title: 'Part 2: You decide how many', say: 'A program that asks before it acts.', steps: [
      'Open <code>blink_count.py</code> (below). Before you run it, predict: what will it ask, and what will the LED do?',
      'Run it with 5 blinks of 0.3 seconds, then 2 blinks of 1 second.',
      'Find the <b>repeat</b> block in it: which line is it, and which lines are inside? How does Python show "inside"?',
      'Move <code>print("Blink", ...)</code> out of the loop (no spaces in front). Run. What changed, and why?',
      'Make it blink faster and faster: after each blink, make <code>speed</code> a little smaller (<code>speed = speed * 0.8</code>).',
    ] }],
    extraPrograms: [{ file: 'blink_count.py', title: 'Part 2 program: blink_count.py', about: 'The same LED, but the person decides how many blinks and how fast: <code>input()</code> and variables from the first lesson, inside a <code>for</code> loop.', code: `# How many blinks, and how fast? You decide.
from gpiozero import LED
from time import sleep

led = LED(17)
times = int(input("How many blinks? "))
speed = float(input("Seconds on (for example 0.3)? "))

for i in range(times):
    led.on()
    sleep(speed)
    led.off()
    sleep(speed)
    print("Blink", i + 1, "of", times)
print("Done!")
`, runs: [{ setup: 'watch(17)', speed: 10, inputs: ['3', '0.2'], expect: [/Blink 1 of 3\nBlink 2 of 3\nBlink 3 of 3\nDone!\n/, /PIN 17: 0( 1 0){3}\n/] }] }],
    extraSections: `<section><h2>Two numbers for every pin</h2><p>Look at the header with the Pi's USB ports facing down. <b>Pin 1</b> (3.3 V) is the top-left pin, next to the corner. Odd numbers run down the left column, even numbers down the right. GPIO numbers are the processor's names for the pins and jump around: GPIO 17 is pin 11, GPIO 27 is pin 13, GPIO 22 is pin 15. In the Terminal, <code>pinout</code> draws the header for your Pi.</p></section>`,
    bug: {
      symptom: 'The program runs and prints on / off ten times, but the LED never lights.',
      hints: ['Which number does the 🐞 version give to <code>LED(...)</code>?', 'The LED is on pin 11 of the header. Is 11 a pin position or a GPIO number?'],
      answer: 'The 🐞 version says <code>LED(11)</code>: the pin <i>position</i>. gpiozero takes GPIO numbers, so it switched GPIO 11 (which is pin 23) on and off instead. The LED on pin 11 is GPIO 17: <code>LED(17)</code>. You can also write <code>LED("BOARD11")</code> to use positions.',
      change: ['led = LED(17)          # the GPIO number', 'led = LED(11)          # the GPIO number'],
      run: { setup: 'watch(17)', speed: 10, expect: [/PIN 17: 0\n/, /Done: 10 blinks/] },
    },
    challenges: ['Blink SOS in Morse code: three short, three long, three short.', 'Add a second LED on GPIO 27 (pin 13) and make them blink in turn, like a railway crossing.', 'Ask with <code>input()</code> how many blinks, then blink that many.'],
    fromBlocks: [['when green flag clicked', 'Run (in Thonny)', 'A Python program runs from the top line to the bottom.'], ['repeat (10)', 'for i in range(10):', 'The lines inside are pushed in by 4 spaces, like blocks inside the C shape.'], ['wait (0.5) seconds', 'sleep(0.5)', 'From the time library: from time import sleep.'], ['digital write pin (13) to (HIGH)', 'led.on()', 'gpiozero makes the LED an object with its own commands.']],
    home: [['times-tables', 'Loops: Times Tables and Totals']],
    words: [['LED(17)', 'an LED on GPIO 17'], ['led.on() / led.off()', 'switch it'], ['for i in range(10):', 'repeat 10 times; i counts 0, 1, 2 … 9'], ['sleep(0.5)', 'wait half a second'], ['float(...)', 'turn text like "0.3" into a number with a decimal point']],
  },
  {
    slug: 'button', title: 'Buttons: Forever, If and Events', sessions: 2,
    objective: 'I can read a button with while True and if/else, and then make the program react to it with an event.',
    about: 'A button is an <b>input</b>. Wire it from a GPIO pin to GND: gpiozero turns on the Pi\'s built-in <b>pull-up</b> resistor, so the pin reads 1 when the button is up and 0 when it is pressed. Instead of asking "is it pressed?" again and again, you can give the button a function to call <b>when it is pressed</b>: an <b>event</b>. Your program can do other things meanwhile.',
    learn: ['A button from a GPIO pin to GND, with the built-in pull-up', 'Polling (<code>if button.is_pressed</code>) vs events (<code>button.when_pressed = ...</code>)', 'Giving a function <b>without</b> brackets', '<code>global</code> to change a variable inside a function', '<code>pause()</code>: wait for events forever'],
    applied: 'Lift buttons, keyboard keys and game controllers all send events: the computer does something only when you press.',
    realLife: 'A doorbell is an event: nothing happens until someone presses it, then it rings.',
    funFact: 'A mechanical button "bounces": its metal contacts touch and part several times in a few thousandths of a second. gpiozero can ignore the bounces with <code>bounce_time</code>.',
    kit: [PI_KIT, BREADBOARD, 'Push button', 'Red LED and a 220 Ω resistor'],
    wiring: [['Push button', 'one leg', gpio(26)], ['Push button', 'the other leg (diagonally opposite)', 'GND (pin 39, next to pin 37)'], ['Red LED', '+ through 220 Ω', gpio(17)], ['Red LED', '−', GND]],
    safety: GPIO_SAFETY,
    code: `# A button on GPIO 26 (pin 37) switches the LED on GPIO 17 (pin 11)
from gpiozero import LED, Button
from signal import pause

led = LED(17)
button = Button(26)      # the other leg goes to GND: pressed = 0 V
presses = 0

def pressed():
    global presses
    presses = presses + 1
    led.toggle()
    print("Press number", presses, "- the LED is", "on" if led.is_lit else "off")

button.when_pressed = pressed      # no brackets: "call this later"
print("Press the button. (Stop: Ctrl+C, or Stop in Thonny)")
pause()
`,
    runs: [{ setup: 'watch(17)', driver: 'wait(0.3)\nfor i in range(3):\n    press(26); wait(0.1); release(26); wait(0.1)\nend()', expect: [/Press the button\./, /Press number 1 - the LED is on\n/, /Press number 2 - the LED is off\n/, /Press number 3 - the LED is on\n/, /PIN 17: 0 1 0 1( 0)?\n/] }],
    plan: [{ title: 'Part 1: Forever and if, in Python', say: 'The forever and if-else blocks you know, typed.', steps: [
      'Wire the button and the LED (Pi off). Open <code>button_poll.py</code> (below) and run it. Hold the button down, then let go.',
      'Find <b>forever</b> and <b>if-else</b> in it. Where does each one end? (Look at the spaces in front of each line.)',
      'It prints "pressed" again and again while you hold the button. Why? Count how many times it prints in one second.',
      'Swap it round: the LED is on until you press. Then make the LED blink while the button is held.',
    ] }, { title: 'Part 2: Events', say: 'Programs that wait for something to happen.', steps: [
      'Run the main program (<code>button.py</code>) and press a few times. How is it different from Part 1?',
      'Press very quickly several times. Does the count ever jump by 2? Add <code>bounce_time=0.05</code> to <code>Button(26, ...)</code>.',
      'Add <code>button.when_released</code> with a function that prints how long the button was held (<code>button.held_time</code> or time it yourself).',
      'Open the 🐞 version. Read what it prints before you touch anything.',
    ] }],
    bug: {
      symptom: 'Before you touch anything it says "Press number 1 - the LED is on" and the LED lights. After that, the button does nothing.',
      hints: ['Compare the line <code>button.when_pressed = ...</code> in the two versions.', 'What do brackets after a function name do?'],
      answer: 'The 🐞 version says <code>button.when_pressed = pressed()</code>. The brackets <b>call</b> the function straight away (so it runs once at the start), and its result, <code>None</code>, becomes the event. Give the function itself, without brackets: <code>button.when_pressed = pressed</code>.',
      change: ['button.when_pressed = pressed      # no brackets', 'button.when_pressed = pressed()    # no brackets'],
      run: { setup: 'watch(17)', driver: 'wait(0.3)\npress(26); wait(0.1); release(26); wait(0.1)\nend()', expect: [/Press number 1 - the LED is on\nPress the button/], notExpect: [/Press number 2/] },
    },
    extraPrograms: [{ file: 'button_poll.py', title: 'Part 1 program: button_poll.py', about: 'A <b>forever</b> loop with an <b>if-else</b> inside, in Python: <code>while True:</code> and <code>if ... else:</code>. It checks the button ten times a second.', code: `# Part 1: forever + if/else, in Python
from gpiozero import LED, Button
from time import sleep

led = LED(17)
button = Button(26)

while True:                 # forever
    if button.is_pressed:   # if <button pressed?> then
        led.on()
        print("pressed")
    else:
        led.off()
    sleep(0.1)
`, runs: [{ setup: 'watch(17)', driver: 'wait(0.3)\npress(26); wait(0.35); release(26); wait(0.3)\nend()', expect: [/pressed\npressed\n/, /PIN 17: 0 1 0\n/] }] }],
    fromBlocks: [['forever', 'while True:', 'Everything pushed in below it repeats for ever. Stop it with Stop or Ctrl+C.'], ['if <> then … else', 'if button.is_pressed: … else:', 'A colon at the end, and the lines inside pushed in by 4 spaces.'], ['when this sprite clicked (a hat block)', 'button.when_pressed = pressed', 'An event: the function runs each time it happens.'], ['change [presses v] by (1)', 'presses = presses + 1', 'Take the old value, add one, keep the new value.']],
    home: [['river-watch', 'Decisions: River Watch'], ['guess-the-number', 'While Loops: Guess the Number']],
    challenges: ['A reaction game: the LED comes on after a random wait (<code>random.uniform(2, 5)</code>); print how fast the button was pressed.', 'Hold for 2 seconds to switch the LED off: <code>Button(26, hold_time=2)</code> and <code>when_held</code>.', 'Two buttons: one makes the LED blink faster, the other slower.'],
    words: [['Button(26)', 'a button from GPIO 26 to GND'], ['button.is_pressed', 'True while it is held down'], ['button.when_pressed = f', 'call f each time it is pressed'], ['global presses', 'change the variable outside the function'], ['pause()', 'keep the program alive, waiting for events']],
  },
  {
    slug: 'morse-messenger', title: 'Morse Code Messenger: Your Own Functions', sessions: 2,
    objective: 'I can split a program into my own functions with def, like My Blocks, and use them to send any message in Morse code.',
    about: 'In Morse code every letter is a pattern of short and long signals: <b>S</b> is dot dot dot, <b>O</b> is dash dash dash. Ships, soldiers and radio amateurs used it to send messages with a lamp or a beep. Today the Pi sends any message you type, with an LED and a buzzer. The program is built from small <b>functions</b> you write with <code>def</code>: <code>dot()</code>, <code>dash()</code>, <code>send_letter()</code>. They are the My Blocks of Python: give a job a name once, then use it as often as you like.',
    learn: ['<code>def</code>: make your own function, like a My Block', 'A function with an input (a <b>parameter</b>): <code>def signal(seconds):</code>', 'Calling a function: its name with brackets, <code>dot()</code>', 'A table of codes: <code>MORSE["S"]</code> gives <code>"..."</code>', 'Going through text letter by letter with <code>for letter in message:</code>'],
    applied: 'Every big program is made of small functions with clear names: a phone has thousands, each doing one job.',
    realLife: 'SOS (... --- ...) is still the international call for help, and some aircraft beacons still send their name in Morse.',
    funFact: 'Samuel Morse sent the first long-distance telegraph message in 1844: "What hath God wrought". India\'s telegraph service sent its last telegram in 2013.',
    kit: [PI_KIT, BREADBOARD, 'Red LED and a 220 Ω resistor', 'Active buzzer (it beeps by itself when powered)'],
    wiring: [['Red LED', '+ through 220 Ω', gpio(17)], ['Red LED', '−', GND], ['Active buzzer', '+', gpio(18)], ['Active buzzer', '−', GND]],
    safety: GPIO_SAFETY,
    code: `# Morse Code Messenger: an LED and a buzzer send your message
from gpiozero import LED, Buzzer
from time import sleep

led = LED(17)
buzzer = Buzzer(18)
UNIT = 0.2          # one dot lasts 0.2 seconds; everything else is measured in dots

MORSE = {"A": ".-", "B": "-...", "C": "-.-.", "D": "-..", "E": ".", "F": "..-.",
         "G": "--.", "H": "....", "I": "..", "J": ".---", "K": "-.-", "L": ".-..",
         "M": "--", "N": "-.", "O": "---", "P": ".--.", "Q": "--.-", "R": ".-.",
         "S": "...", "T": "-", "U": "..-", "V": "...-", "W": ".--", "X": "-..-",
         "Y": "-.--", "Z": "--.."}

def signal(seconds):
    led.on()
    buzzer.on()
    sleep(seconds)
    led.off()
    buzzer.off()
    sleep(UNIT)     # a short gap after every dot or dash

def dot():
    signal(UNIT)
    print(".", end="")

def dash():
    signal(3 * UNIT)
    print("-", end="")

def send_letter(letter):
    for mark in MORSE[letter]:
        if mark == ".":
            dot()
        else:
            dash()
    sleep(2 * UNIT)     # letters are 3 dots apart (1 is already waited)
    print(" ", end="")

message = input("Message to send: ").upper()
for letter in message:
    if letter == " ":
        sleep(4 * UNIT)     # words are 7 dots apart
        print("/ ", end="")
    elif letter in MORSE:
        send_letter(letter)
print()
print("Sent:", message)
`,
    runs: [{ setup: 'watch(17)', speed: 20, inputs: ['sos'], expect: [/Message to send: sos\n\.\.\. --- \.\.\. \nSent: SOS\n/, /PIN 17: 0( 1 0){9}\n/] }, { speed: 20, inputs: ['Hi Ma'], expect: [/\.\.\.\. \.\. \/ -- \.- \nSent: HI MA\n/] }],
    plan: [{ title: 'Part 1: Send SOS', say: 'A program made of named jobs.', steps: [
      'Wire the LED and the buzzer (Pi off). Run the program and send <code>sos</code>. Watch and listen.',
      'Find the four functions (each starts with <code>def</code>). Say in your own words what each one does.',
      'Which function does <code>dash()</code> use? Which does <code>send_letter()</code> use? Draw arrows between them on paper.',
      'Change <code>UNIT</code> to 0.1. How many lines did you change to make the whole message faster? That is why it is a variable.',
      'Open the 🐞 version and send SOS. Listen carefully: what is missing?',
    ] }, { title: 'Part 2: Your own functions', say: 'Name a job once, use it everywhere.', steps: [
      'Add the digits to <code>MORSE</code>: 1 is <code>".----"</code>, 2 is <code>"..---"</code> … 0 is <code>"-----"</code>. Send your class and section.',
      'Write <code>def flash(times):</code> that blinks the LED quickly <code>times</code> times. Call <code>flash(3)</code> before every message, as a "get ready" signal.',
      'Write <code>def send_word(word):</code> and use it, so that the main part of the program is only three lines long.',
      'Swap messages with another pair: they send, you write the dots and dashes down and decode them with the table.',
    ] }],
    bug: {
      symptom: 'You send SOS, but only the three long signals flash. The Shell shows <code> ---  </code>: the dots are missing, and there is no error.',
      hints: ['Look at the line in <code>send_letter</code> that should send a dot.', 'Compare <code>dot()</code> and <code>dash()</code> in that function. What is different?'],
      answer: 'The 🐞 version says <code>dot</code> without brackets. A function name on its own only <b>names</b> the function; the brackets <b>run</b> it. So every dot is skipped silently. In the Button lesson the opposite mistake ran a function too early: brackets mean "do it now".',
      change: ['            dot()\n', '            dot\n'],
      run: { setup: 'watch(17)', speed: 20, inputs: ['sos'], expect: [/Message to send: sos\n ---  \nSent: SOS\n/, /PIN 17: 0( 1 0){3}\n/] },
    },
    challenges: ['A Morse <b>reader</b>: hold a button for a dash, tap it for a dot, and print the letters (use <code>button.held_time</code> or time it yourself).', 'Send the message twice as loud and bright: a second LED on GPIO 27 that flashes with the first.', 'A light-house: your town\'s name in Morse, repeated for ever with a 3-second pause.'],
    fromBlocks: [['define [dot] (a My Block)', 'def dot():', 'The lines inside the function are pushed in by 4 spaces.'], ['dot (using the My Block)', 'dot()', 'The brackets run it. Without them nothing happens.'], ['define [signal (seconds)] with an input', 'def signal(seconds):', 'seconds is the input; inside the function it is a variable.'], ['for each letter of (answer)', 'for letter in message:', 'A for loop can go through text, one letter at a time.']],
    home: [['robot-grid', 'Functions: Robot on a Grid'], ['secret-code', 'Strings: Secret Code']],
    words: [['def name():', 'make a function (a My Block)'], ['name()', 'run the function'], ['def signal(seconds):', 'a function with an input'], ['MORSE["S"]', 'look up "S" in the table'], ['.upper()', 'the text in capital letters'], ['print(".", end="")', 'print without going to a new line']],
  },
  {
    slug: 'traffic-lights', title: 'Traffic Lights with a Crossing Button', sessions: 1,
    objective: 'I can control a set of lights in a timed sequence and make a button start it.',
    about: 'A pedestrian crossing is a small <b>state machine</b>: green for cars until someone presses the button, then amber, then red while people walk, then green again. gpiozero has a <code>TrafficLights</code> object for three LEDs. <code>button.wait_for_press()</code> stops the program until the button is pressed. A beeping buzzer during "walk" helps people who cannot see the light.',
    learn: ['<code>TrafficLights(red=, amber=, green=)</code>: three LEDs as one object', '<code>button.wait_for_press()</code>: wait right here for a press', 'A sequence of states with timing', 'An active buzzer: <code>Buzzer</code> and <code>beep(n=...)</code>', 'Designing for everyone (sound for people who cannot see the light)'],
    applied: 'Real crossings run on small controllers with the same sequence, plus safety checks that two greens are never on together.',
    realLife: 'Many crossings in Indian cities have a countdown and a beeper for people with poor sight.',
    funFact: 'The first electric traffic light was put up in Cleveland, USA, in 1914; it had only red and green.',
    kit: [PI_KIT, BREADBOARD, 'Red, amber (yellow) and green LEDs + 3 × 220 Ω', 'Push button', 'Active buzzer (it beeps by itself when powered)'],
    wiring: [['Red LED', '+ through 220 Ω', gpio(17)], ['Amber LED', '+ through 220 Ω', gpio(27)], ['Green LED', '+ through 220 Ω', gpio(22)], ['All LEDs', '−', GND], ['Push button', 'one leg / other leg', `${gpio(26)} / GND`], ['Active buzzer', '+ / −', `${gpio(18)} / GND`]],
    safety: GPIO_SAFETY,
    code: `# Traffic lights with a crossing button
from gpiozero import TrafficLights, Button, Buzzer
from time import sleep

lights = TrafficLights(red=17, amber=27, green=22)
button = Button(26)
buzzer = Buzzer(18)

while True:
    lights.green.on()
    print("Cars: GO. Waiting for someone to press the button...")
    button.wait_for_press()
    print("Button pressed: the cars must stop")
    sleep(1)
    lights.green.off()
    lights.amber.on()
    sleep(2)
    lights.amber.off()
    lights.red.on()
    print("Walk now!")
    buzzer.beep(on_time=0.1, off_time=0.4, n=10)   # for people who cannot see the light
    sleep(5)
    lights.red.off()
`,
    runs: [{ setup: 'watch(17, 27, 22)', speed: 5, driver: 'wait(1)\npress(26); wait(0.3); release(26)\nwait(11)\nend()', expect: [/Button pressed: the cars must stop\n/, /Walk now!\n/, /PIN 17: 0 1 0\n/, /PIN 27: 0 1 0\n/, /PIN 22: 0 1 0 1\n/] }],
    plan: [{ title: 'Steps', say: 'A sequence that waits for people.', steps: [
      'Wire the three LEDs, the button and the buzzer (Pi off). Run it and press the button.',
      'Draw the sequence as a state diagram: boxes for the states, arrows for what moves it on.',
      'Press the button while the lights are red. What happens? Is that what a real crossing should do?',
      'Make "walk" last longer for a school crossing, and add a flashing amber at the end (<code>lights.amber.blink(0.3, 0.3)</code>).',
      'Open the 🐞 version. Watch the lights carefully during "walk".',
    ] }],
    bug: {
      symptom: 'During "walk", the amber light stays on together with the red, and it never goes off.',
      hints: ['Follow the amber LED through the sequence: where is it switched on, and where off?'],
      answer: 'The 🐞 version leaves out <code>lights.amber.off()</code>, so amber is switched on and never off. Every <code>on()</code> in a sequence needs its <code>off()</code>. (<code>lights.off()</code> switches all three off at once.)',
      change: ['    lights.amber.off()\n', ''],
      run: { setup: 'watch(17, 27, 22)', speed: 5, driver: 'wait(1)\npress(26); wait(0.3); release(26)\nwait(11)\nend()', expect: [/Walk now!/, /PIN 27: 0 1\n/] },
    },
    challenges: ['Count down the last 3 seconds of "walk" with fast beeps.', 'Make the button do nothing for 10 seconds after a crossing, so cars always get some green.', 'Use <code>lights.value = (1, 0, 0)</code> to set all three at once. Rewrite the sequence that way.'],
    words: [['TrafficLights(red=, amber=, green=)', 'three LEDs as one object'], ['button.wait_for_press()', 'wait here until pressed'], ['Buzzer(18).beep(on_time, off_time, n)', 'beep n times in the background'], ['state', 'what the system is doing now (green, amber, red)']],
  },
  {
    slug: 'pwm-colour', title: 'Brightness and Colour: PWM', sessions: 1,
    objective: 'I can set an LED\'s brightness between 0 and 1 and mix colours with an RGB LED.',
    about: 'A pin is only on or off. To dim an LED, switch it on and off very fast: on half the time looks half as bright. That is <b>PWM</b> (pulse width modulation), the same trick as <code>analogWrite</code> on the Arduino. gpiozero\'s <code>PWMLED</code> takes a <b>value from 0 to 1</b> (not 0 to 255). An <b>RGB LED</b> has a red, a green and a blue LED inside; mixing their brightness makes any colour.',
    learn: ['PWM: fast on/off makes "in-between" brightness', '<code>PWMLED</code> value 0.0 to 1.0, and <code>.pulse()</code>', '<code>RGBLED</code> and colours as <code>(red, green, blue)</code>', 'Mixing light: red + green = yellow', 'A dictionary of named colours'],
    applied: 'Phone and laptop screens dim their backlight with PWM; street lights and stage lights mix colours from red, green and blue LEDs.',
    realLife: 'Every pixel on your phone screen is a tiny red, green and blue light mixed like this.',
    funFact: 'Your eyes have three kinds of colour sensors (for red, green and blue light). That is why three colours are enough to fool them into seeing millions.',
    kit: [PI_KIT, BREADBOARD, 'Red LED + 220 Ω', 'RGB LED (common cathode, 4 legs) + 3 × 220 Ω'],
    wiring: [['Red LED', '+ through 220 Ω', gpio(17)], ['RGB LED', 'red leg through 220 Ω', gpio(13)], ['RGB LED', 'green leg through 220 Ω', gpio(19)], ['RGB LED', 'blue leg through 220 Ω', gpio(6)], ['RGB LED', 'longest leg (common cathode)', GND], ['Red LED', '−', GND]],
    safety: GPIO_SAFETY,
    code: `# Brightness (PWM) and colour mixing
from gpiozero import PWMLED, RGBLED
from time import sleep

lamp = PWMLED(17)
colour = RGBLED(red=13, green=19, blue=6)

print("Fade up")
for step in range(11):
    lamp.value = step / 10        # 0 = off, 1 = full brightness
    print("brightness", lamp.value)
    sleep(0.2)
lamp.pulse()                      # now it breathes by itself, in the background

mixes = {"red": (1, 0, 0), "green": (0, 1, 0), "blue": (0, 0, 1),
         "yellow": (1, 1, 0), "purple": (1, 0, 1), "white": (1, 1, 1), "orange": (1, 0.3, 0)}
for name, rgb in mixes.items():
    colour.color = rgb
    print("Colour:", name, rgb)
    sleep(1)
colour.off()
`,
    runs: [{ setup: 'watch(17, 13)', speed: 10, expect: [/brightness 1\.0\n/, /Colour: orange \(1, 0\.3, 0\)\n/, /PIN 17: 0 0\.1 0\.2 0\.3 0\.4 0\.5 0\.6 0\.7 0\.8 0\.9 1/, /PIN 13: 0 1 0 1 0\n/] }],
    plan: [{ title: 'Steps', say: 'In between on and off.', steps: [
      'Wire the LED and the RGB LED (Pi off). Run the program.',
      'Is the step from 0.1 to 0.2 as big to your eye as the step from 0.8 to 0.9? Eyes notice changes in dim light more.',
      'Add your own colours to the dictionary: pink, sky blue, your school colour.',
      'Make a mood lamp: the colour slowly moves through the rainbow (change red, green and blue a little each step).',
      'Open the 🐞 version: it was written by someone who learned on the Arduino.',
    ] }],
    bug: {
      symptom: 'It prints "brightness 0.0" and then stops with <b>OutputDeviceBadValue: PWMLED value must be between 0 and 1</b>.',
      hints: ['What does the 🐞 version give to <code>lamp.value</code> at step 1?', 'On the Arduino, analogWrite takes 0–255. What does gpiozero take?'],
      answer: 'The 🐞 version sets <code>lamp.value = step * 25</code>, the Arduino way (0–255). gpiozero uses 0 to 1 for brightness, so 25 is refused. Use <code>step / 10</code>. To convert an Arduino number, divide by 255.',
      change: ['    lamp.value = step / 10        # 0 = off', '    lamp.value = step * 25        # 0 = off'],
      run: { speed: 10, expect: [/brightness 0\.0\n/], error: 'OutputDeviceBadValue' },
    },
    challenges: ['Ask for a colour name with <code>input()</code> and show it.', 'Make the RGB LED show the CPU temperature: blue when cool, green, then red when hot.', 'Use <code>colour.pulse(on_color=(1, 0, 1))</code> for a breathing purple.'],
    fromBlocks: [['set [brightness v] effect to (50)', 'lamp.value = 0.5', 'Python uses 0.0 to 1.0 where blocks often use 0 to 100 or 0 to 255.'], ['repeat (11) with a counter', 'for step in range(11):', 'step counts 0, 1, 2 … 10; step / 10 turns it into 0.0 … 1.0.']],
    words: [['PWMLED(17)', 'an LED you can dim'], ['lamp.value = 0.5', 'half brightness (0 to 1)'], ['RGBLED(red=, green=, blue=)', 'a colour LED'], ['colour.color = (1, 1, 0)', 'red + green = yellow'], ['dict.items()', 'each name and value in a dictionary']],
  },
  {
    slug: 'buzzer-music', title: 'Music with a Buzzer', sessions: 1,
    objective: 'I can play notes and tunes on a passive buzzer, and use lists of (note, beats) to write music.',
    about: 'A <b>passive buzzer</b> makes a sound only when the pin switches on and off: the faster it switches, the higher the note. gpiozero\'s <code>TonalBuzzer</code> does this for you: <code>buzzer.play(Tone("C5"))</code>. A tune is just a list of notes and lengths. Today: the Indian scale <i>Sa Re Ga Ma Pa Dha Ni Sa</i>, and a song.',
    learn: ['Sound as vibration: frequency in hertz (Hz)', '<code>TonalBuzzer</code>, <code>Tone("C5")</code>, <code>.play()</code>, <code>.stop()</code>', 'Note names: C D E F G A B, octave numbers', 'A tune as a list of tuples (note, beats)', 'A device\'s range: what it can and cannot do'],
    applied: 'Microwaves, washing machines and alarm clocks play short tunes from a list of notes like this.',
    realLife: 'The tune your phone plays when it starts is stored as notes and lengths.',
    funFact: 'Middle A is 440 Hz: the air in front of the buzzer moves back and forth 440 times a second. Each octave higher doubles it.',
    kit: [PI_KIT, BREADBOARD, 'Passive buzzer (it does not beep by itself on a battery)'],
    wiring: [['Passive buzzer', '+', gpio(18)], ['Passive buzzer', '−', GND]],
    safety: GPIO_SAFETY,
    code: `# Music on a passive buzzer (GPIO 18, pin 12)
from gpiozero import TonalBuzzer
from gpiozero.tones import Tone
from time import sleep

buzzer = TonalBuzzer(18, octaves=2)    # two octaves up and down from middle A
beat = 0.4                             # seconds

def play(note, beats):
    tone = Tone(note)
    print(note, round(tone.frequency), "Hz")
    buzzer.play(tone)
    sleep(beats * beat * 0.9)
    buzzer.stop()                      # a short gap, so repeated notes sound separate
    sleep(beats * beat * 0.1)

# Sargam: Sa Re Ga Ma Pa Dha Ni Sa
for name, note in [("Sa", "C5"), ("Re", "D5"), ("Ga", "E5"), ("Ma", "F5"),
                   ("Pa", "G5"), ("Dha", "A5"), ("Ni", "B5"), ("Sa'", "C6")]:
    print(name, end=" ")
    play(note, 1)

# Twinkle, twinkle, little star
tune = [("C5", 1), ("C5", 1), ("G5", 1), ("G5", 1), ("A5", 1), ("A5", 1), ("G5", 2),
        ("F5", 1), ("F5", 1), ("E5", 1), ("E5", 1), ("D5", 1), ("D5", 1), ("C5", 2)]
for note, beats in tune:
    play(note, beats)
print("The end")
`,
    runs: [{ speed: 20, expect: [/Sa C5 523 Hz\n/, /Ni B5 988 Hz\n/, /Sa' C6 1047 Hz\n/, /The end\n/] }],
    plan: [{ title: 'Steps', say: 'Music is numbers in time.', steps: [
      'Wire the buzzer (Pi off). Run the program.',
      'Change <code>beat</code> to make it faster or slower. Which number makes it sound right to you?',
      'Write the first line of a song you know as a list of (note, beats). Use a keyboard app on a phone to find the notes.',
      'Add a button: each press plays the next note of the scale.',
      'Open the 🐞 version. It stops before the scale ends: read the error.',
    ] }],
    bug: {
      symptom: 'The scale plays up to "Dha", then the program stops with <b>ValueError: tone is out of the device\'s range</b>.',
      hints: ['Compare how the buzzer is made: <code>TonalBuzzer(18 ...)</code>.', 'Which note comes after Dha, and how high is it?'],
      answer: 'The 🐞 version makes <code>TonalBuzzer(18)</code>, which by default plays only one octave either side of middle A (220 to 880 Hz). Ni is B5, 988 Hz: out of range. <code>octaves=2</code> widens it to 110–1760 Hz. Every device has a range: read the error and the documentation.',
      change: ['buzzer = TonalBuzzer(18, octaves=2)', 'buzzer = TonalBuzzer(18)'],
      run: { speed: 20, expect: [/Dha A5 880 Hz\n/], notExpect: [/The end/], error: 'ValueError' },
    },
    challenges: ['Write a "level complete" jingle for a game: four rising notes, fast.', 'Make an alarm that sweeps from low to high: <code>Tone(frequency=f)</code> for f from 300 to 1500.', 'Play a tune from a text file, one "note beats" pair per line.'],
    fromBlocks: [['make a list [tune v]', 'tune = [("C5", 1), ("C5", 1), ...]', 'Square brackets hold a list; each item here is a pair (note, beats).'], ['for each [item v] in [tune v]', 'for note, beats in tune:', 'The loop takes the items one by one, and unpacks each pair into two variables.'], ['play note (60) for (0.5) beats', 'play("C5", 1)', 'Your own function, made with def, like a My Block with inputs.']],
    home: [['class-marks', 'Lists: Class Marks']],
    words: [['TonalBuzzer(18, octaves=2)', 'a passive buzzer that plays notes'], ['Tone("C5")', 'the note C in octave 5 (523 Hz)'], ['buzzer.play(tone) / .stop()', 'start and stop a note'], ['print(..., end=" ")', 'print without starting a new line'], ['(note, beats)', 'a tuple: two values kept together']],
  },
  {
    slug: 'distance-sensor', title: 'Distance Sensor: A Parking Helper', sessions: 1,
    objective: 'I can measure distance with an HC-SR04 safely on the Pi, using a voltage divider, and beep faster as something gets closer.',
    about: 'The HC-SR04 sends a click of ultrasound and times the echo, as in Level 1. But it runs on <b>5 V</b>, and its Echo pin sends 5 V back: too much for the Pi\'s 3.3 V pins. A <b>voltage divider</b> (two resistors, 1 kΩ and 2 kΩ) brings the Echo signal down to about 3.3 V. Then gpiozero\'s <code>DistanceSensor</code> gives the distance in metres. Today it becomes a parking helper that beeps faster as a car (your hand) gets closer.',
    learn: ['Why 5 V signals need a <b>voltage divider</b> before a Pi pin', 'The divider: Echo → 1 kΩ → pin; pin → 2 kΩ → GND', '<code>DistanceSensor(echo=, trigger=, max_distance=)</code>: <code>.distance</code> in metres', 'A beep gap that depends on distance', 'Measurement noise: readings jump a little'],
    applied: 'Car parking sensors, robot vacuum cleaners and automatic taps measure distance with ultrasound or light.',
    realLife: 'When a car reverses, the beeping speeds up as it nears the wall: this program.',
    funFact: 'Bats find insects in the dark with ultrasound echoes; some can tell a hair-thin wire from 1 metre away.',
    kit: [PI_KIT, BREADBOARD, 'HC-SR04 ultrasonic sensor', 'Resistors: 1 kΩ and 2 kΩ (or two 1 kΩ in series)', 'Passive buzzer'],
    wiring: [['HC-SR04', 'VCC', '5V (pin 2)'], ['HC-SR04', 'GND', GND], ['HC-SR04', 'Trig', gpio(23)], ['HC-SR04', 'Echo → 1 kΩ →', `${gpio(24)}, and from there 2 kΩ to GND`], ['Passive buzzer', '+ / −', `${gpio(18)} / GND`]],
    safety: [...GPIO_SAFETY, '<b>Never</b> connect the HC-SR04\'s Echo pin straight to the Pi. Build the divider first and ask your teacher to check it.'],
    code: `# A parking helper: the closer something is, the faster it beeps
from gpiozero import DistanceSensor, TonalBuzzer
from gpiozero.tones import Tone
from time import sleep

sensor = DistanceSensor(echo=24, trigger=23, max_distance=2)   # Echo through the divider!
buzzer = TonalBuzzer(18)

while True:
    cm = sensor.distance * 100
    if cm > 50:
        print(round(cm), "cm: plenty of room")
        sleep(0.5)
    else:
        print(round(cm), "cm:", "STOP!" if cm < 20 else "getting close")
        buzzer.play(Tone(880))
        sleep(0.05)
        buzzer.stop()
        sleep(cm / 100)        # closer = shorter gap = faster beeps
`,
    runs: [{ setup: 'ultrasonic(23, 24, 150)', driver: 'wait(1.5)\nset_cm(35)\nwait(1.5)\nset_cm(3)\nwait(1.5)\nend()', timeout: 40000, expect: [/\d+ cm: plenty of room\n/, /\d+ cm: getting close\n/, /\d+ cm: STOP!\n/] }],
    plan: [{ title: 'Steps', say: 'Five volts in, three volts out: protect the Pi first.', steps: [
      'Build the voltage divider on the breadboard first. Ask the teacher to check it before switching on.',
      'Run the program. Move your hand slowly towards the sensor and away.',
      'Measure a book at 10, 20 and 40 cm with a ruler. How close are the readings? Write them down.',
      'Change the distances so it fits a real car: start beeping at 1 metre, "STOP" at 30 cm.',
      'Add the traffic-light LEDs: green far, amber close, red STOP.',
      'Open the 🐞 version. Hold your hand close: what does it say?',
    ] }],
    extraSections: `<section><h2>Why the divider works</h2><p>The two resistors share the 5 V in proportion to their size: the 2 kΩ gets two thirds, so the pin between them sees 5 × 2 ÷ 3 ≈ 3.3 V. That is a "high" the Pi can read safely. The Trig pin needs no divider: the Pi's 3.3 V is enough to trigger the sensor.</p></section>`,
    bug: {
      symptom: 'Nothing is printed at all. Thonny fills up with warnings: <b>DistanceSensorNoEcho: no echo received</b>, and the program seems stuck.',
      hints: ['Compare <code>echo=</code> and <code>trigger=</code> with the wiring table.', 'If the Pi listens on the pin that should send the click, can it ever hear an echo?'],
      answer: 'The 🐞 version swaps the pins: <code>echo=23, trigger=24</code>. The Pi clicks on the Echo wire and listens on the Trig wire, so no echo ever comes back. gpiozero waits for its first good readings before it gives a distance, so the program waits forever, warning each time. Match the program to the wiring: <code>echo=24, trigger=23</code>. The same warning appears when a wire is loose or the sensor has no 5 V.',
      change: ['DistanceSensor(echo=24, trigger=23, max_distance=2)', 'DistanceSensor(echo=23, trigger=24, max_distance=2)'],
      run: { setup: 'ultrasonic(23, 24, 150)', driver: 'wait(3)\nend()', timeout: 40000, notExpect: [/cm/], errExpect: [/DistanceSensorNoEcho: no echo received/] },
    },
    challenges: ['Average the last 5 readings, so one bad reading does not cause a beep.', 'Show the distance as a bar on the screen: <code>"#" * int(cm / 5)</code>.', 'Log every time something comes closer than 20 cm, with the time, into a CSV file.'],
    words: [['DistanceSensor(echo=24, trigger=23)', 'an HC-SR04 (Echo through a divider)'], ['sensor.distance', 'metres, from 0 to max_distance'], ['voltage divider', 'two resistors that turn 5 V into about 3.3 V'], ['"STOP!" if cm < 20 else "getting close"', 'choose one of two values']],
  },
  {
    slug: 'servo-gauge', title: 'Servo: A Temperature Gauge', sessions: 1,
    objective: 'I can turn a servo to any angle from Python and map a reading onto a dial.',
    about: 'A servo turns to the angle it is told, as in Level 1. On the Pi, gpiozero\'s <code>AngularServo</code> takes an angle directly. Today the servo becomes the pointer of a dial that shows the Pi\'s own temperature, like the temperature gauge in a car. The maths: map 30–80 °C onto 0–180°, and keep the pointer on the dial.',
    learn: ['<code>AngularServo</code> with the pulse widths of an SG90 servo', 'Mapping one range onto another: <code>(t − 30) / (80 − 30) × 180</code>', 'Clamping: <code>max(0, min(180, angle))</code>', 'Powering a servo from 5 V, signal from a GPIO pin', 'Why a servo on the Pi can jitter (software PWM)'],
    applied: 'Car dashboards, pressure gauges and old-style meters show a number as a pointer angle; many are now moved by small motors like this.',
    realLife: 'The fuel gauge in a car or a scooter is a pointer mapped from a sensor reading.',
    funFact: 'A servo listens to pulses 50 times a second: a 0.5 ms pulse means one end, 2.5 ms the other end (for an SG90).',
    kit: [PI_KIT, BREADBOARD, 'SG90 micro servo', 'A paper or card dial (draw 30 °C at one end, 80 °C at the other)'],
    wiring: [['SG90 servo', 'brown (−)', GND], ['SG90 servo', 'red (+)', '5V (pin 4)'], ['SG90 servo', 'orange (signal)', gpio(12)]],
    safety: [...GPIO_SAFETY, 'One small SG90 servo can run from the Pi\'s 5 V pin. Bigger servos or several servos need their own battery (with its − joined to the Pi\'s GND).'],
    code: `# A servo pointer shows the CPU temperature, like a car's gauge
from gpiozero import AngularServo, CPUTemperature
from time import sleep

pointer = AngularServo(12, min_angle=0, max_angle=180,
                       min_pulse_width=0.0005, max_pulse_width=0.0025)   # an SG90
cpu = CPUTemperature()

print("Sweep test")
for angle in (0, 90, 180, 90):
    pointer.angle = angle
    sleep(1)

while True:
    t = cpu.temperature
    angle = (t - 30) / (80 - 30) * 180     # 30 °C -> 0 degrees, 80 °C -> 180 degrees
    angle = max(0, min(180, angle))        # keep the pointer on the dial
    pointer.angle = angle
    print(round(t, 1), "°C -> pointer at", round(angle), "degrees")
    sleep(1)
`,
    runs: [{ setup: 'cpu_temp(55)', driver: 'wait(6)\ncpu_temp(90)\nwait(2)\ncpu_temp(20)\nwait(2)\nend()', speed: 10, expect: [/55\.0 °C -> pointer at 90 degrees\n/, /90\.0 °C -> pointer at 180 degrees\n/, /20\.0 °C -> pointer at 0 degrees\n/] }],
    plan: [{ title: 'Steps', say: 'A number you can see from across the room.', steps: [
      'Wire the servo (Pi off). Run the program: the sweep test should move it to 0, 90, 180 and back.',
      'Make a card dial and fix it behind the servo arm. Mark 30, 40, 50, 60, 70, 80 °C: where does each fall?',
      'Warm the Pi (a busy program, or a warm hand near it, never a flame) and watch the pointer move.',
      'If the pointer jitters, add <code>pointer.detach()</code> after each move and a <code>sleep(0.3)</code> before it.',
      'Open the 🐞 version. It works on a normal day: when does it fail?',
    ] }],
    bug: {
      symptom: 'The gauge works normally, but when the Pi gets above 80 °C (or below 30 °C) the program stops with an error about the angle.',
      hints: ['At 90 °C, what angle does the formula give?', 'Which line in the working version keeps the pointer on the dial?'],
      answer: 'The 🐞 version has no clamping line. At 90 °C the formula gives 216°, which the servo cannot reach, so gpiozero refuses it and the program stops. <code>max(0, min(180, angle))</code> keeps every angle between 0 and 180. Real readings go outside the range you planned for: always clamp.',
      change: ['    angle = max(0, min(180, angle))        # keep the pointer on the dial\n', ''],
      run: { setup: 'cpu_temp(55)', driver: 'wait(6)\ncpu_temp(90)\nwait(3)\nend()', speed: 10, expect: [/55\.0 °C -> pointer at 90 degrees\n/], notExpect: [/90\.0 °C -> pointer/], error: 'OutputDeviceBadValue' },
    },
    challenges: ['Make it a distance gauge instead, with the HC-SR04: 0 to 100 cm.', 'Add a red LED that lights when the pointer is in the "danger" zone above 70 °C.', 'Make the pointer move smoothly: go 2° at a time towards the new angle.'],
    words: [['AngularServo(12, min_angle=0, max_angle=180, ...)', 'a servo you set in degrees'], ['pointer.angle = 90', 'turn to 90°'], ['(t - 30) / (80 - 30) * 180', 'map 30–80 onto 0–180'], ['max(0, min(180, x))', 'clamp x between 0 and 180']],
  },
  {
    slug: 'motion-alarm', title: 'Motion Alarm with a PIR Sensor', sessions: 1,
    objective: 'I can react to movement with a PIR sensor, sound an alarm, and log every visit with the time.',
    about: 'A <b>PIR</b> (passive infrared) sensor sees the warmth of people and animals moving. Its output pin goes high (3.3 V, safe for the Pi) when something moves. Two events, <code>when_motion</code> and <code>when_no_motion</code>, switch an alarm on and off, and every visit is written into a log with the date and time. This is the heart of a security device.',
    learn: ['How a PIR sensor sees warm, moving bodies', '<code>MotionSensor</code>: <code>when_motion</code> and <code>when_no_motion</code>', 'Two events that undo each other', 'Logging events with a time stamp', 'The PIR\'s knobs: sensitivity and how long it stays on'],
    applied: 'Automatic lights in corridors and toilets, burglar alarms and wildlife cameras switch on with PIR sensors.',
    realLife: 'The light on a staircase that switches on when you walk up and off a minute later.',
    funFact: 'A PIR sensor sends out nothing at all: it only notices changes in the infrared (heat) light that everything gives off.',
    kit: [PI_KIT, BREADBOARD, 'HC-SR501 PIR sensor', 'Red LED + 220 Ω', 'Passive buzzer'],
    wiring: [['PIR sensor', 'VCC', '5V (pin 2)'], ['PIR sensor', 'OUT (3.3 V signal)', gpio(16)], ['PIR sensor', 'GND', GND], ['Red LED', '+ through 220 Ω / −', `${gpio(17)} / GND`], ['Passive buzzer', '+ / −', `${gpio(18)} / GND`]],
    safety: GPIO_SAFETY,
    code: `# A motion alarm: PIR sensor, red LED, buzzer, and a log of every visit
from gpiozero import MotionSensor, LED, TonalBuzzer
from gpiozero.tones import Tone
from datetime import datetime
from signal import pause

pir = MotionSensor(16)
led = LED(17)
buzzer = TonalBuzzer(18)
visits = 0

def moved():
    global visits
    visits = visits + 1
    led.on()
    buzzer.play(Tone(800))
    stamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with open("visits.csv", "a") as f:
        f.write(stamp + "\\n")
    print("Motion! Visit", visits, "at", stamp)

def still():
    led.off()
    buzzer.stop()
    print("All still")

pir.when_motion = moved
pir.when_no_motion = still
print("Watching. (The PIR needs about 30 seconds after power-on to settle.)")
pause()
`,
    runs: [{ setup: 'watch(17)', driver: 'wait(0.5)\nfor i in range(2):\n    pin(16).drive_high(); wait(0.6); pin(16).drive_low(); wait(0.6)\nend()', expect: [/Motion! Visit 1 at \d{4}-\d\d-\d\d \d\d:\d\d:\d\d\n/, /Motion! Visit 2 at/, /All still\n/, /PIN 17: 0 1 0 1 0\n/] }],
    plan: [{ title: 'Steps', say: 'A device that notices when you are not looking.', steps: [
      'Wire the PIR, the LED and the buzzer (Pi off). Switch on and wait 30 seconds before testing.',
      'Run it. Walk past. How far away does it still see you? Does it see through glass?',
      'Turn the PIR\'s two small knobs (sensitivity, time) a little and test again. Write down what each does.',
      'Open <code>visits.csv</code>. Leave the alarm running during a break: who visited, and when?',
      'Privacy: if this were in a home, who should be allowed to read the log? Write one rule.',
      'Open the 🐞 version and walk past twice.',
    ] }],
    bug: {
      symptom: 'The alarm comes on at the first movement and never stops, even when the room is empty again.',
      hints: ['Which event switches the alarm off?', 'Is that event connected to a function in the 🐞 version?'],
      answer: 'The 🐞 version never sets <code>pir.when_no_motion = still</code>, so nothing ever switches the LED and buzzer off. Two events that undo each other must both be connected.',
      change: ['pir.when_no_motion = still\n', ''],
      run: { setup: 'watch(17)', driver: 'wait(0.5)\nfor i in range(2):\n    pin(16).drive_high(); wait(0.6); pin(16).drive_low(); wait(0.6)\nend()', expect: [/Motion! Visit 2/, /PIN 17: 0 1\n/], notExpect: [/All still/] },
    },
    challenges: ['Quiet hours: no buzzer between 10 pm and 6 am, only the log.', 'Count visits per hour from <code>visits.csv</code> and print a small table.', 'A "silent guard" mode: a button switches the buzzer on and off, the log always runs.'],
    words: [['MotionSensor(16)', 'a PIR sensor on GPIO 16'], ['pir.when_motion / when_no_motion', 'events for start and end of movement'], ['datetime.now().strftime("%Y-%m-%d %H:%M:%S")', 'date and time as text'], ['"\\n"', 'a new line in a file']],
  },
];

// ---- Module 3: The Pi and the Uno as a team -------------------------------------------------
const UNO_KIT = 'Arduino Uno with the CODE AI firmware (from Levels 1–2) + USB cable to the Pi';
const PREPARE = 'Studio\'s <b>Prepare board</b> once (it may already have the firmware from Levels 1–2)';
const UNO_SENSORS = [['LDR module', 'VCC / GND / AO', 'Uno 5V / GND / A0'], ['Thermistor module', 'VCC / GND / AO', 'Uno 5V / GND / A1']];

export const TEAM = [
  {
    slug: 'uno-friend', title: 'Why the Pi Needs a Friend: the Uno', sessions: 1,
    objective: 'I can connect an Arduino Uno to the Pi by USB and read its analog sensors from Python.',
    about: 'The Pi is a strong computer but it has <b>no analog inputs</b>: its pins read only 0 or 1. A light sensor or a knob gives every value in between. The Uno can read those (0–1023, as in Levels 1–2). So the two work as a team: the Uno reads sensors and drives motors and servos, the Pi thinks, sees and talks to the network. With the CODE AI firmware on the Uno, the toolkit\'s <code>Uno()</code> object talks to it over the USB cable.',
    learn: ['Digital (0 or 1) vs analog (0–1023) inputs', 'Why the Pi needs a helper board for analog sensors', 'The CODE AI firmware: one line out, one line back over USB', '<code>from codeai import Uno</code>, <code>uno.analog_read("A0")</code>', 'A text bar chart: <code>"#" * n</code>, f-strings'],
    applied: 'Robots and drones often have a big computer for thinking and a small microcontroller for the motors and sensors, talking over a cable.',
    realLife: 'A car has a main computer for the screen and maps, and many small controllers for brakes, windows and engine sensors.',
    funFact: 'A modern car can have more than 70 small computers (controllers) talking to each other over a cable network.',
    kit: [PI_KIT, UNO_KIT, BREADBOARD, 'LDR (light sensor) module'],
    wiring: [['LDR module', 'VCC / GND', 'Uno 5V / GND'], ['LDR module', 'AO', 'Uno A0'], ['Uno', 'USB cable', 'any USB port on the Pi']],
    code: `# The Pi has no analog inputs: the Uno reads the light sensor for it
from codeai import Uno
import time

uno = Uno()          # finds the Uno on USB (it needs the CODE AI firmware)
print("Connected:", uno)

for i in range(20):
    light = uno.analog_read("A0")          # 0 to 1023
    bar = "#" * (light // 25)
    print(f"{light:4d} {bar}")
    time.sleep(0.5)
uno.close()
`,
    runs: [{ uno: { analog: { 14: 300 } }, speed: 5, driver: 'wait(4)\nuno(analog=[14, 900])', expect: [/Connected: <Uno on \S+, CODE AI firmware \d>\n/, /^ 300 #{12}\n/m, /^ 900 #{36}\n/m] }],
    plan: [{ title: 'Steps', say: 'Two computers, one job each.', steps: [
      `Give the Uno the CODE AI firmware if it does not have it: on the Pi, open BlockML Studio in Chromium, add the Arduino blocks, Connect, and press ${PREPARE}.`,
      'Close Studio\'s tab (only one program can use the Uno at a time). Wire the LDR to the Uno and plug the Uno into the Pi.',
      'Run the program. Cover the sensor, shine a torch: watch the bar. Does your module give high numbers for light or for dark?',
      'In the Terminal, type <code>ls /dev/ttyUSB* /dev/ttyACM*</code>: that is the Uno. Unplug it and try again.',
      'Add a potentiometer on A2 and print both readings on one line.',
      'Open the 🐞 version. Cover and uncover the sensor: what numbers does it give?',
    ] }],
    bug: {
      symptom: 'The numbers are only ever 0 or 1, and the bar never appears.',
      hints: ['Which Uno command does the 🐞 version use to read A0?', 'What can a digital read tell you?'],
      answer: 'The 🐞 version uses <code>uno.digital_read("A0")</code>, which can only say 0 (low) or 1 (high), exactly like the Pi\'s own pins. To get the whole range, 0–1023, use <code>uno.analog_read("A0")</code>.',
      change: ['    light = uno.analog_read("A0")', '    light = uno.digital_read("A0")'],
      run: { uno: { analog: { 14: 300 } }, speed: 5, driver: 'wait(4)\nuno(analog=[14, 900])', expect: [/^ {3}0 \n/m], notExpect: [/#/] }, // the simulator reads an analog pin as digital 0; a real Uno gives 1 when bright
    },
    challenges: ['Print "dark", "dim" or "bright" next to the bar.', 'Read all six analog pins A0–A5 and print them as a table.', 'Make the Pi\'s LED (GPIO 17) come on when the Uno says it is dark.'],
    words: [['Uno()', 'connect to the Uno on USB'], ['uno.analog_read("A0")', '0–1023 from an analog pin'], ['uno.digital_read(pin)', '0 or 1'], ['f"{light:4d}"', 'the number, 4 characters wide'], ['light // 25', 'whole-number division (no decimals)']],
  },
  {
    slug: 'two-boards', title: 'Two Boards, One Program', sessions: 1,
    objective: 'I can use parts on the Pi and parts on the Uno in one program, in both directions.',
    about: 'Now the team works both ways in one program: a <b>knob</b> on the Uno sets the brightness of an LED on the <b>Pi</b>, and a <b>button</b> on the Pi turns a <b>servo</b> on the Uno. The program decides which board each part is on. The numbers need translating: the Uno reads 0–1023, gpiozero wants 0–1.',
    learn: ['One program, two boards: gpiozero for the Pi\'s pins, <code>Uno()</code> for the Uno\'s', 'Converting ranges: 0–1023 → 0–1', 'An event on the Pi that commands the Uno', '<code>uno.servo(pin, angle)</code>: the order of arguments matters', 'Reading error messages from events'],
    applied: 'Factory machines and 3D printers have a main computer that reads buttons and screens and a motor board that moves the parts.',
    realLife: 'A lift: the buttons are read by one controller, the motor is driven by another, and they talk all the time.',
    funFact: 'The USB cable between the boards carries about 11 000 characters a second at the CODE AI firmware\'s speed (115 200 baud).',
    kit: [PI_KIT, UNO_KIT, BREADBOARD, 'Potentiometer (10 kΩ knob)', 'SG90 servo', 'Red LED + 220 Ω', 'Push button'],
    wiring: [['Potentiometer', 'outer legs / middle leg', 'Uno 5V and GND / Uno A2'], ['SG90 servo', 'brown / red / orange', 'Uno GND / 5V / pin 5'], ['Red LED', '+ through 220 Ω / −', `Pi ${gpio(17)} / Pi GND`], ['Push button', 'legs', `Pi ${gpio(26)} / Pi GND`]],
    safety: GPIO_SAFETY,
    code: `# Two boards, one program:
# the Uno's knob dims the Pi's LED, the Pi's button turns the Uno's servo
from codeai import Uno
from gpiozero import PWMLED, Button
import time

uno = Uno()
lamp = PWMLED(17)        # on the Pi
button = Button(26)      # on the Pi
angle = 0

def turn():
    global angle
    angle = angle + 45
    if angle > 180:
        angle = 0
    uno.servo(5, angle)  # on the Uno: pin 5, then the angle
    print("Servo to", angle)

button.when_pressed = turn

while True:
    knob = uno.analog_read("A2")     # 0 to 1023, on the Uno
    lamp.value = knob / 1023         # gpiozero wants 0 to 1
    print("knob", knob, "-> brightness", round(lamp.value, 2))
    time.sleep(0.5)
`,
    runs: [{ uno: { analog: { 16: 512 } }, driver: 'wait(1)\npress(26); wait(0.2); release(26); wait(0.3)\npress(26); wait(0.2); release(26); wait(0.5)\nsay("pulse", uno()["pulses"].get("5"))\nend()', expect: [/knob 512 -> brightness 0\.5\n/, /Servo to 45\n/, /Servo to 90\n/, /DRIVER: pulse 14\d\d\n/] }],
    plan: [{ title: 'Steps', say: 'Each part on the board that suits it.', steps: [
      'Wire the knob and servo to the Uno, the LED and button to the Pi. Plug the Uno into the Pi.',
      'Run it. Turn the knob, press the button.',
      'Draw the system: two boxes (Pi, Uno), the parts on each, and the USB cable. Which way does each message go?',
      'Make the knob also move the servo (0–1023 → 0–180) when the button has been pressed an odd number of times.',
      'Open the 🐞 version. Press the button and read the message in the Shell.',
    ] }],
    bug: {
      symptom: 'The knob still dims the LED, but pressing the button prints an error, <b>UnoError: There is no pin 45 on the Uno</b>, and the servo does not move.',
      hints: ['Read the line <code>uno.servo(...)</code> in the 🐞 version. What comes first?'],
      answer: 'The 🐞 version says <code>uno.servo(angle, 5)</code>: the angle first. The toolkit expects the pin first, then the angle, so it looked for "pin 45". When a function takes several values, check their order in its description (in Thonny, <code>help(uno.servo)</code> in the Shell).',
      change: ['    uno.servo(5, angle)  # on the Uno: pin 5, then the angle', '    uno.servo(angle, 5)  # on the Uno: pin 5, then the angle'],
      run: { uno: { analog: { 16: 512 } }, driver: 'wait(1)\npress(26); wait(0.2); release(26); wait(0.5)\nend()', expect: [/knob 512 -> brightness 0\.5\n/], notExpect: [/Servo to/], errExpect: [/There is no pin 45 on the Uno/] },
    },
    challenges: ['A second button on the Pi turns the servo back by 45°.', 'Show the knob position on the Uno\'s LEDs (pins 8, 9, 10) as a level: low, middle, high.', 'Use a PIR on the Pi to wave the Uno\'s servo when someone walks past.'],
    words: [['uno.servo(5, angle)', 'the Uno\'s servo on pin 5 to an angle'], ['knob / 1023', '0–1023 becomes 0–1'], ['button.when_pressed = turn', 'the Pi\'s button calls turn()'], ['UnoError', 'the toolkit\'s message when the Uno cannot do something']],
  },
  {
    slug: 'sensor-chart', title: 'Sensor Logger and Charts on the Pi', sessions: 1,
    objective: 'I can log readings from both boards into a CSV file and draw a chart of them on the Pi.',
    about: 'In Level 2 the Uno sent readings to Studio on the laptop. Now the Pi does it all: it reads light and temperature from the Uno and its own CPU temperature, writes them to a CSV file with the time, and then draws a chart with <b>matplotlib</b>, the chart library of Python. A device that measures, remembers and shows: a small weather station.',
    learn: ['Time since the start: <code>time.time() - start</code>', 'A CSV file with a header row and one row per reading', 'pandas <code>read_csv</code> and two charts sharing one time axis', '<code>plt.savefig</code>: a chart saved as a picture', 'Raw readings vs real units'],
    applied: 'Weather stations, greenhouses and factory machines log readings every few seconds and draw charts for people to check.',
    realLife: 'The India Meteorological Department\'s automatic weather stations log readings and send them every hour.',
    funFact: 'One reading every 2 seconds for a year is almost 16 million rows: a Raspberry Pi can store that in under 1 GB.',
    kit: [PI_KIT, UNO_KIT, BREADBOARD, 'LDR module', 'Thermistor module'],
    wiring: UNO_SENSORS,
    code: `# Log light and temperature (from the Uno) and the Pi's CPU temperature, then draw a chart
import csv
import time
import matplotlib.pyplot as plt
import pandas as pd
from codeai import Uno
from gpiozero import CPUTemperature

uno = Uno()
cpu = CPUTemperature()
rows = 30        # one row every 2 seconds: 1 minute

with open("room-log.csv", "w", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(["time_s", "light", "temp_raw", "cpu_c"])
    start = time.time()
    for i in range(rows):
        row = [round(time.time() - start, 1), uno.analog_read("A0"), uno.analog_read("A1"), round(cpu.temperature, 1)]
        writer.writerow(row)
        print(row)
        time.sleep(2)

log = pd.read_csv("room-log.csv")
fig, (top, bottom) = plt.subplots(2, 1, sharex=True)
top.plot(log["time_s"], log["light"], color="orange")
top.set_ylabel("light (0-1023)")
bottom.plot(log["time_s"], log["cpu_c"], color="red")
bottom.set_ylabel("Pi CPU (°C)")
bottom.set_xlabel("seconds")
plt.savefig("room-log.png")
print("Chart saved: room-log.png")
plt.show()
`,
    runs: [{ uno: { analog: { 14: 420, 15: 515 } }, setup: 'cpu_temp(49.5)', speed: 20, driver: 'wait(30)\nuno(analog=[14, 120])', expect: [/^\[0\.\d, 420, 515, 49\.5\]\n/m, /^\[[3-9]\d\.\d, 120, 515, 49\.5\]\n/m, /Chart saved: room-log\.png\n/], made: ['room-log.png', 'room-log.csv'] }],
    plan: [{ title: 'Steps', say: 'Measure, remember, show.', steps: [
      'Wire the two sensors to the Uno. Run the program and, during the minute, cover the light sensor for 10 seconds.',
      'Look at the chart. Can you see when you covered it? Open <code>room-log.png</code> from the file manager.',
      'Log for 10 minutes instead (how many rows?). Leave it by a window or next to the Pi\'s fan.',
      'Add a third chart for <code>temp_raw</code>. Does it move when you hold the thermistor?',
      'Open the 🐞 version and look at the <code>time_s</code> column.',
    ] }],
    bug: {
      symptom: 'Every row\'s <code>time_s</code> is 0.0 (or almost), and the chart is squashed into one thin vertical line.',
      hints: ['Where is <code>start</code> set in the 🐞 version?', 'If you start the stopwatch again before every reading, what does it show?'],
      answer: 'The 🐞 version sets <code>start = time.time()</code> inside the loop, so the stopwatch restarts before every reading and <code>time.time() - start</code> is always about 0. Start it once, before the loop.',
      change: ['    start = time.time()\n    for i in range(rows):\n', '    for i in range(rows):\n        start = time.time()\n'],
      run: { uno: { analog: { 14: 420, 15: 515 } }, setup: 'cpu_temp(49.5)', speed: 20, expect: [/Chart saved/], notExpect: [/^\[[1-9]/m] },
    },
    challenges: ['Save a new file each run, with the date and time in its name.', 'Convert the light reading to a percentage (0–100) before logging.', 'Mark the moment the light dropped below 200 on the chart with <code>plt.axvline</code>.'],
    words: [['start = time.time()', 'start a stopwatch (seconds since 1970)'], ['time.time() - start', 'seconds since the start'], ['plt.subplots(2, 1, sharex=True)', 'two charts, one above the other, same time axis'], ['plt.savefig("x.png")', 'save the chart as a picture']],
  },
  {
    slug: 'web-dashboard', title: 'A Web Dashboard on the Pi', sessions: 2,
    objective: 'I can make the Pi serve a web page that shows live readings, and open it from a phone on the same Wi-Fi.',
    about: 'The Pi can be a small <b>web server</b>. With <b>Flask</b>, a Python function answers a web address: <code>@app.route("/")</code>. The dashboard page asks the Pi for new numbers every second (<code>/data</code>, answered in JSON) and shows them big enough to read across the room. Any phone or laptop on the same Wi-Fi can open it.',
    learn: ['A web server, a browser, and a request and an answer', 'Flask: <code>Flask(__name__)</code>, <code>@app.route</code>, <code>app.run(host="0.0.0.0")</code>', 'Sending numbers as JSON with <code>jsonify</code>', 'A page that updates itself with a little JavaScript (<code>fetch</code>)', 'The Pi\'s address: <code>name.local:5000</code> or its IP'],
    applied: 'Routers, printers, solar inverters and 3D printers all have a small web server inside, so you can check them from a browser.',
    realLife: 'When you open your Wi-Fi router\'s settings page at 192.168.1.1, a tiny web server on the router answers.',
    funFact: 'The first web server, in 1990, was one computer at CERN in Switzerland, with a label: "This machine is a server. DO NOT POWER IT DOWN!"',
    kit: [PI_KIT, UNO_KIT, 'LDR module', 'A phone or laptop on the same Wi-Fi as the Pi'],
    wiring: UNO_SENSORS.slice(0, 1),
    code: `# A web dashboard: on a phone on the same Wi-Fi, open http://<your-pi-name>.local:5000
from flask import Flask, jsonify
from codeai import Uno
from gpiozero import CPUTemperature

app = Flask(__name__)
uno = Uno()
cpu = CPUTemperature()

PAGE = """<!doctype html>
<html><head><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Room monitor</title>
<style>body { font-family: sans-serif; background: #0b3d6d; color: white; text-align: center; }
.big { font-size: 56px; font-weight: bold; color: #ffcc00; margin: 0 0 24px; }</style></head>
<body><h1>Room monitor</h1>
<p>Light (0-1023)</p><p class="big" id="light">...</p>
<p>Pi temperature</p><p class="big" id="cpu">...</p>
<script>
async function update() {
  const answer = await fetch("/data");
  const data = await answer.json();
  document.getElementById("light").textContent = data.light;
  document.getElementById("cpu").textContent = data.cpu + " °C";
}
setInterval(update, 1000);
update();
</script></body></html>"""

@app.route("/")
def home():
    return PAGE

@app.route("/data")
def data():
    return jsonify(light=uno.analog_read("A0"), cpu=round(cpu.temperature, 1))

app.run(host="0.0.0.0", port=5000)     # 0.0.0.0: other devices on the Wi-Fi may visit
`,
    runs: [{ uno: { analog: { 14: 640 } }, setup: 'cpu_temp(51.2)', web: true, driver: 'status, text = get("/")\nsay("home", status, "Room monitor" in text)\nstatus, text = get("/data")\nsay("data", status, text.strip())\nend()', expect: [/DRIVER: home 200 True\n/, /DRIVER: data 200 .*"light": ?640/, /"cpu": ?51\.2/] }],
    plan: [
      { title: 'Part 1', say: 'The Pi becomes a web server.', steps: [
        'Run the program. On the Pi, open <code>http://localhost:5000</code> in Chromium.',
        'Find the Pi\'s name (<code>hostname</code>) or address (<code>hostname -I</code>). On a phone on the <b>same Wi-Fi</b>, open <code>http://&lt;name&gt;.local:5000</code> or <code>http://&lt;address&gt;:5000</code>.',
        'Open <code>/data</code> directly. This is JSON: what the page asks for every second.',
        'Watch Thonny\'s Shell: each request is printed. How many per minute from one phone?',
      ] },
      { title: 'Part 2', say: 'Make it yours.', steps: [
        'Add the thermistor (A1) to <code>/data</code> and to the page.',
        'Change the colours and the title to suit where it will hang (a classroom, a greenhouse, a shop).',
        'Make the light number turn red on the page when it is dark (in the JavaScript: <code>style.color</code>).',
        'Open the 🐞 version. Then open <code>/data</code> directly on the phone.',
      ] },
    ],
    bug: {
      symptom: 'The page shows "..." and never a number. Opening <code>/data</code> says <b>Internal Server Error</b>, and Thonny shows <b>TypeError: The view function did not return a valid response</b>.',
      hints: ['What does the <code>/data</code> function return in the 🐞 version?', 'A web page must get text, a page, or JSON back. Is a bare number one of those?'],
      answer: 'The 🐞 version returns <code>uno.analog_read("A0")</code>, a bare number. Flask can only send text, HTML or JSON, so it fails with error 500. Wrap the numbers: <code>jsonify(light=..., cpu=...)</code>.',
      change: ['    return jsonify(light=uno.analog_read("A0"), cpu=round(cpu.temperature, 1))', '    return uno.analog_read("A0")'],
      run: { uno: { analog: { 14: 640 } }, setup: 'cpu_temp(51.2)', web: true, driver: 'status, text = get("/data")\nsay("data", status)\nend()', expect: [/DRIVER: data 500\n/], errExpect: [/did not return a valid response/] },
    },
    challenges: ['Add a small chart of the last 60 light readings (keep them in a list on the Pi; send the list in <code>/data</code>).', 'Show "last updated" with the time on the page.', 'Serve the chart picture from the Sensor Logger lesson at <code>/chart.png</code> (<code>flask.send_file</code>).'],
    words: [['@app.route("/data")', 'this function answers the address /data'], ['jsonify(light=..., cpu=...)', 'answer with JSON'], ['app.run(host="0.0.0.0", port=5000)', 'serve to the whole Wi-Fi network on port 5000'], ['fetch("/data")', 'JavaScript in the page asks the Pi again']],
  },
  {
    slug: 'remote-control', title: 'Remote Control from Your Phone', sessions: 1,
    objective: 'I can control the Uno\'s LED and servo from a web page, and refuse anyone who does not know the code.',
    about: 'A dashboard only shows. Now the page has buttons: switch an LED, turn a servo. A button in a web page sends a <b>form</b> to the Pi (a POST request), and a Flask function does the job. But anyone on the same Wi-Fi could open the page. So the device asks for a <b>secret code</b>, and refuses (error 403) without it. Security is part of the design, not an extra.',
    learn: ['Forms and POST requests: buttons that send a choice', '<code>request.form.get("code")</code>', 'Refusing a request: <code>return "Wrong code", 403</code>', 'Who else can reach a device on a shared network', 'Logging who did what (<code>request.remote_addr</code>)'],
    applied: 'Smart plugs, CCTV cameras and gates are controlled from phones; badly protected ones are found and misused every day.',
    realLife: 'A smart door lock with a default password that nobody changed can be opened by a stranger with the password list from the internet.',
    funFact: 'In 2016, hundreds of thousands of cameras and routers still using their factory passwords were taken over and used to knock big websites offline.',
    kit: [PI_KIT, UNO_KIT, BREADBOARD, 'Green LED + 220 Ω', 'SG90 servo', 'A phone on the same Wi-Fi'],
    wiring: [['Green LED', '+ through 220 Ω / −', 'Uno pin 8 / Uno GND'], ['SG90 servo', 'brown / red / orange', 'Uno GND / 5V / pin 5']],
    code: `# Remote control from a phone: the Uno's LED and servo, only with the secret code
from flask import Flask, request
from codeai import Uno

SECRET = "4821"            # change it, and do not write it on the device!
app = Flask(__name__)
uno = Uno()
state = {"led": False, "angle": 90}
ANGLES = {"left": 30, "centre": 90, "right": 150}

def page(message, code=""):
    buttons = "".join(f'<button name="action" value="{a}">{a}</button> ' for a in ["led", *ANGLES])
    return f"""<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Remote</title></head><body style="font-family: sans-serif; font-size: 22px">
<h1>Remote control</h1><p>LED: {"ON" if state["led"] else "OFF"} &middot; servo: {state["angle"]}°</p>
<form method="post" action="/do">Code: <input name="code" type="password" value="{code}" size="6"><br><br>
{buttons}</form><p>{message}</p></body></html>"""

@app.route("/")
def home():
    return page("Type the code, then press a button.")

@app.route("/do", methods=["POST"])
def do():
    code = request.form.get("code", "")
    if code != SECRET:
        print("Refused: wrong code from", request.remote_addr)
        return page("Wrong code."), 403
    action = request.form.get("action")
    if action == "led":
        state["led"] = not state["led"]
        uno.digital_write(8, state["led"])
    elif action in ANGLES:
        state["angle"] = ANGLES[action]
        uno.servo(5, state["angle"])
    print(action, "from", request.remote_addr)
    return page("Done: " + str(action), code)

app.run(host="0.0.0.0", port=5000)
`,
    runs: [{ uno: true, web: true, driver: 'status, text = get("/")\nsay("home", status)\nstatus, text = post("/do", {"code": "4821", "action": "led"})\nsay("led", status, "LED: ON" in text)\nsay("pin8", uno()["levels"][8])\nstatus, text = post("/do", {"code": "1111", "action": "led"})\nsay("wrong", status)\nsay("pin8", uno()["levels"][8])\npost("/do", {"code": "4821", "action": "right"})\nwait(0.5)\nsay("pulse", uno()["pulses"].get("5"))\nend()', expect: [/DRIVER: home 200\n/, /DRIVER: led 200 True\nDRIVER: pin8 True\n/, /DRIVER: wrong 403\nDRIVER: pin8 True\n/, /Refused: wrong code from 127\.0\.0\.1\n/, /DRIVER: pulse 20\d\d\n/] }],
    plan: [{ title: 'Steps', say: 'If you can control it from your phone, who else can?', steps: [
      'Wire the LED and servo to the Uno. Run the program and open the page on a phone (as in the dashboard lesson).',
      'Try a wrong code. What does Thonny print? Try the right code.',
      'Threat model: list who could reach this page (classmates on the Wi-Fi, a visitor...) and what they could do with your device.',
      'Change the code. Make the device lock itself for 30 seconds after 3 wrong codes.',
      'Open the 🐞 version. Try it with a wrong code.',
    ] }],
    extraSections: '<section><h2>Keep it on your own network</h2><p>This page is for the Wi-Fi it is on. Do not open the Pi to the whole internet (port forwarding, tunnels): a 4-digit code would be guessed in minutes by automated programs. Real products use long passwords, encrypted connections (https) and accounts. For school projects, the local Wi-Fi and a code you change are enough.</p></section>',
    bug: {
      symptom: 'Any code works: even an empty box switches the LED and moves the servo.',
      hints: ['Find the lines that compare the code with SECRET.', 'What happens to a request with a wrong code in the 🐞 version?'],
      answer: 'The 🐞 version has lost the check (<code>if code != SECRET: ... return ..., 403</code>), so every request is obeyed. Security checks must come first in every function that changes something, and must <b>return</b> so the rest does not run.',
      change: ['    if code != SECRET:\n        print("Refused: wrong code from", request.remote_addr)\n        return page("Wrong code."), 403\n', ''],
      run: { uno: true, web: true, driver: 'status, text = post("/do", {"code": "", "action": "led"})\nsay("empty code", status)\nsay("pin8", uno()["levels"][8])\nend()', expect: [/DRIVER: empty code 200\nDRIVER: pin8 True\n/], notExpect: [/Refused/] },
    },
    challenges: ['Lock out for 30 seconds after 3 wrong codes in a row.', 'Log every action with the time and address into <code>actions.csv</code>.', 'Add a "dim" slider (<code>&lt;input type="range"&gt;</code>) that sets the LED brightness with <code>uno.analog_write(9, ...)</code> on a PWM pin.'],
    words: [['<form method="post" action="/do">', 'the buttons send to /do'], ['request.form.get("code", "")', 'what was typed in the code box'], ['return ..., 403', 'refuse: "forbidden"'], ['request.remote_addr', 'the address of the phone that asked']],
  },
  {
    slug: 'power-on', title: 'Make It a Device: Start at Power-On', sessions: 1,
    objective: 'I can make a program start by itself when the Pi is switched on, and switch the Pi off safely with a button.',
    about: 'A real device has no keyboard and no Thonny: you plug it in and it works. Linux can start your program at every power-on with a <b>cron</b> line: <code>@reboot</code>. A heartbeat LED shows it is running, a log records each start, and a button held for 3 seconds shuts the Pi down <b>safely</b> (pulling the plug can damage the card). After this lesson your projects can live on their own.',
    learn: ['<code>crontab -e</code> and <code>@reboot</code>: start a program at power-on', 'Full paths: a program started by cron does not start in your folder', '<code>Path(__file__).parent</code>: the program\'s own folder', 'A heartbeat LED: "I am alive"', 'Safe shutdown with a held button (<code>hold_time</code>, <code>when_held</code>)'],
    applied: 'Every gadget, from a set-top box to a smart speaker, starts its programs automatically when it gets power.',
    realLife: 'A Wi-Fi router blinks while its programs start, then shows a steady light: a heartbeat.',
    funFact: 'cron has been starting programs on Unix computers since 1975; its name comes from Chronos, Greek for time.',
    kit: [PI_KIT, BREADBOARD, 'Green LED + 220 Ω', 'Push button'],
    wiring: [['Green LED', '+ through 220 Ω / −', `${gpio(17)} / GND`], ['Push button', 'legs', `${gpio(26)} / GND`]],
    safety: GPIO_SAFETY,
    code: `# A device that starts by itself: heartbeat LED, a log of starts, a safe-shutdown button
from gpiozero import LED, Button
from datetime import datetime
from pathlib import Path
from signal import pause
import subprocess

folder = Path(__file__).resolve().parent     # this program's folder, wherever it starts
heartbeat = LED(17)
button = Button(26, hold_time=3)             # hold for 3 seconds: not by accident

with open(folder / "starts.csv", "a") as f:
    f.write(datetime.now().strftime("%Y-%m-%d %H:%M:%S") + "\\n")
print("Started. Hold the button for 3 seconds to switch off safely.")
heartbeat.blink(on_time=0.1, off_time=1.9)   # "I am alive"

def shut_down():
    print("Shutting down...")
    heartbeat.on()
    subprocess.run(["sudo", "shutdown", "now"])

button.when_held = shut_down
pause()
`,
    runs: [{ setup: 'import subprocess\nsubprocess.run = lambda args, **kw: print("RUN:", " ".join(args), flush=True)', driver: 'wait(0.5)\npress(26); wait(0.5); release(26)\nwait(0.5)\nsay("after a short press")\npress(26); wait(3.6); release(26)\nwait(0.3)\nend()', timeout: 40000, expect: [/Started\. Hold the button/, /DRIVER: after a short press\nShutting down\.\.\.\nRUN: sudo shutdown now\n/], made: ['starts.csv'] }],
    plan: [{ title: 'Steps', say: 'Plug it in and it works.', steps: [
      'Make a folder <code>~/codeai/projects/device</code> and save the program there as <code>device.py</code>. Run it in Thonny; try a short press, then hold.',
      'Make it start at power-on: in the Terminal, <code>crontab -e</code> (choose nano), and add the line below at the end. Save.',
      'Restart the Pi (<code>sudo reboot</code>). Do not open Thonny: does the heartbeat start by itself? (Wait about 30 seconds.)',
      'Hold the button to shut down. Wait for the Pi\'s green light to stop before unplugging. Look at <code>starts.csv</code> and <code>device.log</code>.',
      'Open the 🐞 version. Read it before running: what will a quick press do?',
    ] }],
    extraSections: '<section><h2>The cron line</h2><pre style="background:#0f172a;color:#e2e8f0;border-radius:10px;padding:12px;overflow:auto;font-size:14px">@reboot sleep 20 &amp;&amp; python3 /home/YOUR-USER/codeai/projects/device/device.py &gt;&gt; /home/YOUR-USER/codeai/projects/device/device.log 2&gt;&amp;1</pre><p class="small">Put your user name instead of YOUR-USER (type <code>whoami</code>). <code>sleep 20</code> waits for the Pi to finish starting. <code>&gt;&gt; device.log 2&gt;&amp;1</code> saves everything the program prints, and its errors, in a log: look there when it does not start. To stop the device starting, put a <code>#</code> at the start of the line in <code>crontab -e</code>.</p></section>',
    bug: {
      symptom: 'A quick, accidental press of the button switches the Pi off straight away.',
      hints: ['Which event is the 🐞 version listening for?', 'What is the difference between pressed and held?'],
      answer: 'The 🐞 version uses <code>button.when_pressed = shut_down</code>, so the shortest touch switches the Pi off. <code>when_held</code> waits for <code>hold_time</code> (3 seconds) first. Dangerous or final actions should be hard to do by accident.',
      change: ['button.when_held = shut_down', 'button.when_pressed = shut_down'],
      run: { setup: 'import subprocess\nsubprocess.run = lambda args, **kw: print("RUN:", " ".join(args), flush=True)', driver: 'wait(0.5)\npress(26); wait(0.3); release(26)\nwait(0.5)\nend()', timeout: 40000, expect: [/Shutting down\.\.\.\nRUN: sudo shutdown now\n/] },
    },
    challenges: ['Blink the heartbeat 3 times fast when the device starts, so you can see it began.', 'Make the device from the motion alarm lesson start at power-on.', 'Hold for 3 seconds = shut down, hold for 8 seconds = restart (<code>sudo reboot</code>).'],
    words: [['@reboot', 'cron: run this at every power-on'], ['Path(__file__).resolve().parent', 'the folder this program is in'], ['Button(26, hold_time=3)', 'a button that knows when it has been held 3 s'], ['button.when_held = f', 'call f after holding'], ['subprocess.run([...])', 'run a Linux command from Python']],
  },
];

// ---- Module 4: The camera and AI on the device ------------------------------------------------
const CAMERA_KIT = 'Raspberry Pi camera module (fitted in the Set Up lesson), or a USB webcam';
const PRACTICE = 'No camera? Run it with the practice photos instead: in the Terminal, <code>CODEAI_CAMERA_FILES=~/codeai/photos python3 program.py</code>.';
const DATASET = Object.fromEntries([['fruit', 'fruit-bowl.jpg'], ['people', 'astronauts.jpg'], ['street', 'street.jpg']]
  .flatMap(([label, photo]) => Array.from({ length: 8 }, (_, i) => [`dataset/${label}/${String(i + 1).padStart(3, '0')}.jpg`, photo])));

export const VISION = [
  {
    slug: 'camera', title: 'The Camera: Photos and a Timelapse', sessions: 1,
    objective: 'I can show the camera\'s picture, save photos from Python, and turn a series of photos into a timelapse video.',
    about: 'To a program, a camera picture is a grid of numbers: 640 × 480 pixels, each with a blue, a green and a red value. The toolkit\'s <code>Camera()</code> gives you those pictures from the Raspberry Pi camera (or a USB webcam), <code>show()</code> puts them in a window, and <code>cam.photo()</code> saves them. Today: a live view, a photo key, and a <b>timelapse</b>: one photo every few seconds, played back fast as a video.',
    learn: ['<code>Camera()</code>, <code>cam.read()</code>: a picture as a NumPy array (height × width × 3)', '<code>show(frame)</code> and keys: <code>"p"</code> for a photo, <code>"q"</code> to quit', 'Saving photos with numbered names: <code>f"frame-{count:03d}.jpg"</code>', 'Timing without stopping the picture: <code>time.time() - last</code>', 'Writing a video with OpenCV\'s <code>VideoWriter</code>'],
    applied: 'Timelapse cameras watch buildings go up, plants grow and glaciers move; scientists measure the changes frame by frame.',
    realLife: 'Nature films show a flower opening in a few seconds: hundreds of photos taken minutes apart.',
    funFact: 'The Raspberry Pi Camera Module 3 has almost 12 million pixels; we ask for 640 × 480 (about 300 000) so the AI can keep up.',
    kit: [PI_KIT, CAMERA_KIT],
    wiring: [],
    safety: ['Fit or move the camera cable only with the Pi switched off.', 'Ask before you photograph anyone, and do not share photos of people without their permission.'],
    code: `# The camera: a live picture, a photo key, and a timelapse
import time
from pathlib import Path
import cv2
from codeai import Camera, show, draw_text

cam = Camera()
print("Camera:", cam)
folder = Path("timelapse")
folder.mkdir(exist_ok=True)

every = 5          # seconds between timelapse photos
count = 0
last = 0
while count < 12:
    frame = cam.read()
    if time.time() - last >= every:
        last = time.time()
        count = count + 1
        name = folder / f"frame-{count:03d}.jpg"
        cam.photo(name, frame)
        print("Saved", name)
    draw_text(frame, f"timelapse {count}/12   p = photo   q = quit")
    key = show(frame)
    if key == "p":
        print("Photo:", cam.photo())
    if key == "q":
        break
cam.close()

# Play the photos back fast: a timelapse video, 4 photos a second
frames = sorted(folder.glob("frame*.jpg"))
height, width = cv2.imread(str(frames[0])).shape[:2]
video = cv2.VideoWriter("timelapse.avi", cv2.VideoWriter_fourcc(*"MJPG"), 4, (width, height))
for f in frames:
    video.write(cv2.imread(str(f)))
video.release()
print("Video: timelapse.avi,", len(frames), "frames")
`,
    runs: [{ camera: ['astronauts.jpg', 'fruit-bowl.jpg', 'street.jpg'], speed: 50, expect: [/Camera: <Camera: practice photos, 640x480>\n/, /Saved timelapse[\\/]frame-012\.jpg\n/, /Video: timelapse\.avi, 12 frames\n/], made: ['timelapse.avi', 'timelapse/frame-001.jpg'] }],
    plan: [{ title: 'Steps', say: 'A picture is a grid of numbers.', steps: [
      'Check the camera: <code>python3 -m codeai</code> should say "camera: Raspberry Pi camera". Then run the program.',
      'Press <b>p</b> for a photo. Open it from the file manager. Press <b>q</b> to stop early.',
      'In the Shell, after a run: <code>frame.shape</code>, <code>frame[240, 320]</code> (the middle pixel: blue, green, red). Point the camera at something red and look again.',
      'Set up a real timelapse: a melting ice cube, clouds, a plant, the class at work (with permission). One photo every 10 seconds for 10 minutes.',
      'Open <code>timelapse.avi</code> in VLC. Change the 4 to 10: what happens?',
      'Open the 🐞 version. How many frames does the video have?',
    ] }],
    extraSections: `<section><h2>Practice without a camera</h2><p>${PRACTICE} The toolkit then reads the practice photos in turn, as if the camera were pointing at them.</p></section>`,
    bug: {
      symptom: 'It says "Saved" twelve times, but the video has only 1 frame and the folder has only one photo.',
      hints: ['Look at the name each photo is saved under in the 🐞 version.', 'What happens when you save a file with the name of one that is already there?'],
      answer: 'The 🐞 version saves every photo as <code>frame.jpg</code>, so each new photo replaces the last one. Number the names: <code>f"frame-{count:03d}.jpg"</code> (<code>:03d</code> pads to 001, 002, … so they sort in the right order).',
      change: ['        name = folder / f"frame-{count:03d}.jpg"', '        name = folder / "frame.jpg"'],
      run: { camera: ['astronauts.jpg', 'fruit-bowl.jpg', 'street.jpg'], speed: 50, expect: [/Video: timelapse\.avi, 1 frames\n/] },
    },
    challenges: ['Flip the picture if your camera is upside down: <code>frame = cv2.flip(frame, -1)</code>.', 'Add the date and time to every timelapse photo with <code>draw_text</code>.', 'Make a photo booth: press <b>p</b>, count down 3-2-1 on the picture, then take the photo.'],
    words: [['Camera()', 'the Pi camera or a webcam'], ['frame = cam.read()', 'one picture: rows × columns × (blue, green, red)'], ['show(frame)', 'show it; returns the key pressed'], ['cam.photo(name, frame)', 'save it as a JPEG'], ['cv2.VideoWriter(...)', 'make a video from pictures']],
  },
  {
    slug: 'colour-tracker', title: 'Colour Tracker: Follow the Yellow Thing', sessions: 2,
    objective: 'I can find the pixels of one colour with OpenCV, find where the biggest patch is, and make a servo follow it.',
    about: 'The simplest seeing machine looks for a <b>colour</b>. The picture is turned from blue-green-red into <b>HSV</b> (hue = which colour, saturation = how strong, value = how bright), because "yellow" is then one range of hue, in sun or shade. <code>cv2.inRange</code> makes a <b>mask</b>: white where the colour is. The biggest white patch is the object; its centre says left or right, and a servo on the Uno turns to follow it.',
    learn: ['OpenCV stores colours as <b>BGR</b> (blue, green, red), not RGB', 'HSV: hue 0–180 in OpenCV, saturation and value 0–255', 'A mask with <code>cv2.inRange</code>; contours and <code>boundingRect</code>', 'Ignoring specks: a minimum size', 'Feedback: turn a little, look again (a tracking loop)'],
    applied: 'Fruit-sorting machines, line-following robots and the old "sports ball tracking" cameras all started with colour.',
    realLife: 'A cricket broadcast can show the ball\'s path because cameras find and follow it, frame after frame.',
    funFact: 'OpenCV uses blue-green-red order because early camera makers stored pixels that way; it has stayed for 25 years.',
    kit: [PI_KIT, CAMERA_KIT, UNO_KIT, 'SG90 servo (with the camera on it, or a paper pointer)', 'A yellow object (a ball, a lemon, a banana)'],
    wiring: [['SG90 servo', 'brown / red / orange', 'Uno GND / 5V / pin 5']],
    code: `# Colour tracker: find the biggest yellow thing and turn a servo (on the Uno) towards it
import cv2
import numpy as np
from codeai import Camera, Uno, show, draw_box, draw_text

cam = Camera()
uno = Uno()
angle = 90
uno.servo(5, angle)

# Yellow in HSV: hue 20-35 (of 0-180), a strong colour, not too dark
LOW = np.array([20, 100, 100])
HIGH = np.array([35, 255, 255])

while True:
    frame = cam.read()
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)       # OpenCV pictures are blue-green-red
    mask = cv2.inRange(hsv, LOW, HIGH)                 # white where the colour is
    blobs, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    big = [b for b in blobs if cv2.contourArea(b) > 500]   # ignore tiny specks
    if big:
        x, y, w, h = cv2.boundingRect(max(big, key=cv2.contourArea))
        centre = x + w // 2
        offset = centre - frame.shape[1] // 2          # negative: left of the middle
        if abs(offset) > 40:
            angle = angle + 3 if offset < 0 else angle - 3
            angle = max(0, min(180, angle))
            uno.servo(5, angle)
        draw_box(frame, x, y, w, h, "yellow")
        print("yellow at x =", centre, "offset", offset, "servo", angle)
    else:
        print("no yellow")
    if show(frame) == "q" or show(mask, "mask") == "q":
        break
`,
    runs: [{ uno: true, camera: ['fruit-bowl.jpg'], cameraLimit: 5, expect: [/yellow at x = 265 offset -55 servo 93\n/, /yellow at x = 265 offset -55 servo 105\n/] }],
    plan: [
      { title: 'Part 1', say: 'Colours as numbers.', steps: [
        'Run it with the servo not yet fixed to anything. Look at the two windows: the picture and the <b>mask</b>.',
        'Find your object\'s numbers: add <code>print(hsv[240, 320])</code> and hold it in the middle. Write down the hue in bright light and in shade.',
        'Change <code>LOW</code> and <code>HIGH</code> to track a red, green or blue object instead. (Red is at both ends of the hue circle: 0–10 and 170–180.)',
        'What else in the room is "yellow" to the program? How could you avoid it?',
      ] },
      { title: 'Part 2', say: 'Look, turn a little, look again.', steps: [
        'Fix the camera (or a paper arrow) on the servo. Run it and move the yellow object slowly: does it follow?',
        'If it turns the wrong way, swap the <code>+ 3</code> and <code>- 3</code>.',
        'Change 3 to 1 and to 10. Which follows best? What goes wrong with 10?',
        'Open the 🐞 version. Hold the yellow object right in front of the camera.',
      ] },
    ],
    extraSections: `<section><h2>Practice without a camera</h2><p>${PRACTICE} The fruit bowl photo has a yellow banana to find.</p></section>`,
    bug: {
      symptom: 'It always says "no yellow", even with a bright yellow ball in front of the camera. (It sometimes "finds" blue things.)',
      hints: ['Compare the <code>cv2.cvtColor</code> line in both versions.', 'What order are the colours in an OpenCV picture?'],
      answer: 'The 🐞 version converts with <code>COLOR_RGB2HSV</code>, as if the picture were red-green-blue. OpenCV pictures are <b>blue-green-red</b>, so red and blue are swapped: yellow (red + green) becomes cyan (blue + green), whose hue is about 90, far from 20–35. Use <code>COLOR_BGR2HSV</code>.',
      change: ['cv2.COLOR_BGR2HSV)       # OpenCV', 'cv2.COLOR_RGB2HSV)       # OpenCV'],
      run: { uno: true, camera: ['fruit-bowl.jpg'], cameraLimit: 2, counts: [[/no yellow\n/g, 2]] },
    },
    challenges: ['Track two colours and point at whichever is bigger.', 'Count how many separate yellow things there are (how many big blobs).', 'Use a second servo (tilt) for up and down, from the y position.'],
    words: [['cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)', 'blue-green-red to hue-saturation-value'], ['cv2.inRange(hsv, LOW, HIGH)', 'a mask: white where the colour is in range'], ['cv2.findContours(mask, ...)', 'the outlines of the white patches'], ['cv2.boundingRect(blob)', 'the box around a patch: x, y, w, h']],
  },
  {
    slug: 'motion-camera', title: 'Motion Detector Camera', sessions: 1,
    objective: 'I can detect movement by comparing each picture with the one before, and save a photo only when something changes.',
    about: 'The PIR sensor in Module 2 said only "something moved". A camera can say <b>where</b> and keep a picture. The trick: turn each picture grey and blur it a little, then <b>subtract</b> the previous picture. Where nothing changed, the difference is almost 0. If more than a few percent of the pixels changed, something moved: save the photo. No AI model needed, just arithmetic on pixels.',
    learn: ['Grey pictures: one number per pixel', 'Blurring to hide camera noise (<code>GaussianBlur</code>)', '<code>cv2.absdiff</code>: how much each pixel changed', 'A percentage of changed pixels and a threshold', 'Keeping the previous picture in a variable'],
    applied: 'Security cameras, wildlife cameras and traffic counters use frame differences to decide when to record.',
    realLife: 'A wildlife camera in a forest saves photos only when an animal walks past, so its card lasts for weeks.',
    funFact: 'Tiger surveys in India use thousands of camera traps; the 2018–19 count used about 2.7 crore photos.',
    kit: [PI_KIT, CAMERA_KIT],
    wiring: [],
    safety: ['Tell people when a camera is recording. Never hide a camera to record people without their permission.'],
    code: `# A motion camera: compare each picture with the last one; save a photo when enough changes
from datetime import datetime
from pathlib import Path
import cv2
from codeai import Camera, show, draw_text

cam = Camera()
Path("motion").mkdir(exist_ok=True)
before = None
saved = 0

while True:
    frame = cam.read()
    grey = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    grey = cv2.GaussianBlur(grey, (21, 21), 0)      # blur hides the camera's tiny flickers
    if before is not None:
        diff = cv2.absdiff(before, grey)             # how much each pixel changed
        changed = (diff > 25).mean() * 100           # percent of pixels that changed a lot
        draw_text(frame, f"changed: {changed:.1f}%")
        if changed > 5:
            saved = saved + 1
            name = f"motion/{datetime.now():%H%M%S}-{saved}.jpg"
            cv2.imwrite(name, frame)
            print(f"Motion! {changed:.1f}% changed, saved {name}")
    before = grey
    if show(frame) == "q":
        break
`,
    runs: [{ camera: ['fruit-bowl.jpg', 'fruit-bowl.jpg', 'fruit-bowl.jpg', 'street.jpg', 'street.jpg'], cameraLimit: 5, counts: [[/Motion! \d+\.\d% changed, saved motion\/\d{6}-1\.jpg\n/g, 1], [/Motion!/g, 1]] }],
    plan: [{ title: 'Steps', say: 'Subtract one picture from the next.', steps: [
      'Run it with the camera pointing at a still scene. Wave a hand: watch the percentage.',
      'Add <code>show(diff * 5, "difference")</code> to see the changes as a picture.',
      'Find a good threshold: how many percent does a person walking make? A curtain moving? A light switching on?',
      'Make it save at most one photo every 3 seconds, so one visit does not make 50 photos.',
      'Open the 🐞 version and wave at it.',
    ] }],
    extraSections: `<section><h2>Practice without a camera</h2><p>${PRACTICE} Moving from one practice photo to the next looks like a big movement.</p></section>`,
    bug: {
      symptom: 'The percentage always says 0.0% and it never saves a photo, however much you wave.',
      hints: ['When is <code>before</code> set in the 🐞 version: before or after the comparison?'],
      answer: 'The 🐞 version sets <code>before = grey</code> <i>before</i> comparing, so it compares each picture with itself, and nothing ever changes. Keep the old picture until after the comparison, then replace it.',
      change: ['    if before is not None:', '    before = grey\n    if before is not None:'],
      run: { camera: ['fruit-bowl.jpg', 'fruit-bowl.jpg', 'street.jpg', 'street.jpg'], cameraLimit: 4, counts: [[/Motion!/g, 0]] },
    },
    challenges: ['Draw boxes around the changed areas (find contours in <code>diff &gt; 25</code>).', 'Watch only part of the picture, for example the doorway: compare only <code>grey[100:400, 200:450]</code>.', 'Switch on a Pi LED or the Uno\'s buzzer when there is motion.'],
    words: [['cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)', 'a grey picture: one number per pixel'], ['cv2.GaussianBlur(grey, (21, 21), 0)', 'blur, to hide noise'], ['cv2.absdiff(a, b)', 'how much each pixel changed'], ['(diff > 25).mean()', 'the fraction of pixels that changed by more than 25']],
  },
  {
    slug: 'face-finder', title: 'Face Finder on the Device', sessions: 1,
    objective: 'I can find faces with an AI model that runs on the Pi itself, and explain the difference between finding faces and recognising people.',
    about: 'Now a real AI model: <b>YuNet</b>, a small neural network trained on thousands of photos to find faces. It runs <b>on the Pi</b>: nothing goes to the internet. <code>FaceFinder().find(frame)</code> gives each face\'s box and a <b>score</b> (how sure it is). It finds faces; it does not know <i>whose</i> they are. That difference matters a lot for privacy.',
    learn: ['An AI model on the device (edge AI): fast, private, works offline', '<code>FaceFinder(min_score=0.7)</code> and <code>.find(frame)</code>', 'Boxes, scores and a threshold', 'Face <b>detection</b> (is there a face?) vs face <b>recognition</b> (whose face?)', 'Rules for cameras and faces: consent, no storing, no secret recording'],
    applied: 'Phone cameras focus on faces, video calls blur backgrounds around them, and some shops count visitors without knowing who they are.',
    realLife: 'Your phone camera draws a yellow box on faces before you take a photo: face detection, on the phone.',
    funFact: 'The YuNet model is only 230 KB: smaller than one photo from your phone, and it finds faces in a few milliseconds.',
    kit: [PI_KIT, CAMERA_KIT, BREADBOARD, 'Green LED + 220 Ω'],
    wiring: [['Green LED', '+ through 220 Ω / −', `${gpio(17)} / GND`]],
    safety: ['Only point the camera at people who agree. This program keeps no photos: keep it that way.'],
    code: `# Find faces on the device: no internet, no photos kept
from gpiozero import LED
from codeai import Camera, FaceFinder, show, draw_box, draw_text

cam = Camera()
finder = FaceFinder(min_score=0.7)      # 0.7: only faces it is quite sure of
someone = LED(17)                       # on when someone is in front of the camera
last = -1

while True:
    frame = cam.read()
    faces = finder.find(frame)
    for face in faces:
        draw_box(frame, face.x, face.y, face.w, face.h, f"face {face.score:.2f}")
    draw_text(frame, f"{len(faces)} face(s)")
    someone.value = len(faces) > 0
    if len(faces) != last:
        print(len(faces), "face(s)")
        last = len(faces)
    if show(frame) == "q":
        break
`,
    runs: [{ setup: 'watch(17)', camera: ['astronauts.jpg', 'fruit-bowl.jpg', 'astronauts.jpg'], cameraLimit: 3, expect: [/^3 face\(s\)\n0 face\(s\)\n3 face\(s\)\n/m, /PIN 17: 0 1 0 1( 0)?\n/] }],
    plan: [{ title: 'Steps', say: 'Finding a face is not knowing who it is.', steps: [
      'Run it. How far away can you stand and still be found? Side-on? With a hand over half your face?',
      'Change <code>min_score</code> to 0.9 and to 0.4. What changes?',
      'Make it count the most faces seen at once in a minute (a visitor counter that keeps only a number).',
      'Discuss: a school wants to take attendance by recognising faces. Who could be harmed? What would you ask before agreeing? Write three rules.',
      'Open the 🐞 version and run it on the fruit bowl practice photo.',
    ] }],
    extraSections: `<section><h2>Practice without a camera</h2><p>${PRACTICE} The astronauts photo is from NASA (public domain).</p></section>`,
    bug: {
      symptom: 'It finds "faces" in a bowl of fruit and on walls, and the LED is almost always on.',
      hints: ['What <code>min_score</code> does the 🐞 version use?', 'What does a score of 0.1 mean?'],
      answer: 'The 🐞 version uses <code>min_score=0.1</code>: it accepts anything the model is even 10% sure about, so patterns in fruit or walls count as faces (false positives). A higher threshold gives fewer false alarms but may miss real faces (false negatives): the same trade-off as a smoke alarm that is too sensitive or not sensitive enough.',
      change: ['FaceFinder(min_score=0.7)', 'FaceFinder(min_score=0.1)'],
      run: { setup: 'watch(17)', camera: ['fruit-bowl.jpg'], cameraLimit: 1, expect: [/^[1-9] face\(s\)\n/m] },
    },
    challenges: ['Blur every face before showing the picture (<code>cv2.GaussianBlur</code> on <code>frame[y:y+h, x:x+w]</code>): a privacy camera.', 'Use the face\'s centre to turn the servo, like the colour tracker: a camera that keeps you in the picture.', 'Measure how long the model takes per picture with <code>time.perf_counter()</code>.'],
    words: [['FaceFinder(min_score=0.7)', 'the face model, keeping only scores of 0.7 or more'], ['finder.find(frame)', 'a list of faces: .x .y .w .h .score'], ['edge AI', 'AI that runs on the device, not on the internet'], ['false positive', 'it says "face" where there is none']],
  },
  {
    slug: 'object-finder', title: 'Object Finder: 80 Everyday Things', sessions: 1,
    objective: 'I can find and count everyday objects with an AI model on the Pi, and measure whether it is fast enough.',
    about: '<b>NanoDet</b> is an AI model trained on the COCO collection of photos to find 80 kinds of things: people, bicycles, cups, bottles, phones, dogs, chairs… <code>ObjectFinder().find(frame)</code> gives a label, a score and a box for each. On a Pi this takes a fraction of a second: you will measure exactly how much, because a smart device must be fast enough for its job.',
    learn: ['Object detection: what and where, for many things at once', 'The 80 COCO labels, and what a model cannot know outside them', 'Counting with a list: <code>names.count("person")</code>', 'Speed: pictures per second with <code>time.perf_counter()</code>', 'Is it fast enough for the job? (a door counter vs a self-driving car)'],
    applied: 'Traffic cameras count cars and bikes, shops count empty shelves, and farms count animals with object detectors.',
    realLife: 'Some city cameras count vehicles at junctions to change the traffic-light timings.',
    funFact: 'The COCO collection has more than 200 000 labelled photos and 1.5 million outlined objects, all drawn by people.',
    kit: [PI_KIT, CAMERA_KIT, 'A few everyday objects: a cup, a bottle, a book, a phone'],
    wiring: [],
    code: `# Find everyday things on the device, and measure how fast the Pi thinks
import time
from codeai import Camera, ObjectFinder, show, draw_box, draw_text

cam = Camera()
finder = ObjectFinder(min_score=0.4)
watch_for = "person"        # try: cup, bottle, cell phone, book, chair, dog, cat

while True:
    frame = cam.read()
    start = time.perf_counter()
    things = finder.find(frame)
    speed = 1 / (time.perf_counter() - start)        # pictures per second
    for t in things:
        draw_box(frame, t.x, t.y, t.w, t.h, f"{t.label} {t.score:.2f}")
    names = [t.label for t in things]
    draw_text(frame, f"{speed:.1f} pictures/second")
    print(f"{speed:5.1f}/s", ", ".join(names) or "nothing")
    if watch_for in names:
        print("   ", names.count(watch_for), watch_for)
    if show(frame) == "q":
        break
`,
    runs: [{ camera: ['street.jpg', 'fruit-bowl.jpg', 'astronauts.jpg'], cameraLimit: 3, expect: [/^ *[\d.]+\/s .*bicycle/m, /^ *[\d.]+\/s .*apple/m, /^ *[\d.]+\/s .*person/m, /^ {4}\d person\n/m] }],
    plan: [{ title: 'Steps', say: 'What, where, and how fast.', steps: [
      'Run it. Hold up a cup, a bottle, a phone, a book. Which does it find easily? Which not?',
      'Write down the pictures per second. Compare with another team\'s Pi (a Pi 4 and a Pi 5 differ a lot).',
      'Find something it gets wrong. Why might it? (Is the thing one of the 80 labels? Is the light poor? Is it seen from an odd angle?)',
      'Change <code>watch_for</code> and make the Pi\'s LED come on when it sees that thing.',
      'Open the 🐞 version and point it at a person or a cup.',
    ] }],
    extraSections: `<section><h2>Practice without a camera</h2><p>${PRACTICE}</p></section>`,
    bug: {
      symptom: 'It always says "nothing", even with a person or a cup right in front of the camera.',
      hints: ['What <code>min_score</code> does the 🐞 version ask for?', 'Look at the scores the working version prints in its boxes: how high do they get?'],
      answer: 'The 🐞 version asks for <code>min_score=0.9</code>. This small model is rarely 90% sure, even when it is right (most scores are 0.4–0.8), so it keeps nothing. A threshold must suit the model: look at real scores first, then choose.',
      change: ['ObjectFinder(min_score=0.4)', 'ObjectFinder(min_score=0.9)'],
      run: { camera: ['street.jpg', 'fruit-bowl.jpg'], cameraLimit: 2, counts: [[/\/s nothing\n/g, 2]] },
    },
    challenges: ['Count people over a minute and print the most seen at once.', 'Only look at every third picture: how much faster does the program feel? What is lost?', 'Make a "tidy desk" checker: warn when it sees a cup or a bottle on the desk.'],
    words: [['ObjectFinder(min_score=0.4)', 'the object model (80 kinds of things)'], ['t.label, t.score', 'what it is, how sure'], ['names.count("person")', 'how many times "person" is in the list'], ['time.perf_counter()', 'a precise stopwatch']],
  },
  {
    slug: 'teach-the-pi', title: 'Teach the Pi: Your Own Image Classifier', sessions: 2,
    objective: 'I can collect my own labelled photos, train a classifier on the Pi, test it honestly and use it live.',
    about: 'The object finder knows 80 things, chosen by other people. Now you teach the Pi <b>your</b> things. Part 1 collects photos of each label into folders. Part 2 turns every photo into 1280 numbers with <b>MobileNetV2</b> (a model that has learned what pictures look like), then trains a <b>k-nearest-neighbours</b> classifier on those numbers with <b>scikit-learn</b>: a new photo gets the label of the 3 training photos most like it. It tests on photos it did not learn from, then names what the camera sees, live.',
    learn: ['Collecting a dataset: one folder per label, variety in every label', 'Features: 1280 numbers that describe a photo (<code>ImageFeatures().of(frame)</code>)', 'Transfer learning: reuse a big model, train only a small one', 'Train / test split, accuracy, and <code>predict_proba</code> (how sure)', 'Why a model trained on your desk may fail on another desk'],
    applied: 'Recycling machines sort plastic from cans, and farmers\' apps spot sick leaves, with small classifiers trained on their own photos.',
    realLife: 'A shop\'s self-checkout that recognises loose vegetables was trained on photos of those vegetables.',
    funFact: 'MobileNetV2 learned from 1.2 million ImageNet photos; your classifier reuses that and needs only about 20 photos per label.',
    kit: [PI_KIT, CAMERA_KIT, '2 or 3 kinds of objects to tell apart (pens, bottle caps, leaves…) and an empty background for an "empty" label'],
    wiring: [],
    photos: DATASET,
    code: `# Teach the Pi, part 2: learn from your photos, test honestly, then use it live
from pathlib import Path
import cv2
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from codeai import Camera, ImageFeatures, show, draw_text

features = ImageFeatures()        # MobileNetV2: 1280 numbers per photo
X, y = [], []
for folder in sorted(Path("dataset").iterdir()):
    for photo in sorted(folder.glob("*.jpg")):
        X.append(features.of(cv2.imread(str(photo))))
        y.append(folder.name)          # the folder's name is the label
print(len(X), "photos,", len(set(y)), "labels:", sorted(set(y)))

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=1)
model = KNeighborsClassifier(n_neighbors=3)
model.fit(X_train, y_train)
print("Test accuracy:", round(model.score(X_test, y_test) * 100), "%")

cam = Camera()
while True:
    frame = cam.read()
    f = features.of(frame)
    label = model.predict([f])[0]
    sure = model.predict_proba([f]).max()
    draw_text(frame, f"{label} ({sure:.0%})")
    print(label, f"{sure:.0%}")
    if show(frame) == "q":
        break
`,
    runs: [{ camera: ['astronauts.jpg', 'street.jpg'], cameraLimit: 2, expect: [/24 photos, 3 labels: \['fruit', 'people', 'street'\]\n/, /Test accuracy: 100 %\n/, /^people 100%\n/m, /^street 100%\n/m] }],
    extraPrograms: [{
      file: 'collect.py', title: 'Part 1: collect.py (Session 25)',
      about: 'Collects 20 photos for each label you type, into <code>dataset/&lt;label&gt;/</code>. Run it once per session; it adds to what is there.',
      code: `# Teach the Pi, part 1: collect photos for each label
import time
from pathlib import Path
from codeai import Camera, show, draw_text

cam = Camera()
while True:
    label = input("Label (for example: pen, cap, empty), or just Enter to stop: ").strip().lower()
    if not label:
        break
    folder = Path("dataset") / label
    folder.mkdir(parents=True, exist_ok=True)
    start = len(list(folder.glob("*.jpg")))
    print("Hold it in front of the camera. Move it a little between photos.")
    for i in range(20):
        frame = cam.read()
        cam.photo(folder / f"{start + i + 1:03d}.jpg", frame)
        draw_text(frame, f"{label}: {i + 1}/20")
        show(frame)
        time.sleep(0.3)
    print("Saved 20 photos of", label, "- now", start + 20)
print("Labels:", sorted(p.name for p in Path("dataset").iterdir()))
`,
      runs: [{ inputs: ['fruit', 'street', ''], speed: 20, camera: [...Array(20).fill('fruit-bowl.jpg'), ...Array(20).fill('street.jpg')], photos: {}, expect: [/Saved 20 photos of fruit - now 20\n/, /Saved 20 photos of street - now 20\n/, /Labels: \['fruit', 'street'\]\n/], made: ['dataset/fruit/020.jpg', 'dataset/street/001.jpg'] }],
    }],
    plan: [
      { title: 'Part 1', say: 'A model is only as good as its examples.', steps: [
        'Choose 2 or 3 things to tell apart, plus "empty" (nothing there). Run <code>collect.py</code> and collect 20 photos of each.',
        'Variety: move the object, turn it, change the distance, some photos in shade. Look through the folders: delete blurry ones.',
        'Each partner collects one more set of 20 for each label, in a different spot of the room.',
      ] },
      { title: 'Part 2', say: 'Train, test honestly, then use it.', steps: [
        'Run the main program (part 2). Write down the test accuracy.',
        'Use it live. Find something it gets wrong. Is it unsure (a low %) when it is wrong?',
        'Honest test: move to another table with different light and try 20 times. Record truth and answer. Is it as good as the test accuracy said?',
        'Add 20 photos from the new place and train again. Better?',
        'Open the 🐞 version. How many labels does it think there are?',
      ] },
    ],
    extraSections: `<section><h2>Practice without a camera</h2><p>${PRACTICE} The practice run teaches it three labels from the three practice photos: far too little variety for real use, but enough to see every step work.</p></section>`,
    bug: {
      symptom: 'It finds labels called 001, 002, 003… instead of your labels, and the test accuracy is very low.',
      hints: ['Where does each photo\'s label come from in the 🐞 version?', 'What is <code>photo.stem</code> for <code>dataset/pen/003.jpg</code>?'],
      answer: 'The 🐞 version labels each photo with <code>photo.stem</code>, the file name without <code>.jpg</code> (001, 002…), so photo 001 of a pen and photo 001 of a cap get the same "label", and the real labels are lost. The label must come from the folder: <code>folder.name</code>. Always print your labels before training.',
      change: ['        y.append(folder.name)          # the folder\'s name is the label', '        y.append(photo.stem)          # the folder\'s name is the label'],
      run: { camera: ['astronauts.jpg'], cameraLimit: 1, expect: [/24 photos, 8 labels: \['001', '002'/] },
    },
    challenges: ['Save the trained model with <code>joblib.dump(model, "model.joblib")</code> and load it in a separate "use" program, so it does not train every time.', 'Only say a label when it is at least 70% sure; otherwise say "not sure".', 'Drive the Uno from the label: LED 8 for one thing, LED 9 for another (a sorting machine\'s eyes).'],
    words: [['ImageFeatures().of(frame)', '1280 numbers that describe the picture'], ['folder.name', 'the folder\'s name: the label'], ['KNeighborsClassifier(n_neighbors=3)', 'answer like the 3 most similar photos'], ['model.predict_proba([f]).max()', 'how sure it is, 0 to 1'], ['transfer learning', 'reuse what a big model learned']],
  },
];

// ---- Capstone: a smart device ------------------------------------------------------------------
export const CAPSTONE_3A = {
  slug: 'smart-device', title: 'Capstone: Your Smart Device', sessions: 4,
  objective: 'I can design, build, test honestly and present a smart device that sees with AI on the Pi, acts through the Uno, keeps a log and starts by itself.',
  about: 'Everything from Stage 3A in one device that solves a real problem. It must <b>see</b> with AI on the Pi (objects, faces, colours, motion or your own classifier), <b>act</b> in the world through the Uno or the Pi\'s pins, <b>remember</b> in a log, <b>start at power-on</b>, and respect people\'s <b>privacy</b>. The starter program watches for one kind of thing and acts when it has been seen in three pictures in a row (so one wrong picture does not trigger it). Change it into your own device.',
  learn: ['Defining a problem and who the device is for', 'Choosing the AI that fits: colour, motion, objects, faces or your own classifier', 'A trigger that needs several pictures in a row (fewer false alarms)', 'An honest real-world test: 20 trials, truth vs device', 'A device card: what it does, how well, what it must never be used for'],
  applied: 'Smart cameras in farms, factories, clinics and cities are built the same way: sensor, model, action, log, and rules for privacy.',
  realLife: 'Elephant warning systems near some Indian railway lines and villages use cameras and AI to warn people when elephants come close.',
  funFact: 'Many winning ATL Marathon (Atal Tinkering Labs) projects are small smart devices built by school teams like yours.',
  kit: [PI_KIT, CAMERA_KIT, UNO_KIT, 'The parts your device needs (LEDs, buzzer, servo, sensors from earlier lessons)', 'Cardboard, tape and craft material for a case'],
  wiring: [['Green LED (starter)', '+ through 220 Ω / −', 'Uno pin 8 / GND'], ['Passive buzzer (starter)', '+ / −', 'Uno pin 6 / GND']],
  code: `# Smart device starter: watch for one kind of thing, act, and keep a log
import csv
from datetime import datetime
from codeai import Camera, ObjectFinder, Uno, show, draw_box, draw_text

WATCH_FOR = "person"     # what your device looks for (one of the 80 labels)
NEEDED = 3               # seen in this many pictures in a row = really there
KEEP_PHOTOS = False      # True only with everyone's permission, and never for "person"

cam = Camera()
finder = ObjectFinder(min_score=0.45)
uno = Uno()
streak = 0
alarm = False
log = open("device-log.csv", "a", newline="")
writer = csv.writer(log)

def note(event):
    writer.writerow([datetime.now().isoformat(timespec="seconds"), WATCH_FOR, event])
    log.flush()
    print(WATCH_FOR, event)

while True:
    frame = cam.read()
    found = [t for t in finder.find(frame) if t.label == WATCH_FOR]
    streak = streak + 1 if found else 0
    for t in found:
        draw_box(frame, t.x, t.y, t.w, t.h, f"{t.label} {t.score:.2f}")
    if streak >= NEEDED and not alarm:
        alarm = True
        uno.digital_write(8, 1)
        uno.tone(6, 880)
        note("seen")
        if KEEP_PHOTOS and WATCH_FOR != "person":
            cam.photo()
    elif streak == 0 and alarm:
        alarm = False
        uno.digital_write(8, 0)
        uno.no_tone(6)
        note("gone")
    draw_text(frame, f"{WATCH_FOR}: {'SEEN' if alarm else 'watching'} ({streak} in a row)")
    if show(frame) == "q":
        break
`,
  runs: [{ uno: true, camera: ['fruit-bowl.jpg', 'astronauts.jpg', 'astronauts.jpg', 'fruit-bowl.jpg', 'astronauts.jpg', 'astronauts.jpg', 'astronauts.jpg', 'fruit-bowl.jpg'], cameraLimit: 8, expect: [/^person seen\nperson gone\n$/m], counts: [[/person seen/g, 1]], made: ['device-log.csv'] }],
  plan: [
    { title: 'Part 1', say: 'A real problem, a real user.', steps: [
      'In your team, list problems around you that a seeing device could help with. Choose one. Who is it for? Talk to that person if you can.',
      'Fill in the plan: what it sees, which AI, what it does (Uno / Pi parts), what it logs, where it will stand, and the privacy rules.',
      'Draw the system: camera, Pi, Uno, parts, power, and the program\'s loop. Show your teacher before building.',
    ] },
    { title: 'Part 2', say: 'Build it, a piece at a time.', steps: [
      'Start from the starter program, or from a lesson program (colour tracker, motion camera, your own classifier). Change one thing at a time and test after each change.',
      'Build the case. Keep the Pi\'s air holes open (it gets warm when the AI runs).',
      'Make it start at power-on (cron <code>@reboot</code>, as in Make It a Device) and add the safe-shutdown button.',
    ] },
    { title: 'Part 3', say: 'Test it honestly, where it will be used.', steps: [
      'Put it where it will really be used. Do 20 trials: write down what was really there, what the device did, and the light.',
      'Count: how many right, false alarms, missed. Is it good enough for its user? What would make it fail?',
      'Improve one thing (threshold, NEEDED, more training photos, better light), then test again.',
    ] },
    { title: 'Part 4', say: 'Show it, explain it, own its limits.', steps: [
      'Write the device card (below).',
      'Present: the problem, a live demo, your test results, one thing that went wrong and how you fixed it, and your privacy rules.',
      'Give feedback to two other teams with the rubric.',
    ] },
  ],
  extraSections: `<section><h2>Ideas</h2><ul><li><b>Bird feeder counter</b>: counts birds per hour (object "bird"), no photos of people.</li><li><b>Parking space watcher</b>: a web page shows free or taken (object "car", or colour).</li><li><b>Smart dustbin</b>: your own classifier sorts wet / dry / plastic and points a servo at the right bin.</li><li><b>Plant guard</b>: soil moisture on the Uno, a camera checks leaf colour, a buzzer when it needs water.</li><li><b>Queue counter</b>: counts people waiting (only numbers, never photos) and shows them on a dashboard.</li><li><b>Desk tidy coach</b>: warns when a cup or bottle stands next to the laptop.</li></ul></section>
<section><h2>Device card</h2><table><tr><td><b>Name and purpose</b></td><td>What it does, for whom, where.</td></tr><tr><td><b>What it sees</b></td><td>The AI used and what it was trained on (yours, or which collection).</td></tr><tr><td><b>How well</b></td><td>Your 20-trial test: right, false alarms, missed; the conditions.</td></tr><tr><td><b>When it fails</b></td><td>Light, distance, angles, things it confuses.</td></tr><tr><td><b>Privacy</b></td><td>What it records, what it never records, who can see the log.</td></tr><tr><td><b>Must not be used for</b></td><td>At least one use that would be unfair or unsafe.</td></tr></table></section>
<section><h2>Rubric (1–4 for each)</h2><table><tr><th>Skill</th><th>4 looks like</th></tr><tr><td>Problem breakdown</td><td>A real user and problem; the system drawn as parts and steps.</td></tr><tr><td>Algorithm design</td><td>A clear loop; a trigger that avoids false alarms; starts at power-on.</td></tr><tr><td>Debugging</td><td>Problems found by testing one change at a time, and explained.</td></tr><tr><td>Testing the AI</td><td>20 honest trials where it will be used; numbers reported, limits admitted.</td></tr><tr><td>Explaining</td><td>A device card a stranger can understand, with privacy rules.</td></tr></table></section>`,
  challenges: ['Add the web dashboard from Module 3 so the device can be checked from a phone.', 'Run your own classifier instead of the object finder.', 'Make the device send a daily summary line to its log at midnight.'],
  words: [['streak', 'how many pictures in a row it has been seen'], ['NEEDED', 'the trigger: seen this many times in a row'], ['device card', 'what it does, how well, and its limits'], ['honest test', 'trials where and how it will really be used']],
};

export const ALL_PI_3A = [...MEET_PI, ...GPIO, ...TEAM, ...VISION, CAPSTONE_3A];
