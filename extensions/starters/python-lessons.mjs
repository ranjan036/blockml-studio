// CODE AI Level 4, Stage 4A (Class 10): the Python lessons, as data. build-stage4a.mjs turns
// them into pages; test/python-lessons.test.js runs every program (and every fix-the-bug
// version) in real Python and checks what the page promises.
//
// A lesson: slug, title, sessions (how many), objective, about, learn, applied, realLife,
// funFact, code, files {name: text} with fileNotes [[name, what it is]], runs (each:
// inputs for input(), setup Python run first, expect / notExpect regexes, charts),
// output (shown on the page = the first run's output, checked by the test), plan
// (the sessions: {title, say, steps}), bug {symptom, hints, answer, change: [right, wrong],
// run: {inputs, expect, error}}, challenges, words.
// Every data file here is practice data invented for the lessons (seeded, so it is the same
// on every build); the pages say so.
import { seeded } from './python-lab.mjs';

const r1 = (x) => Math.round(x * 10) / 10;

// ---- practice data --------------------------------------------------------------------
function classSurvey() {
  const rnd = seeded(2026);
  const names = ['Asha', 'Bikash', 'Riya', 'Nayan', 'Jyoti', 'Dhruba', 'Ankita', 'Mridul', 'Priyanka', 'Rahul',
    'Bornali', 'Pranjal', 'Kabita', 'Hiren', 'Deepshikha', 'Manash', 'Rupjyoti', 'Pallavi', 'Tanmoy', 'Moitri',
    'Siddharth', 'Gitanjali', 'Abhijit', 'Rashmi', 'Kaushik', 'Nilakshi', 'Arup', 'Smita', 'Debajit', 'Plabita',
    'Jintu', 'Barsha', 'Rituraj', 'Nisha', 'Utpal', 'Monalisa'];
  const subjects = ['Maths', 'Science', 'English', 'Assamese', 'Computer', 'Social Science'];
  const rows = ['name,roll_no,class,height_cm,sleep_hours,screen_hours,books_per_month,favourite_subject'];
  let i = 0;
  for (const [cls, count, height] of [[8, 14, 150], [9, 12, 155], [10, 10, 160]]) {
    for (let k = 1; k <= count; k++) {
      const screen = r1(1 + rnd() * 5);
      const sleep = r1(Math.min(10, Math.max(5, 9.3 - 0.5 * screen + (rnd() - 0.5) * 2.6)));
      const h = Math.round(height + (rnd() - 0.5) * 18);
      const books = Math.floor(rnd() * 7);
      rows.push(`${names[i]},${cls * 100 + k},${cls},${h},${sleep},${screen},${books},${subjects[Math.floor(rnd() * subjects.length)]}`);
      i++;
    }
  }
  return rows.join('\n') + '\n';
}

function weather() {
  const rnd = seeded(1); // chosen so the test score is below the training score, as it usually is
  const rows = ['day,humidity,clouds,rain_tomorrow'];
  for (let d = 1; d <= 80; d++) {
    const humidity = Math.round(45 + rnd() * 53);
    const clouds = Math.max(0, Math.min(8, Math.round((humidity - 40) / 7 + (rnd() - 0.5) * 3)));
    const rain = humidity + (rnd() - 0.5) * 24 > 78 ? 'yes' : 'no';
    rows.push(`${d},${humidity},${clouds},${rain}`);
  }
  return rows.join('\n') + '\n';
}

function plantGrowth() {
  const rnd = seeded(5);
  const rows = ['day,height_cm'];
  for (let d = 0; d <= 28; d += 2) rows.push(`${d},${r1(2 + 0.6 * d + (rnd() - 0.5) * 1.2)}`);
  return rows.join('\n') + '\n';
}

function sensorLog() {
  const rnd = seeded(9);
  const rows = ['time_s,light'];
  for (let t = 0; t < 600; t += 5) {
    let light = t < 200 ? 760 : Math.max(120, 760 - (t - 200) * (640 / 300));
    light += (rnd() - 0.5) * 30;
    if (t === 120) light = 240; // a hand passed over the sensor
    rows.push(`${t},${Math.round(light)}`);
  }
  return rows.join('\n') + '\n';
}

function stationLog() {
  const rnd = seeded(31);
  const rows = ['time_s,soil,water'];
  for (let t = 0; t < 600; t += 5) {
    const soil = t < 60 ? 280 : Math.min(820, 280 + (t - 60) * 2.25);
    const water = t < 240 ? 0 : Math.min(900, (t - 240) * 3.5);
    rows.push(`${t},${Math.round(soil + (rnd() - 0.5) * 20)},${Math.max(0, Math.round(water + (rnd() - 0.5) * 20))}`);
  }
  return rows.join('\n') + '\n';
}

export const DATA = {
  survey: classSurvey(),
  weather: weather(),
  plant: plantGrowth(),
  sensor: sensorLog(),
  station: stationLog(),
};
const INVENTED = 'practice data invented for this lesson';

// ---- Module 1: Python basics ----------------------------------------------------------
export const BASICS = [
  {
    slug: 'hello-python', title: 'Hello, Python!', sessions: 1,
    objective: 'I can run a Python program, change it, and read an error message as a clue.',
    about: 'Until now you built programs from blocks. Python is the same thinking, typed as words: one of the most used programming languages in the world, and the language most AI is written in. Today: the Python Lab, <code>print</code>, comments, maths, and what happens when you make a typing slip.',
    learn: ['Open the Python Lab, run a program, change it', '<code>print()</code> shows text and numbers', 'Text goes in quote marks; numbers do not', 'A <code>#</code> comment is a note for people: Python skips it', 'An error message tells you the line and the kind of mistake'],
    applied: 'Every Python program starts like this, from a school project to the code that trains an AI model.',
    realLife: 'Scientists at ISRO use Python to work with data from satellites.',
    funFact: 'Python is named after a British comedy show, <i>Monty Python</i>, not after the snake.',
    code: `# My first Python program
print("Hello, Python!")
print("I am learning to code at CODE AI.")
print(7 * 6)
print("7 x 6 =", 7 * 6)
`,
    runs: [{ expect: [/^Hello, Python!\nI am learning to code at CODE AI\.\n42\n7 x 6 = 42\n$/] }],
    output: 'Hello, Python!\nI am learning to code at CODE AI.\n42\n7 x 6 = 42\n',
    plan: [{ title: 'Session 1', say: 'Blocks and Python are the same ideas: a <b>say</b> block is <code>print</code>, a number block is a number. Only now we type.', steps: [
      'Open the program in the Python Lab and press <b>Run</b>. Compare the output with the program line by line.',
      'Change the second line to print your own name and school. Run again.',
      'Add a line that prints how many days are in 12 weeks (use <code>*</code>).',
      'Make a mistake on purpose: delete one quote mark and Run. Read the red message: which line? What does the yellow box say?',
      'Put a <code>#</code> in front of a line and Run. What changed?',
      'Save your program with <b>Save .py</b>.',
    ] }],
    bug: {
      symptom: 'The program stops before printing anything and shows a red SyntaxError.',
      hints: ['Which line does the error name?', 'Look at the quote marks on that line: how many are there?'],
      answer: 'The text on line 2 has no closing quote mark: <code>print("Hello, Python!)</code>. Add <code>"</code> before the bracket. Python reads the whole program before running it, so one slip stops everything.',
      change: ['print("Hello, Python!")', 'print("Hello, Python!)'],
      run: { error: 'SyntaxError' },
    },
    challenges: ['Print a box made of <code>*</code> characters, 5 lines high.', 'Print how many seconds are in a day (<code>60 * 60 * 24</code>).', 'What does <code>print("5" + "5")</code> show, and why is it not 10?'],
    words: [['print( )', 'shows something in the output'], ['"text"', 'a string: text in quote marks'], ['#', 'a comment: a note Python skips'], ['* / + -', 'times, divide, plus, minus']],
  },
  {
    slug: 'name-card', title: 'Variables and Input: Name Card', sessions: 1,
    objective: 'I can store values in variables, ask the user with input(), and turn text into a number.',
    about: 'A variable is a named box for a value, like the variables you made in blocks. <code>input()</code> asks the person a question and gives back what they typed, always as text. To do maths with it, turn it into a number with <code>int()</code>.',
    learn: ['Make a variable with <code>=</code>', 'Ask a question with <code>input()</code>', '<code>int()</code> turns text like "14" into the number 14', 'Text and numbers are different types'],
    applied: 'Every form on a website, every login and every quiz app takes input and stores it in variables.',
    realLife: 'A railway ticket machine asks for your station, stores it, and uses it to work out the fare.',
    funFact: 'In Python, <code>"14" * 3</code> is <code>"141414"</code> but <code>14 * 3</code> is 42. The type changes what the maths means.',
    code: `name = input("What is your name? ")
age = int(input("How old are you? "))
city = "Guwahati"

print("Hello,", name)
print("Next year you will be", age + 1)
print(name, "lives in", city)
print("In 10 years:", age + 10)
`,
    runs: [{ inputs: ['Asha', '14'], expect: [/Hello, Asha\nNext year you will be 15\nAsha lives in Guwahati\nIn 10 years: 24/] }],
    output: 'What is your name? Asha\nHow old are you? 14\nHello, Asha\nNext year you will be 15\nAsha lives in Guwahati\nIn 10 years: 24\n',
    plan: [{ title: 'Session 2', steps: [
      'Run the program. Type your name and age in the yellow box.',
      'Change <code>city</code> to your town. Run again.',
      'Add a question: <i>"What is your favourite food?"</i> and print a sentence that uses the answer.',
      'Ask for the year you were born and print how old you will be in 2030.',
      'Open the 🐞 version and find out why it breaks.',
    ] }],
    bug: {
      symptom: 'After typing the age, the program stops with <i>TypeError: can only concatenate str (not "int") to str</i>.',
      hints: ['What type does <code>input()</code> always give back?', 'Compare line 2 with the working program.'],
      answer: 'Line 2 is <code>age = input(…)</code>, so <code>age</code> is the text "14" and <code>age + 1</code> mixes text with a number. Wrap it: <code>age = int(input("How old are you? "))</code>.',
      change: ['age = int(input("How old are you? "))', 'age = input("How old are you? ")'],
      run: { inputs: ['Asha', '14'], error: 'TypeError' },
    },
    challenges: ['Ask for two numbers and print their sum, difference and product.', 'Ask for a price and print it with 18% GST added.', 'What happens if someone types <i>fourteen</i>? (We fix that kind of problem later.)'],
    words: [['name = "Asha"', 'a variable: a named value'], ['input("question")', 'asks; gives back text'], ['int( )', 'turns text into a whole number'], ['str( )', 'turns a number into text']],
  },
  {
    slug: 'unit-converter', title: 'Numbers and Maths: Unit Converter', sessions: 1,
    objective: 'I can write formulas in Python and use round, // and %.',
    about: 'Python is a very good calculator. Today you write two converters: Celsius to Fahrenheit, and centimetres to feet and inches. On the way: decimals with <code>float()</code>, <code>round()</code>, whole-number division <code>//</code> and the remainder <code>%</code>.',
    learn: ['<code>float()</code> for numbers with a decimal point', 'The order of operations: * and / before + and -', '<code>round(x, 1)</code> keeps one decimal', '<code>//</code> divides and drops the remainder; <code>%</code> gives the remainder'],
    applied: 'Weather apps, cooking apps and engineering software convert units all the time.',
    realLife: 'In 1999 a NASA space probe was lost at Mars because one team used inches and another used centimetres.',
    funFact: '−40 °C is the same as −40 °F: the only temperature where both scales agree.',
    code: `# Temperature: Celsius to Fahrenheit
c = float(input("Temperature in °C: "))
f = c * 9 / 5 + 32
print(c, "°C is", round(f, 1), "°F")

# Length: centimetres to feet and inches
cm = int(input("Your height in cm: "))
inches = round(cm / 2.54)
feet = inches // 12
left = inches % 12
print(cm, "cm is about", feet, "feet", left, "inches")
`,
    runs: [{ inputs: ['30', '160'], expect: [/30\.0 °C is 86\.0 °F/, /160 cm is about 5 feet 3 inches/] }, { inputs: ['-40', '100'], expect: [/-40\.0 °C is -40\.0 °F/] }],
    output: 'Temperature in °C: 30\n30.0 °C is 86.0 °F\nYour height in cm: 160\n160 cm is about 5 feet 3 inches\n',
    plan: [{ title: 'Session 3', steps: [
      'Run it with today\'s temperature and your height.',
      'Check the program with a number you know: 100 °C should be 212 °F, 0 °C should be 32 °F.',
      'Work out by hand: 63 inches. How many feet (<code>63 // 12</code>) and inches left (<code>63 % 12</code>)?',
      'Add a third converter: kilometres to miles (1 mile = 1.609 km).',
      'Fix the 🐞 version: test it with 0 °C.',
    ] }],
    bug: {
      symptom: '0 °C comes out as 57.6 °F. Water freezes at 32 °F, so something is wrong.',
      hints: ['Test with 0: what should the answer be?', 'Which does Python do first: + or *?'],
      answer: 'The formula is written <code>c + 32 * 9 / 5</code>, so Python works out <code>32 * 9 / 5</code> first. The right order is <code>c * 9 / 5 + 32</code>. Testing with a value you know is how engineers catch this.',
      change: ['f = c * 9 / 5 + 32', 'f = c + 32 * 9 / 5'],
      run: { inputs: ['0', '160'], expect: [/0\.0 °C is 57\.6 °F/] },
    },
    challenges: ['Convert the other way: °F to °C.', 'Turn a number of seconds (e.g. 4000) into hours, minutes and seconds with <code>//</code> and <code>%</code>.', 'Is a number even? <code>n % 2</code> tells you: try it.'],
    words: [['float( )', 'a number with a decimal point'], ['round(x, 1)', 'round to 1 decimal place'], ['//', 'divide, drop the remainder'], ['%', 'the remainder after dividing']],
  },
  {
    slug: 'river-watch', title: 'Decisions: River Watch', sessions: 1,
    objective: 'I can make a program choose with if, elif and else, and combine tests with and.',
    about: 'Every monsoon, rivers in Assam rise. A warning system compares the river level with set levels and decides what to say. You write one: <code>if</code>, <code>elif</code> (else if) and <code>else</code>, like the if-else blocks, but the order of the tests matters.',
    learn: ['<code>if</code> / <code>elif</code> / <code>else</code> and the colon <code>:</code>', 'Indentation: the lines inside an if are pushed in 4 spaces', 'Comparisons: <code>&gt;= &lt; ==</code>', 'Joining tests with <code>and</code>', 'Why the biggest test goes first'],
    applied: 'Flood warning services, smoke alarms and banking apps all decide with if-tests like these.',
    realLife: 'Flood warnings compare measured river levels with a "warning level" and a "danger level" set for each place.',
    funFact: 'The Brahmaputra is one of the widest rivers in the world: in places it is about 10 km across in the monsoon.',
    code: `# A pretend river gauge for this lesson: warning from 6 m, danger from 8 m
level = float(input("River level today (metres): "))

if level >= 8:
    print("DANGER: move to higher ground!")
elif level >= 6:
    print("WARNING: keep watching the river.")
else:
    print("Normal: the river is safe today.")

if level >= 6 and level < 8:
    print("Tip: keep school bags and documents in a high place.")
`,
    codeNote: 'The levels in this program are made up for practice; real warning levels are different for every river gauge.',
    runs: [
      { inputs: ['8.5'], expect: [/DANGER/], notExpect: [/WARNING|Tip/] },
      { inputs: ['6.2'], expect: [/WARNING/, /Tip/] },
      { inputs: ['3'], expect: [/Normal/] },
    ],
    output: 'River level today (metres): 6.2\nWARNING: keep watching the river.\nTip: keep school bags and documents in a high place.\n',
    outputRun: 1,
    plan: [{ title: 'Session 4', say: 'Test a decision program with one value from every case, and the edges: 6 and 8 exactly.', steps: [
      'Run with 3, 6.2 and 8.5. Then try exactly 6 and exactly 8.',
      'Draw the decision as a flowchart (like the Stage 1A night lamp).',
      'Add a fourth level: <i>"EXTREME"</i> from 10 m. Where must the new test go?',
      'Open the 🐞 version. Which level never prints?',
    ] }],
    bug: {
      symptom: 'At 8.5 m the program says only WARNING, never DANGER.',
      hints: ['Follow the program with 8.5 by hand, line by line.', 'Is 8.5 &gt;= 6? Then which branch runs, and are the others even looked at?'],
      answer: 'The tests are in the wrong order: <code>if level &gt;= 6</code> comes first, and 8.5 passes it, so the <code>elif level &gt;= 8</code> is never reached. Put the biggest test first.',
      change: ['if level >= 8:\n    print("DANGER: move to higher ground!")\nelif level >= 6:\n    print("WARNING: keep watching the river.")', 'if level >= 6:\n    print("WARNING: keep watching the river.")\nelif level >= 8:\n    print("DANGER: move to higher ground!")'],
      run: { inputs: ['8.5'], expect: [/WARNING/], notExpect: [/DANGER/] },
    },
    challenges: ['Ask for the rain in mm today and warn above 100 mm.', 'A school-day checker: if it is Sunday <i>or</i> a holiday, print "No school".', 'Write a grade program: 90+ A, 75+ B, 60+ C, else D.'],
    words: [['if / elif / else', 'choose one branch'], [':', 'ends an if, elif, else, for, while or def line'], ['>= <= == !=', 'at least, at most, equal, not equal'], ['and / or / not', 'join or flip tests']],
  },
  {
    slug: 'times-tables', title: 'Loops: Times Tables and Totals', sessions: 1,
    objective: 'I can repeat with a for loop and range, and add up a total in a loop.',
    about: 'The repeat block becomes <code>for i in range(…)</code>. The loop variable <code>i</code> counts for you. Then a classic: adding up 1 + 2 + … + 100 with a running total, the pattern behind every score, bill and average.',
    learn: ['<code>for i in range(1, 11)</code> counts 1 to 10 (it stops <i>before</i> 11)', 'The loop body is indented', 'A running total: start at 0, add each time'],
    applied: 'Loops print every row of a marksheet, every bill line, every pixel of a photo.',
    realLife: 'A bank adds up all the payments of a month with a loop and a running total.',
    funFact: 'As a schoolboy, the mathematician Gauss is said to have added 1 to 100 in seconds: 50 pairs that each make 101.',
    code: `n = int(input("Which times table? "))
for i in range(1, 11):
    print(n, "x", i, "=", n * i)

# Add up 1 + 2 + ... + 100
total = 0
for i in range(1, 101):
    total = total + i
print("1 + 2 + ... + 100 =", total)
`,
    runs: [{ inputs: ['7'], expect: [/7 x 1 = 7\n/, /7 x 10 = 70\n/, /= 5050/] }],
    plan: [{ title: 'Session 5', steps: [
      'Run the 7 times table. Change it to go up to 20.',
      'Print only even numbers from 2 to 20: <code>range(2, 21, 2)</code>.',
      'Count down from 10 to 1 and print "Lift off!" (hint: a negative step).',
      'Change the total to add up 1 to 1000. Check it with Gauss\'s trick.',
      'Open the 🐞 version: count the lines it prints.',
    ] }],
    bug: {
      symptom: 'The times table stops at 9: the "x 10" line is missing.',
      hints: ['Where does <code>range(1, 10)</code> stop?'],
      answer: '<code>range(1, 10)</code> counts 1 to 9: the end number is never included. Use <code>range(1, 11)</code>. Being one off at the end of a loop is so common it has a name: an off-by-one error.',
      change: ['range(1, 11)', 'range(1, 10)'],
      run: { inputs: ['7'], expect: [/7 x 9 = 63\n1 \+ 2/], notExpect: [/7 x 10/] },
    },
    challenges: ['Print a triangle of stars: 1 star, then 2, up to 5.', 'Add up only the odd numbers from 1 to 99.', 'Print the squares of 1 to 10 and their total.'],
    words: [['for i in range(a, b):', 'repeat with i = a, a+1, … b−1'], ['range(a, b, step)', 'count in steps (negative counts down)'], ['total = total + i', 'a running total']],
  },
  {
    slug: 'guess-the-number', title: 'While Loops: Guess the Number', sessions: 1,
    objective: 'I can repeat until something happens with while, and use random numbers.',
    about: 'A <code>while</code> loop repeats as long as a test is true, like <b>repeat until</b> turned around. The computer picks a secret number with <code>random</code>; you keep guessing until you get it, with "too high" and "too low" clues.',
    learn: ['<code>import random</code> and <code>random.randint(1, 50)</code>', '<code>while guess != secret:</code>', 'Counting tries inside a loop', 'The best strategy: halve the range each time (binary search)'],
    applied: 'Games, and the binary search trick computers use to find things fast in sorted lists.',
    realLife: 'Finding a word in a dictionary: open the middle, then the half it must be in, and so on.',
    funFact: 'With "too high / too low" clues you never need more than 6 guesses for 1 to 50, and only 20 for 1 to a million.',
    code: `import random

secret = random.randint(1, 50)
tries = 0
guess = 0

print("I am thinking of a number from 1 to 50.")
while guess != secret:
    guess = int(input("Your guess: "))
    tries = tries + 1
    if guess < secret:
        print("Too low!")
    elif guess > secret:
        print("Too high!")

print("Yes! It was", secret, "- you took", tries, "tries.")
`,
    runs: [{ setup: 'import random\nrandom.randint = lambda a, b: 37', inputs: ['25', '40', '37'], expect: [/Your guess: 25\nToo low!\nYour guess: 40\nToo high!\nYour guess: 37\nYes! It was 37 - you took 3 tries\./] }],
    plan: [{ title: 'Session 6', steps: [
      'Play three games. Which first guess is smartest?',
      'Play with the halving strategy and count your tries. Can you always do it in 6?',
      'Give the player at most 6 tries: stop the loop and print the secret when they run out.',
      'Open the 🐞 version and play: are the clues right?',
    ] }],
    bug: {
      symptom: 'The secret is 37. Guess 25 and the program says "Too high!", which is impossible.',
      hints: ['Read the two tests inside the loop slowly.', 'Which message goes with <code>guess &gt; secret</code>?'],
      answer: 'The two messages are swapped: <code>if guess &gt; secret: print("Too low!")</code>. Swap them back (or swap the &lt; and &gt;). Programs that run without an error can still be wrong, so test them.',
      change: ['    if guess < secret:\n        print("Too low!")\n    elif guess > secret:\n        print("Too high!")', '    if guess > secret:\n        print("Too low!")\n    elif guess < secret:\n        print("Too high!")'],
      run: { setup: 'import random\nrandom.randint = lambda a, b: 37', inputs: ['25', '40', '37'], expect: [/Your guess: 25\nToo high!/] },
    },
    challenges: ['Turn it round: you think of a number and the computer guesses, using the halving strategy.', 'Ask "Play again?" at the end and start a new game on "yes".', 'Print a score: 100 minus 10 for every try.'],
    words: [['import random', 'use Python\'s random library'], ['random.randint(a, b)', 'a whole number from a to b'], ['while test:', 'repeat while the test is true'], ['!=', 'not equal']],
  },
  {
    slug: 'class-marks', title: 'Lists: Class Marks', sessions: 2,
    objective: 'I can store many values in a list and find the count, total, average, highest and lowest.',
    about: 'A list keeps many values in one variable, like the lists you used in blocks, but its positions start at 0. With a class\'s marks in a list, Python finds the average, the top scorer and who is above average in a few lines.',
    learn: ['Make a list with <code>[ ]</code>; add with <code>.append()</code>', '<code>len</code>, <code>sum</code>, <code>max</code>, <code>min</code>, <code>sorted</code>', 'Positions start at 0: <code>names[0]</code> is the first', 'Two lists in step: <code>marks[i]</code> belongs to <code>names[i]</code>', 'Loop over positions with <code>range(len(marks))</code>'],
    applied: 'Every marksheet, scoreboard and shopping cart is a list underneath.',
    realLife: 'A school\'s report software keeps each subject\'s marks in lists and works out averages and ranks.',
    funFact: 'Python lists can hold anything, even other lists: a list of lists is how a table or an image is stored.',
    code: `marks = [72, 85, 64, 90, 58, 77]
names = ["Asha", "Bikash", "Riya", "Nayan", "Jyoti", "Dhruba"]

print("Number of students:", len(marks))
print("Highest mark:", max(marks))
print("Lowest mark:", min(marks))
average = sum(marks) / len(marks)
print("Class average:", round(average, 1))

marks.append(81)
names.append("Ankita")
print("After Ankita joins, the average is", round(sum(marks) / len(marks), 1))

top = marks.index(max(marks))
print("Top scorer:", names[top])

for i in range(len(marks)):
    if marks[i] >= average:
        print(names[i], "is at or above the old average")

print("Sorted:", sorted(marks))
`,
    runs: [{ expect: [/Class average: 74\.3\n/, /average is 75\.3\n/, /Top scorer: Nayan/, /Bikash is at or above.*\nNayan.*\nDhruba.*\nAnkita/, /Sorted: \[58, 64, 72, 77, 81, 85, 90\]/] }],
    output: 'Number of students: 6\nHighest mark: 90\nLowest mark: 58\nClass average: 74.3\nAfter Ankita joins, the average is 75.3\nTop scorer: Nayan\nBikash is at or above the old average\nNayan is at or above the old average\nDhruba is at or above the old average\nAnkita is at or above the old average\nSorted: [58, 64, 72, 77, 81, 85, 90]\n',
    plan: [
      { title: 'Session 7', steps: [
        'Run the program. Check the average with a calculator.',
        'Print <code>names[0]</code> and <code>names[5]</code>. What does <code>names[6]</code> do before Ankita joins? Read the error.',
        'Add two more students with <code>.append</code>.',
        'Print how many students are below 60.',
      ] },
      { title: 'Session 8', steps: [
        'Make the list from input: ask how many students, then each mark in a loop with <code>.append</code>.',
        'Print the marks as a bar of # signs (one # per 10 marks).',
        'Open the 🐞 version: is the new average believable?',
      ] },
    ],
    bug: {
      symptom: 'After Ankita joins with 81, the average jumps to 87.8: higher than almost everyone\'s mark.',
      hints: ['How many students are there after Ankita joins?', 'What is the average dividing by?'],
      answer: 'The second average divides by <code>6</code>, a number typed in, but there are now 7 marks. Use <code>len(marks)</code> so the program counts for you. Avoid typing a count that can change.',
      change: ['round(sum(marks) / len(marks), 1))', 'round(sum(marks) / 6, 1))'],
      run: { expect: [/average is 87\.8/] },
    },
    challenges: ['Print the names of the top three.', 'Remove the lowest mark and print the new average (<code>.remove</code>).', 'Count how many students got each grade A, B, C, D.'],
    words: [['[72, 85]', 'a list'], ['marks[0]', 'the first item (positions start at 0)'], ['.append(x)', 'add to the end'], ['len sum max min sorted', 'count, total, biggest, smallest, in order']],
  },
  {
    slug: 'secret-code', title: 'Strings: Secret Code', sessions: 1,
    objective: 'I can loop over the letters of a text and change each one to make a secret code.',
    about: 'Text in Python is a string: a list of characters you can loop over. Every character has a number (<code>ord</code>), and every number a character (<code>chr</code>). Shift each letter 3 places and you have the Caesar cipher, a code over 2000 years old.',
    learn: ['Loop over a string: <code>for letter in message:</code>', '<code>.lower()</code>, <code>.isalpha()</code>', '<code>ord("a")</code> is 97, <code>chr(97)</code> is "a"', '<code>% 26</code> wraps z round to a', 'Building a new string with +'],
    applied: 'Every password, chat message and website uses codes (much stronger ones) to keep data secret.',
    realLife: 'When you see a lock in the browser bar, your messages are scrambled with modern ciphers on the way.',
    funFact: 'Julius Caesar is said to have shifted letters by 3 in his letters to his generals.',
    code: `message = input("Message: ").lower()
shift = 3
secret = ""

for letter in message:
    if letter.isalpha():
        number = ord(letter) - ord("a")
        number = (number + shift) % 26
        secret = secret + chr(number + ord("a"))
    else:
        secret = secret + letter

print("Secret:", secret)
`,
    runs: [{ inputs: ['Meet at the zoo'], expect: [/Secret: phhw dw wkh crr\n/] }],
    output: 'Message: Meet at the zoo\nSecret: phhw dw wkh crr\n',
    plan: [{ title: 'Session 9', steps: [
      'Encode your name. Swap codes with a friend and decode by hand.',
      'Change <code>shift</code> to −3. What happens when you encode a secret?',
      'Ask for the shift with <code>input</code> too.',
      'Open the 🐞 version and encode "zoo".',
    ] }],
    bug: {
      symptom: '"Meet at the zoo" becomes "phhw dw wkh }rr": the z turned into a curly bracket.',
      hints: ['z is letter number 25. What is 25 + 3?', 'Which number comes after 25 in the alphabet, counting round from a?'],
      answer: 'Without <code>% 26</code>, z (25) + 3 = 28, which is past the alphabet, and <code>chr</code> gives "}". <code>(number + shift) % 26</code> wraps round: 28 % 26 = 2, which is c.',
      change: ['number = (number + shift) % 26', 'number = number + shift'],
      run: { inputs: ['Meet at the zoo'], expect: [/Secret: phhw dw wkh \}rr/] },
    },
    challenges: ['Write the decoder.', 'Count the vowels in a sentence.', 'Check if a word is a palindrome (same backwards): <code>word[::-1]</code>.'],
    words: [['"abc".lower()', 'small letters'], ['letter.isalpha()', 'is it a letter?'], ['ord / chr', 'character → number → character'], ['word[::-1]', 'the word backwards']],
  },
  {
    slug: 'robot-grid', title: 'Functions: Robot on a Grid', sessions: 2,
    objective: 'I can write functions with def, give them inputs, and use return to get an answer back.',
    about: 'A function is a My Block in Python: a named piece of program you can use again. This one follows the command cards from Stage 1A (F3 = forward 3, R = turn right) to move a robot on a grid and track where it is and which way it faces.',
    learn: ['<code>def name(inputs):</code> makes a function', '<code>return</code> sends an answer back', 'Returning two values: <code>return x, y</code>', 'Using <code>%</code> to turn round N → E → S → W → N', 'Breaking a problem into small functions'],
    applied: 'Robot software is built from functions like turn and step; game characters move the same way on grids.',
    realLife: 'Warehouse robots in big online shops follow grid paths: forward, turn, forward, made of commands like these.',
    funFact: 'The distance a robot travels on a grid without going diagonally is called the <i>Manhattan distance</i>, after New York\'s grid of streets.',
    code: `x = 0
y = 0
facing = "N"

def turn_right(facing):
    order = ["N", "E", "S", "W"]
    return order[(order.index(facing) + 1) % 4]

def turn_left(facing):
    order = ["N", "E", "S", "W"]
    return order[(order.index(facing) - 1) % 4]

def step(x, y, facing, n):
    if facing == "N":
        y = y + n
    elif facing == "S":
        y = y - n
    elif facing == "E":
        x = x + n
    else:
        x = x - n
    return x, y

def distance_home(x, y):
    return abs(x) + abs(y)

program = ["F3", "R", "F2", "R", "F1", "L", "F4"]
for command in program:
    if command == "R":
        facing = turn_right(facing)
    elif command == "L":
        facing = turn_left(facing)
    else:
        x, y = step(x, y, facing, int(command[1:]))
    print(command, "->", (x, y), "facing", facing)

print("Steps back home:", distance_home(x, y))
`,
    runs: [{ expect: [/F3 -> \(0, 3\) facing N\nR -> \(0, 3\) facing E\nF2 -> \(2, 3\) facing E\nR -> \(2, 3\) facing S\nF1 -> \(2, 2\) facing S\nL -> \(2, 2\) facing E\nF4 -> \(6, 2\) facing E\nSteps back home: 8\n/] }],
    output: 'F3 -> (0, 3) facing N\nR -> (0, 3) facing E\nF2 -> (2, 3) facing E\nR -> (2, 3) facing S\nF1 -> (2, 2) facing S\nL -> (2, 2) facing E\nF4 -> (6, 2) facing E\nSteps back home: 8\n',
    plan: [
      { title: 'Session 10', say: 'Act it out first: one student is the robot on a floor grid, one reads the program.', steps: [
        'Trace the program on squared paper before you run it. Then Run and compare.',
        'Change the program list so the robot draws a square and ends at (0, 0).',
        'Add a <code>"B"</code> command: turn round (two right turns), using your functions.',
      ] },
      { title: 'Session 11', steps: [
        'Write a function <code>run(program)</code> that runs any list of commands and returns where the robot ends.',
        'Add walls: if a step would go past 10 or below 0, stop at the edge and print "bump!".',
        'Open the 🐞 version: why does "Steps back home" say None?',
      ] },
    ],
    bug: {
      symptom: 'The program prints 8 on its own line, then "Steps back home: None".',
      hints: ['Compare <code>distance_home</code> in the two versions.', 'What does a function give back if it has no <code>return</code>?'],
      answer: 'The function <code>print</code>s the distance instead of <code>return</code>ing it. A function without return gives back <code>None</code>. Printing shows a value to people; returning hands it to the program.',
      change: ['def distance_home(x, y):\n    return abs(x) + abs(y)', 'def distance_home(x, y):\n    print(abs(x) + abs(y))'],
      run: { expect: [/\n8\nSteps back home: None\n/] },
    },
    challenges: ['Draw the path with matplotlib: keep the x and y of every step in lists and <code>plt.plot</code> them.', 'Write <code>count_turns(program)</code>.', 'Make a command "F" without a number mean forward 1.'],
    words: [['def name(a, b):', 'makes a function'], ['return value', 'gives the answer back'], ['None', 'no value'], ['abs(x)', 'x without its minus sign']],
  },
  {
    slug: 'word-book', title: 'Dictionaries: Assamese Word Book', sessions: 1,
    objective: 'I can store pairs in a dictionary, look up a key, check if it is there, and add new pairs.',
    about: 'A dictionary links keys to values, like a real dictionary links a word to its meaning. Build an English–Assamese word book that can also learn new words from you.',
    learn: ['<code>{ "key": "value" }</code>', 'Look up with <code>words["tea"]</code>', 'Check first with <code>if word in words:</code>', 'Add a pair: <code>words[new] = meaning</code>', 'Loop over pairs with <code>.items()</code>'],
    applied: 'Translation apps, phone contacts and the settings of every app are dictionaries.',
    realLife: 'A contacts app looks up a name (the key) to find a phone number (the value).',
    funFact: 'Assamese has its own letter <b>ৰ</b> (ro), which Bengali does not use, as in ঘৰ (ghor, house).',
    code: `words = {
    "water": "পানী (pani)",
    "rice": "ভাত (bhat)",
    "house": "ঘৰ (ghor)",
    "book": "কিতাপ (kitap)",
    "tea": "চাহ (sah)",
}

print("I know", len(words), "words.")
word = input("English word: ").strip().lower()
if word in words:
    print(word, "in Assamese is", words[word])
else:
    print("I don't know that one yet. What is it in Assamese?")
    words[word] = input("Assamese: ")
    print("Thank you! Now I know", len(words), "words.")

for english, assamese in words.items():
    print(english, "=", assamese)
`,
    runs: [
      { inputs: ['Tea'], expect: [/tea in Assamese is চাহ \(sah\)/] },
      { inputs: ['school', 'বিদ্যালয় (bidyaloy)'], expect: [/Now I know 6 words\./, /school = বিদ্যালয়/] },
    ],
    plan: [{ title: 'Session 12', steps: [
      'Look up three words, including one it does not know. Teach it the new word.',
      'Add five more words to the dictionary in the program (ask at home if you are not sure).',
      'Make it a quiz: show an English word, ask for the Assamese, say right or wrong.',
      'Open the 🐞 version and look up "school".',
    ] }],
    bug: {
      symptom: 'Looking up "school" stops the program with <i>KeyError: \'school\'</i>.',
      hints: ['What happens when you ask a dictionary for a key it does not have?', 'What does the working version check first?'],
      answer: 'The 🐞 version looks the word up straight away. Check first with <code>if word in words:</code> (or use <code>words.get(word, "not known")</code>).',
      change: ['if word in words:\n    print(word, "in Assamese is", words[word])\nelse:', 'print(word, "in Assamese is", words[word])\nif word not in words:'],
      run: { inputs: ['school'], error: 'KeyError' },
    },
    challenges: ['Count how often each word appears in a sentence with a dictionary.', 'Store each student\'s marks: <code>{"Asha": 72, …}</code> and print the top scorer.', 'Turn it round: Assamese to English.'],
    words: [['{"key": "value"}', 'a dictionary'], ['d[key]', 'look up'], ['key in d', 'is it there?'], ['d.items()', 'all pairs, for a loop']],
  },
  {
    slug: 'score-keeper', title: 'Files: Score Keeper', sessions: 1,
    objective: 'I can add lines to a file, read a file line by line, and find the best score.',
    about: 'Variables are forgotten when a program ends. A file is remembered. Today every game\'s score is added to <code>scores.txt</code>, and the program reads them all back to find the best.',
    learn: ['<code>open(name, "a")</code> adds to the end; <code>"w"</code> starts the file again', '<code>with open(…) as f:</code> closes the file for you', 'Read line by line: <code>for line in f:</code>', '<code>.strip()</code> and <code>.split(",")</code>', 'Comma-separated values: a tiny CSV file'],
    applied: 'Games save high scores, apps save settings, sensors save readings: all in files.',
    realLife: 'A weather station writes one line to its file every few minutes, for years.',
    funFact: 'CSV files (comma-separated values) are older than the personal computer and are still the most common way to share data.',
    code: `name = input("Player name: ")
score = int(input("Score: "))

with open("scores.txt", "a") as f:
    f.write(name + "," + str(score) + "\\n")

print("All scores so far:")
best_name = ""
best = -1
with open("scores.txt") as f:
    for line in f:
        player, points = line.strip().split(",")
        print(" ", player, points)
        if int(points) > best:
            best = int(points)
            best_name = player
print("Best:", best_name, best)
`,
    files: { 'scores.txt': 'Riya,12\nNayan,9\n' },
    fileNotes: [['scores.txt', 'two scores to start with']],
    runs: [{ inputs: ['Asha', '15'], expect: [/All scores so far:\n  Riya 12\n  Nayan 9\n  Asha 15\nBest: Asha 15\n/] }],
    output: 'Player name: Asha\nScore: 15\nAll scores so far:\n  Riya 12\n  Nayan 9\n  Asha 15\nBest: Asha 15\n',
    plan: [{ title: 'Session 13', steps: [
      'Run it three times with different players. The list grows: the file remembers.',
      'Download <code>scores.txt</code> from the Files box and open it in Notepad.',
      'Print the scores in order, best first (read them into a list, then sort).',
      'Open the 🐞 version and run it twice.',
    ] }],
    bug: {
      symptom: 'Only the last player\'s score is ever listed: all the others vanish.',
      hints: ['What does the letter after the file name mean?'],
      answer: '<code>open("scores.txt", "w")</code> means write a new file: it wipes what was there. <code>"a"</code> (append) adds to the end.',
      change: ['open("scores.txt", "a")', 'open("scores.txt", "w")'],
      run: { inputs: ['Asha', '15'], expect: [/All scores so far:\n  Asha 15\nBest/] },
    },
    challenges: ['Save the date too, with <code>import datetime</code>.', 'Write the average score to a second file.', 'Give a message if a new best score was just set.'],
    words: [['open(name, "a")', 'open to add (append)'], ['open(name, "w")', 'open to write a new file'], ['with … as f:', 'use the file, then close it'], ['line.split(",")', 'cut a line at the commas']],
  },
  {
    slug: 'quiz-master', title: 'Mini Project: Quiz Master', sessions: 1,
    objective: 'I can combine lists, loops, input, if and maths into one program of my own.',
    about: 'Put Module 1 together: a quiz kept in a list of question-answer pairs, a loop that asks each one, a score, and a percentage at the end. Then make it yours with your own questions.',
    learn: ['A list of pairs: <code>("question", "answer")</code>', 'Unpacking a pair in a for loop', 'Cleaning answers with <code>.strip().lower()</code>', 'Working out a percentage'],
    applied: 'Online tests and learning apps run on this pattern.',
    realLife: 'Board exam practice apps keep thousands of question-answer pairs and mark them this way.',
    funFact: 'The first computer quiz game, on a 1950s machine, was noughts and crosses, not questions.',
    code: `questions = [
    ("What is 12 x 12?", "144"),
    ("Which river flows past Guwahati?", "brahmaputra"),
    ("How many bits are in a byte?", "8"),
    ("CPU stands for central ... unit. What is the missing word?", "processing"),
]

score = 0
for question, answer in questions:
    reply = input(question + " ").strip().lower()
    if reply == answer:
        print("Correct!")
        score = score + 1
    else:
        print("Not quite. The answer is", answer)

percent = round(score / len(questions) * 100)
print("You scored", score, "out of", len(questions), "=", percent, "%")
if percent >= 75:
    print("Quiz Master!")
`,
    runs: [{ inputs: ['144', 'Brahmaputra ', '8', 'memory'], expect: [/You scored 3 out of 4 = 75 %\nQuiz Master!/] }],
    plan: [{ title: 'Session 14 · mini project', say: 'Plan on paper first: your questions, the answers, and what happens at the end.', steps: [
      'Run the quiz. Type one answer with a capital letter and a space at the end: it still counts. Why?',
      'Replace the questions with 6 of your own on a topic you like.',
      'Shuffle the questions each time (<code>random.shuffle</code>).',
      'Save each player\'s score to a file (Score Keeper).',
      'Show your quiz to another pair and play theirs.',
    ] }],
    bug: {
      symptom: 'Typing "Brahmaputra " (with a capital B and a space) is marked wrong.',
      hints: ['How does the program compare the reply with the answer?', 'Is "Brahmaputra " the same text as "brahmaputra"?'],
      answer: 'The 🐞 version compares exactly what was typed. <code>.strip()</code> removes spaces at the ends and <code>.lower()</code> makes small letters, so both are the same text.',
      change: ['reply = input(question + " ").strip().lower()', 'reply = input(question + " ")'],
      run: { inputs: ['144', 'Brahmaputra ', '8', 'memory'], expect: [/You scored 2 out of 4 = 50 %/] },
    },
    challenges: ['Give 2 points for a hard question: keep the points in the list too.', 'Accept two spellings of an answer.', 'Time each answer with <code>import time</code>.'],
  },
];

// ---- Module 2: data, charts and the AI project cycle -----------------------------------
export const DATA_LESSONS = [
  {
    slug: 'first-charts', title: 'Charts with Python', sessions: 1,
    objective: 'I can draw a bar chart and a line chart with matplotlib, with a title and labels.',
    about: 'A chart shows in a second what a list of numbers hides. <code>matplotlib</code> is the Python library scientists use for charts. Bar charts compare things; line charts show change over time.',
    learn: ['<code>import matplotlib.pyplot as plt</code>', '<code>plt.bar</code> and <code>plt.plot</code>', 'Title and axis labels', '<code>plt.ylim(0, …)</code> to start the axis at 0', 'Which chart fits which question'],
    applied: 'News, science reports, cricket scoreboards and company meetings all run on charts.',
    realLife: 'The weather report on TV shows next week\'s temperatures as a line chart.',
    funFact: 'Florence Nightingale used her own charts in the 1850s to convince the army that clean hospitals save lives.',
    code: `import matplotlib.pyplot as plt

fruits = ["Mango", "Banana", "Orange", "Litchi", "Apple"]
votes = [14, 9, 5, 11, 6]

plt.bar(fruits, votes, color="orange")
plt.title("Our class's favourite fruit")
plt.ylabel("number of students")
plt.show()

days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
max_temp = [31, 33, 32, 29, 27, 30, 32]
plt.plot(days, max_temp, marker="o")
plt.title("Hottest temperature each day (°C)")
plt.ylim(0, 40)
plt.show()

print("Most votes:", fruits[votes.index(max(votes))])
`,
    codeNote: 'The votes and temperatures are made-up numbers for practice: replace them with your class\'s.',
    runs: [{ expect: [/Most votes: Mango/], charts: 2 }],
    plan: [{ title: 'Session 15', steps: [
      'Run it: two charts appear in the output.',
      'Take a real vote in class (favourite sport, subject or fruit) and chart it.',
      'Measure something for a week (rain, temperature, time to get to school) and draw a line chart.',
      'Add a colour for each bar: <code>color=["red", "gold", …]</code>.',
      'Open the 🐞 version and read the error.',
    ] }],
    bug: {
      symptom: 'The program stops at the bar chart with a ValueError about shapes.',
      hints: ['Count the fruits. Count the votes.'],
      answer: 'There are 5 fruits but only 4 votes. A chart needs one value for every label: the two lists must be the same length.',
      change: ['votes = [14, 9, 5, 11, 6]', 'votes = [14, 9, 5, 11]'],
      run: { error: 'ValueError' },
    },
    challenges: ['Draw a pie chart with <code>plt.pie(votes, labels=fruits)</code>. When is a pie chart a bad idea?', 'Put two lines on one chart: this week and last week.', 'Draw the times table from Session 5 as a chart.'],
    words: [['plt.bar(x, heights)', 'a bar chart'], ['plt.plot(x, y)', 'a line chart'], ['plt.title / xlabel / ylabel', 'words on the chart'], ['plt.show()', 'show the chart']],
  },
  {
    slug: 'pandas-tables', title: 'Tables with pandas: Our Class Survey', sessions: 2,
    objective: 'I can open a CSV table with pandas, look at it, pick columns and rows, and sort it.',
    about: 'Real data comes as tables. <code>pandas</code> is the Python library for tables: open a CSV file, see its first rows, pick a column, keep only the rows you want and sort. The class survey has 36 students\' sleep, screen time, reading and favourite subject.',
    learn: ['<code>pd.read_csv("file.csv")</code>', '<code>.head()</code>, <code>.shape</code>, <code>.columns</code>', 'A column: <code>survey["sleep_hours"]</code>; its <code>.mean()</code>, <code>.max()</code>', 'Keep rows: <code>survey[survey["sleep_hours"] &lt; 7]</code>', '<code>.sort_values</code>'],
    applied: 'Data scientists, doctors studying health data and sports analysts start every job like this.',
    realLife: 'The Census of India is a gigantic table: one row for every household.',
    funFact: 'pandas was first written by a programmer working on financial data in 2008; its name comes from "panel data".',
    code: `import pandas as pd

survey = pd.read_csv("class-survey.csv")
print(survey.head())
print("Rows and columns:", survey.shape)
print(survey.columns.tolist())

print("Average sleep:", round(survey["sleep_hours"].mean(), 1), "hours")
print("Tallest:", survey["height_cm"].max(), "cm")

tired = survey[survey["sleep_hours"] < 7]
print(len(tired), "students sleep less than 7 hours")

print(survey.sort_values("screen_hours", ascending=False).head(3)[["name", "screen_hours"]])
`,
    files: { 'class-survey.csv': DATA.survey },
    fileNotes: [['class-survey.csv', `36 students, ${INVENTED}`]],
    runs: [{ expect: [/Rows and columns: \(36, 8\)/, /\['name', 'roll_no', 'class', 'height_cm', 'sleep_hours', 'screen_hours', 'books_per_month', 'favourite_subject'\]/, /Average sleep: \d\.\d hours/, /\d+ students sleep less than 7 hours/] }],
    plan: [
      { title: 'Session 16', say: 'Look before you calculate: what is one row? What does each column mean? Which unit?', steps: [
        'Run it. Describe one row in a sentence.',
        'Download the CSV from the Files box and open it in a spreadsheet: same table.',
        'Print <code>survey.describe()</code>. What do mean, min and max tell you?',
        'Find the average screen time.',
      ] },
      { title: 'Session 17', steps: [
        'Keep only Class 9: <code>survey[survey["class"] == 9]</code>. How many students?',
        'Who reads 5 books or more a month?',
        'Make your own class\'s survey in a spreadsheet, save it as CSV, add it with <b>Add a file</b> and run the program on it.',
        'Open the 🐞 version and read the error.',
      ] },
    ],
    bug: {
      symptom: 'The program stops with <i>KeyError: \'Sleep\'</i>.',
      hints: ['Print <code>survey.columns</code>: how is that column really spelt?'],
      answer: 'There is no column called <code>Sleep</code>; it is <code>sleep_hours</code>, in small letters. Column names must match exactly.',
      change: ['survey["sleep_hours"].mean()', 'survey["Sleep"].mean()'],
      run: { error: 'KeyError' },
    },
    challenges: ['Which subject is most popular? <code>survey["favourite_subject"].value_counts()</code>', 'Add a column: <code>survey["sleep_ok"] = survey["sleep_hours"] &gt;= 8</code>.', 'Save Class 10\'s rows to a new CSV with <code>.to_csv("class10.csv", index=False)</code>.'],
    words: [['pd.read_csv', 'open a CSV table'], ['df["col"]', 'one column'], ['df[df["col"] < 7]', 'only the rows that pass a test'], ['.sort_values("col")', 'sort the rows']],
  },
  {
    slug: 'asking-questions', title: 'Asking Questions of Data', sessions: 1,
    objective: 'I can compare groups with groupby, count with value_counts, and look for a link with a scatter chart.',
    about: 'Data answers questions: <i>Which class reads the most? Does more screen time go with less sleep?</i> <code>groupby</code> compares groups; a scatter chart and a correlation number show whether two things move together. But moving together is not the same as one causing the other.',
    learn: ['<code>groupby("class")["col"].mean()</code>', '<code>.value_counts()</code>', 'Scatter charts', 'Correlation: from −1 to 1', 'Correlation is not causation'],
    applied: 'Health researchers compare groups of patients; shops compare sales by month.',
    realLife: 'Ice-cream sales and drownings both go up in summer, but ice cream does not cause drowning: hot weather drives both.',
    funFact: 'A correlation of −1 means a perfect straight line going down; 0 means no straight-line link at all.',
    code: `import pandas as pd
import matplotlib.pyplot as plt

survey = pd.read_csv("class-survey.csv")

by_class = survey.groupby("class")["books_per_month"].mean().round(1)
print("Average books read per month, by class:")
print(by_class)

print(survey["favourite_subject"].value_counts())

# Does more screen time go with less sleep?
plt.scatter(survey["screen_hours"], survey["sleep_hours"])
plt.xlabel("screen time (hours a day)")
plt.ylabel("sleep (hours a night)")
plt.title("Screen time and sleep")
plt.show()
print("Correlation:", round(survey["screen_hours"].corr(survey["sleep_hours"]), 2))
`,
    files: { 'class-survey.csv': DATA.survey },
    fileNotes: [['class-survey.csv', `36 students, ${INVENTED}`]],
    runs: [{ expect: [/\n8 +\d\.\d\n9 +\d\.\d\n10 +\d\.\d\n/, /Correlation: -0\.[5-9]\d?\n/], charts: 1 }],
    plan: [{ title: 'Session 18', say: 'Write the question first, then the code that answers it.', steps: [
      'Run it. Which class reads most? How sure are you, with 10–14 students per class?',
      'Look at the scatter chart. Describe the pattern in one sentence. What does the correlation number say?',
      'Does screen time <i>cause</i> less sleep? Think of something else that could explain both.',
      'Ask your own question of the table and answer it with code.',
      'Open the 🐞 version. Which class "reads most" now, and why is that unfair?',
    ] }],
    bug: {
      symptom: 'Class 8 seems to read far more than the others: over 50 books a month!',
      hints: ['Is the program working out an average, or something else?', 'How many students are in each class?'],
      answer: 'The 🐞 version uses <code>.sum()</code>: the total for the class, not the average. Class 8 has the most students, so its total is biggest. To compare groups of different sizes, use the mean.',
      change: ['["books_per_month"].mean().round(1)', '["books_per_month"].sum()'],
      run: { expect: [/\n8 +\d{2}\n/] },
    },
    challenges: ['Is height linked to sleep? Draw it and check the correlation.', 'Draw a bar chart of the subject counts.', 'Compare average screen time for students who sleep under 7 hours and the rest.'],
    words: [['.groupby("col")', 'split into groups'], ['.value_counts()', 'how many of each'], ['plt.scatter(x, y)', 'one dot per row'], ['.corr()', 'correlation, −1 to 1']],
  },
  {
    slug: 'honest-charts', title: 'Charts That Tell the Truth', sessions: 1,
    objective: 'I can spot a misleading chart and draw an honest one.',
    about: 'Charts can lie without a single wrong number. Start the bars at 95 instead of 0 and a 4% difference looks like 3 times as much. Draw both versions side by side and learn to check every chart you see.',
    learn: ['Bar charts must start at 0', 'Two charts side by side with <code>plt.subplots</code>', 'Working out a percentage difference', 'Questions to ask of any chart: the axis, the units, the source'],
    applied: 'Advertisements, election graphics and news: knowing these tricks protects you from them.',
    realLife: 'An advert can make a 2% better product look twice as good by cutting the axis.',
    funFact: 'A famous 1954 book, <i>How to Lie with Statistics</i>, is still read by data scientists today.',
    code: `import matplotlib.pyplot as plt

shops = ["Shop A", "Shop B"]
price = [98, 102]   # price of 1 kg of rice, in rupees

fig, (left, right) = plt.subplots(1, 2, figsize=(8, 3.5))
left.bar(shops, price, color=["#4c9be8", "#f5a623"])
left.set_ylim(95, 103)
left.set_title("Misleading: B looks twice as dear")

right.bar(shops, price, color=["#4c9be8", "#f5a623"])
right.set_ylim(0, 110)
right.set_title("Honest: the axis starts at 0")
plt.show()

difference = (price[1] - price[0]) / price[0] * 100
print("Shop B is", round(difference, 1), "% dearer")
`,
    codeNote: 'The prices are made up for the lesson.',
    runs: [{ expect: [/Shop B is 4\.1 % dearer/], charts: 1 }],
    output: 'Shop B is 4.1 % dearer\n',
    plan: [{ title: 'Session 19', steps: [
      'Run it. Which chart would a Shop A advert use?',
      'Find a chart in a newspaper or online. Check: does the axis start at 0? Are units given? Who made it?',
      'Make your own misleading chart from the class survey, then its honest twin.',
      'Open the 🐞 version: is the "honest" chart really honest?',
    ] }],
    bug: {
      symptom: 'Both charts now make Shop B look much dearer, including the one titled "Honest".',
      hints: ['There is no error: look at the charts, then at the <code>set_ylim</code> lines.'],
      answer: 'The right chart\'s axis starts at 97 (<code>right.set_ylim(97, 103)</code>), so it is misleading too. Bar charts must start at 0: <code>set_ylim(0, 110)</code>. Some bugs only a person checking the result can catch.',
      change: ['right.set_ylim(0, 110)', 'right.set_ylim(97, 103)'],
      run: { expect: [/Shop B is 4\.1 % dearer/], charts: 1 },
    },
    challenges: ['Write a short checklist "5 questions to ask any chart" for your class wall.', 'Make a line chart that hides a big rise by stretching the axis to 1000.'],
  },
  {
    slug: 'will-it-rain', title: 'The AI Project Cycle: Will It Rain Tomorrow?', sessions: 2,
    objective: 'I can follow the AI project cycle: scope a problem, explore data, train a simple model and evaluate it fairly on data it has never seen.',
    about: 'An AI model learns a rule from examples. Here it learns "rain tomorrow if humidity is above some number" by trying every number on 60 days of data, then is tested on 20 days it never saw. You walk through the AI project cycle: problem scoping, data acquisition, data exploration, modelling and evaluation.',
    learn: ['The five stages of the AI project cycle', 'The 4Ws of problem scoping: Who, What, Where, Why', 'Training data and test data', 'Learning = searching for the rule that is right most often', 'Accuracy, and why you must test on unseen data'],
    applied: 'Weather forecasts, crop advice apps and spam filters are built and tested with this cycle.',
    realLife: 'Forecast centres check their models against what really happened, day after day, and publish how accurate they are.',
    funFact: 'Even with supercomputers, a forecast for 7 days ahead is right only about 8 times in 10.',
    code: `import pandas as pd

days = pd.read_csv("weather.csv")
print(len(days), "days of practice data")
print(days.head())

# 1. Split: learn from the first 60 days, test on the last 20 (the model never sees them)
train = days[:60]
test = days[60:]

def accuracy(table, limit):
    guess = table["humidity"] > limit
    truth = table["rain_tomorrow"] == "yes"
    return round((guess == truth).mean() * 100)

# 2. Learn: try every limit, keep the one that is right most often on the training days
best_limit = 0
best_score = 0
for limit in range(40, 100):
    score = accuracy(train, limit)
    if score > best_score:
        best_score = score
        best_limit = limit

print("Learned rule: rain if humidity >", best_limit)
print("Right on the training days:", best_score, "%")

# 3. Evaluate on days the model has never seen
print("Right on the test days:", accuracy(test, best_limit), "%")
`,
    files: { 'weather.csv': DATA.weather },
    fileNotes: [['weather.csv', `80 days of humidity, cloud and rain, ${INVENTED}`]],
    runs: [{ expect: [/80 days of practice data/, /Learned rule: rain if humidity > \d\d\n/, /Right on the training days: (\d+) %\nRight on the test days: (?!\1 %)\d+ %/] }],
    plan: [
      { title: 'Session 20 · scope and explore', say: 'Problem scoping first: <b>Who</b> has the problem (farmers, a school sports day)? <b>What</b> is it? <b>Where</b>? <b>Why</b> would a forecast help?', steps: [
        'Fill in a 4Ws canvas for "Will it rain tomorrow?" in your notebook.',
        'Data acquisition: where could real data come from? (A school weather station, the India Meteorological Department.) Our file is practice data.',
        'Explore: draw humidity against rain with a box or scatter chart. Is there a pattern?',
        'Make a rule by hand: "rain if humidity &gt; ___". Test it on 10 rows.',
      ] },
      { title: 'Session 21 · model and evaluate', steps: [
        'Run the program. The computer tries every limit: that is the learning.',
        'Compare training and test accuracy. Why is the test the honest score?',
        'Would "rain if humidity &gt; limit <i>and</i> clouds &gt; 4" do better? Try it.',
        'Evaluation: who could be harmed if the model is wrong? Farmers? A sports day?',
        'Open the 🐞 version. Why do both scores match?',
      ] },
    ],
    bug: {
      symptom: 'The test score always comes out exactly the same as the training score.',
      hints: ['Which days does the last line test on?'],
      answer: 'The 🐞 version "tests" on the training days: <code>accuracy(train, best_limit)</code>. That is like marking yourself with the answers you studied. Testing must use days the model never saw: <code>accuracy(test, best_limit)</code>.',
      change: ['accuracy(test, best_limit)', 'accuracy(train, best_limit)'],
      run: { expect: [/Right on the training days: (\d+) %\nRight on the test days: \1 %/] },
    },
    challenges: ['What accuracy does "never rains" get? A model must beat that to be useful.', 'Count the two kinds of mistake: rain we missed, and false alarms. Which is worse for a farmer?', 'Change the split to 40/40. What happens?'],
    words: [['training data', 'examples the model learns from'], ['test data', 'examples kept back to check it'], ['accuracy', 'how often it is right, in %'], ['model', 'the rule that was learned']],
  },
  {
    slug: 'best-fit', title: 'Predicting with a Line of Best Fit', sessions: 1,
    objective: 'I can fit a straight line to data with numpy and use it to predict, and I know when not to trust it.',
    about: 'A bean plant was measured every 2 days. The points almost lie on a line. <code>np.polyfit</code> finds the line closest to all the points: its slope says how fast the plant grows, and the line predicts future heights. This is linear regression, the simplest machine learning model.',
    learn: ['Slope and starting value of a line', '<code>np.polyfit(x, y, 1)</code>', 'Predicting with <code>slope * x + start</code>', 'Interpolation is safe; extrapolation far outside the data is not'],
    applied: 'Predicting sales, crop growth, electricity use, and the "trend line" in every spreadsheet.',
    realLife: 'Doctors check a child\'s growth against curves made from measurements of thousands of children.',
    funFact: 'Linear regression is over 200 years old: Gauss and Legendre used it to work out the paths of planets.',
    code: `import pandas as pd
import numpy as np
import matplotlib.pyplot as plt

plant = pd.read_csv("plant-growth.csv")
slope, start = np.polyfit(plant["day"], plant["height_cm"], 1)
print("The plant grows about", round(slope, 2), "cm a day")
print("Starting height about", round(start, 1), "cm")

day = 30
print("Prediction for day", day, ":", round(slope * day + start, 1), "cm")

plt.scatter(plant["day"], plant["height_cm"], label="measured")
plt.plot(plant["day"], slope * plant["day"] + start, color="red", label="best-fit line")
plt.xlabel("day")
plt.ylabel("height (cm)")
plt.legend()
plt.show()
`,
    files: { 'plant-growth.csv': DATA.plant },
    fileNotes: [['plant-growth.csv', `a bean plant measured every 2 days, ${INVENTED}`]],
    runs: [{ expect: [/grows about 0\.[56]\d* cm a day/, /Prediction for day 30 : (19|20|21)\.\d cm/], charts: 1 }],
    plan: [{ title: 'Session 22', steps: [
      'Run it. Does the red line go close to the points?',
      'Predict day 40 and day 300. Would a bean plant really be that tall on day 300? Why not?',
      'Grow your own seeds in class and measure them; use your data next month.',
      'Open the 🐞 version. Is "1.6 cm a day" believable from the chart?',
    ] }],
    bug: {
      symptom: 'The program says the plant grows about 1.6 cm a day, but the chart shows about 0.6.',
      hints: ['In <code>np.polyfit(x, y, 1)</code>, which comes first?'],
      answer: 'The 🐞 version swaps them: <code>np.polyfit(plant["height_cm"], plant["day"], 1)</code> fits "days per cm" instead of "cm per day". x (what you know) goes first, y (what you predict) second.',
      change: ['np.polyfit(plant["day"], plant["height_cm"], 1)', 'np.polyfit(plant["height_cm"], plant["day"], 1)'],
      run: { expect: [/grows about 1\.[5-7]\d* cm a day/] },
    },
    challenges: ['Add your prediction for day 30 to the chart as a big star.', 'Use the class survey: fit a line for screen time and sleep, and predict sleep for 6 hours of screen.', 'How far is each point from the line? Print the biggest miss.'],
    words: [['np.polyfit(x, y, 1)', 'the best straight line'], ['slope', 'how much y changes when x goes up by 1'], ['extrapolate', 'predict outside the data: risky']],
  },
  {
    slug: 'privacy-fairness', title: 'Data, Privacy and Fairness', sessions: 1,
    objective: 'I can remove personal details from a table before sharing it, and ask whether a data set is fair.',
    about: 'Our survey has names and roll numbers: anyone who sees it knows whose sleep and screen time it is. Before data is shared, remove what identifies people and make exact values less exact. Then ask the second question of every AI: is the data fair to everyone it will affect?',
    learn: ['Personal data and why it is protected', 'Removing columns with <code>.drop</code>', 'Making values less exact (height bands)', 'Saving a safe copy with <code>.to_csv</code>', 'Bias: data that leaves some people out'],
    applied: 'Hospitals, schools and apps must protect personal data; India\'s Digital Personal Data Protection Act (2023) sets rules for it.',
    realLife: 'Some face recognition systems worked badly for darker skin because their training photos were mostly of lighter-skinned people.',
    funFact: 'Researchers have shown that a birth date, gender and postcode together are enough to pick out most people in a country.',
    code: `import pandas as pd

survey = pd.read_csv("class-survey.csv")
print("Before:", survey.columns.tolist())

# 1. Remove what tells who someone is
safe = survey.drop(columns=["name", "roll_no"])

# 2. Make exact values less exact: a height band, not the exact height
safe["height_band"] = (safe["height_cm"] // 10 * 10).astype(str) + "s"
safe = safe.drop(columns=["height_cm"])

print("After:", safe.columns.tolist())
print(safe.head())
safe.to_csv("survey-shared.csv", index=False)
print("Saved survey-shared.csv for sharing")
`,
    files: { 'class-survey.csv': DATA.survey },
    fileNotes: [['class-survey.csv', `36 students, ${INVENTED}`]],
    runs: [{ expect: [/After: \['class', 'sleep_hours', 'screen_hours', 'books_per_month', 'favourite_subject', 'height_band'\]/, /Saved survey-shared\.csv/] }],
    plan: [{ title: 'Session 23', say: 'Data about people belongs to those people. Share as little as needed, only what is needed.', steps: [
      'Run it and compare Before and After. Could you still find out who is who?',
      'Download <code>survey-shared.csv</code> from the Files box.',
      'Discuss: favourite subject + class + height band. Could that still pick out one student in a small class?',
      'Fairness: our survey has only Classes 8–10 from one town. Who is missing? What would go wrong if an app for all of India learned only from us?',
      'Open the 🐞 version. What is still in the shared file?',
    ] }],
    bug: {
      symptom: 'The "After" list still has <code>roll_no</code>: the shared file still identifies every student.',
      hints: ['Which columns does the 🐞 version drop?'],
      answer: 'Only <code>name</code> is dropped. A roll number identifies a student just as well as a name. Drop both: <code>survey.drop(columns=["name", "roll_no"])</code>.',
      change: ['survey.drop(columns=["name", "roll_no"])', 'survey.drop(columns=["name"])'],
      run: { expect: [/After: \['roll_no'/] },
    },
    challenges: ['Write three rules for your class: what data may we share, with whom?', 'Turn sleep hours into "under 7 / 7–9 / over 9" bands.', 'Find out what an app on your phone collects about you (its permissions page).'],
  },
];

// ---- Module 3: sensor data into Python (the Studio data logger is built in build-stage4a) --
export const SENSOR_LESSONS = [
  {
    slug: 'plot-sensor-log', title: 'Plot Your Sensor Log', sessions: 1,
    objective: 'I can open a sensor log in Python, smooth noisy readings and find when something happened.',
    about: 'A light sensor log has wobbles and odd spikes: a hand passing over, a flicker. Python draws it, smooths it with a moving average (each point becomes the average of the last 5), and finds the moment it really got dark, not the moment of a single shadow.',
    learn: ['Opening a log made by BlockML Studio\'s data logger', 'Noise in sensor readings', 'Moving average: <code>.rolling(5).mean()</code>', 'Finding the first time a test is true: <code>.iloc[0]</code>', 'Drawing a threshold line'],
    applied: 'Fitness watches smooth heart-rate readings; street lights switch on at dusk only after it stays dark.',
    realLife: 'Automatic street lights wait until it has been dark for a while, so one passing cloud does not switch them on.',
    funFact: 'Your eyes smooth light too: a light flickering 50 times a second (like many tube lights) looks steady.',
    code: `import pandas as pd
import matplotlib.pyplot as plt

log = pd.read_csv("sensor-log.csv")
print(len(log), "readings over", round(log["time_s"].max() / 60, 1), "minutes")

# Smooth the wobbly readings: the average of the last 5
log["smooth"] = log["light"].rolling(5).mean()

# When did it get dark? The first time the smooth light went below 300
dark = log[log["smooth"] < 300]
if len(dark) > 0:
    print("It got dark at", dark["time_s"].iloc[0], "seconds")
else:
    print("It never got dark")

plt.plot(log["time_s"], log["light"], label="reading", alpha=0.4)
plt.plot(log["time_s"], log["smooth"], label="smoothed", linewidth=2)
plt.axhline(300, color="gray", linestyle="--", label="dark below 300")
plt.xlabel("time (seconds)")
plt.ylabel("light (0-1023)")
plt.legend()
plt.show()
`,
    files: { 'sensor-log.csv': DATA.sensor },
    fileNotes: [['sensor-log.csv', 'a practice light log made for this lesson, like one from the data logger; use your own from the last session']],
    runs: [{ expect: [/120 readings over 9\.9 minutes/, /It got dark at 4[2-4]\d seconds/], charts: 1 }],
    plan: [{ title: 'Session 25', steps: [
      'Run it with the practice log. Find the single dip on the chart. What could it be?',
      'Open <b>your</b> log from the last session (Studio: <b>Open in Python Lab</b>, or <b>Add a file</b> here). Change the column name if yours is not <code>light</code>.',
      'Try <code>rolling(2)</code> and <code>rolling(20)</code>. What is gained and lost?',
      'Print the brightest and darkest moments.',
      'Open the 🐞 version: when does it say it got dark?',
    ] }],
    bug: {
      symptom: 'It says it got dark at 120 seconds, but the chart clearly stays bright until about 7 minutes.',
      hints: ['Look at the chart at 120 seconds.', 'Which column does the 🐞 version test: the reading or the smoothed one?'],
      answer: 'The 🐞 version tests the raw <code>light</code> column, so the single shadow at 120 s counts as "dark". Test the smoothed column: one odd reading cannot pull an average of 5 below 300.',
      change: ['log[log["smooth"] < 300]', 'log[log["light"] < 300]'],
      run: { expect: [/It got dark at 120 seconds/] },
    },
    challenges: ['How long did dusk take, from the first drop to fully dark?', 'Mark the dark moment on the chart with <code>plt.axvline</code>.', 'Remove spikes first: keep only readings within 200 of the smoothed value.'],
    words: [['.rolling(5).mean()', 'moving average of 5'], ['.iloc[0]', 'the first row'], ['plt.axhline(y)', 'a level line across the chart']],
  },
  {
    slug: 'soil-rain-station', title: 'Soil and Rain Station', sessions: 2,
    objective: 'I can log two sensors at once, then summarise the log minute by minute and find the alarm moments in Python.',
    about: 'A mini weather-and-flood station: a soil moisture sensor and a water-level probe, logged every 2 seconds while you "make it rain" with a cup of water (or the virtual board\'s sliders). In Python: average each minute, count the readings above the alarm line, and draw both sensors one above the other.',
    learn: ['Logging two values in one row', 'Grouping by minute: <code>time_s // 60</code>', 'Averaging groups', 'Two charts sharing one time axis', 'Telling a story: soil gets wet first, then water rises'],
    applied: 'Farm soil sensors, river flood stations and smart irrigation all log, summarise and alarm like this.',
    realLife: 'Many river stations measure the water level every few minutes and send it on automatically, so flood warnings can go out early.',
    funFact: 'A soil moisture sensor measures how well electricity passes through the soil: wet soil conducts much better than dry soil.',
    code: `import pandas as pd
import matplotlib.pyplot as plt

log = pd.read_csv("station-log.csv")
log["minute"] = (log["time_s"] // 60).astype(int)

per_minute = log.groupby("minute")[["soil", "water"]].mean().round()
print(per_minute)

flooded = log[log["water"] > 600]
print("Water above the alarm line in", len(flooded), "of", len(log), "readings")
if len(flooded) > 0:
    print("First alarm at", flooded["time_s"].iloc[0], "s")

fig, ax = plt.subplots(2, 1, sharex=True)
ax[0].plot(log["time_s"], log["soil"], color="brown")
ax[0].set_ylabel("soil (wet = high)")
ax[1].plot(log["time_s"], log["water"], color="blue")
ax[1].axhline(600, color="red", linestyle="--")
ax[1].set_ylabel("water level")
ax[1].set_xlabel("time (seconds)")
plt.show()
`,
    files: { 'station-log.csv': DATA.station },
    fileNotes: [['station-log.csv', 'a practice station log made for this lesson; use your own from Session 26']],
    runs: [{ expect: [/Water above the alarm line in \d+ of 120 readings/, /First alarm at 4[0-2]\d s/], notExpect: [/rows x/], charts: 1 }],
    plan: [
      { title: 'Session 26 · build and log', say: 'Keep water away from the Arduino: only the probe tips go in the cup, and the board stays on a dry tray.', steps: [
        'Open the Studio project (button above). Wire the soil sensor to A0 and the water-level probe to A1 (or use the virtual board\'s sliders).',
        'Press the green flag: every 2 seconds both values are logged; the buzzer sounds above the alarm line.',
        'Put the soil sensor in a pot of dry soil. Slowly pour water; later lower the water probe into a cup and raise the water level.',
        'Watch <b>Data log</b> on the board panel fill up. Press <b>Download CSV</b> or <b>Open in Python Lab</b>.',
      ] },
      { title: 'Session 27 · analyse', steps: [
        'Run the program on the practice log, then on yours.',
        'Write the story of your storm in 3 sentences, with numbers from the output.',
        'How long after the soil was wet did the water reach the alarm line?',
        'Open the 🐞 version. How many "minutes" are in the table?',
      ] },
    ],
    bug: {
      symptom: 'The per-minute table has 120 rows, one for every reading, instead of 10.',
      hints: ['What is 125 / 60? What is 125 // 60?'],
      answer: 'The 🐞 version uses <code>/</code>, so 125 s becomes minute 2.08333…, a different "minute" for every reading. <code>//</code> drops the remainder: 125 // 60 = 2, so readings 120–179 s share minute 2. (<code>.astype(int)</code> then makes 2.0 a whole number.)',
      change: ['log["minute"] = (log["time_s"] // 60).astype(int)', 'log["minute"] = log["time_s"] / 60'],
      run: { expect: [/\[120 rows x 2 columns\]/] },
    },
    challenges: ['Add a third sensor (light or temperature) to the log and the chart.', 'Find the minute with the fastest rise in water.', 'Make the Studio project send a message when the alarm starts, and the Python program count how many alarms there were.'],
  },
];

// ---- Capstone -------------------------------------------------------------------------
export const CAPSTONE = {
  slug: 'data-story', title: 'Capstone: A Data Story from Our Own Sensors', sessions: 3,
  objective: 'I can ask a question about my surroundings, collect sensor data to answer it, analyse it in Python and present an honest answer.',
  about: 'Your Stage 4A project brings the three strands together: a <b>robotics</b> data logger you build, <b>Python</b> that cleans, summarises and charts the data, and <b>AI-cycle</b> thinking about your question, your evidence and its limits. The result is a data story: a question, a chart and a short, honest answer.',
  learn: ['Turning a curiosity into a question data can answer', 'Planning what to measure, how often, for how long', 'Cleaning and summarising your own log', 'One clear chart that answers the question', 'Saying what your data cannot tell you'],
  applied: 'This is how real research starts, from a school science fair to a scientist\'s first study.',
  realLife: 'Citizen-science projects collect air and water readings from thousands of volunteers to map pollution.',
  funFact: 'Guwahati\'s Deepor Beel wetland is studied with sensors and student surveys every year: small data sets add up.',
  code: `# My data story — fill in the parts marked ___
import pandas as pd
import matplotlib.pyplot as plt

question = "When does our classroom get too dark to read?"   # ___ your question
log = pd.read_csv("sensor-log.csv")                         # ___ your log file

print("Question:", question)
print(len(log), "readings,", round(log["time_s"].max() / 60, 1), "minutes")

# 1. Clean: smooth out the wobbles
log["smooth"] = log["light"].rolling(5, min_periods=1).mean()   # ___ your column

# 2. Summarise: the numbers that answer the question
print("Brightest:", round(log["smooth"].max()), " Darkest:", round(log["smooth"].min()))
too_dark = log[log["smooth"] < 300]                             # ___ your rule
if len(too_dark) > 0:
    print("Too dark from", too_dark["time_s"].iloc[0], "seconds")

# 3. One chart that answers it
plt.plot(log["time_s"] / 60, log["smooth"])
plt.axhline(300, color="red", linestyle="--")
plt.title(question)
plt.xlabel("time (minutes)")
plt.ylabel("light (smoothed)")
plt.show()

# 4. The honest part: what can this data NOT tell us?
print("Limits: one sensor, one place, one afternoon.")          # ___ your limits
`,
  files: { 'sensor-log.csv': DATA.sensor },
  fileNotes: [['sensor-log.csv', 'the practice log, so the template runs; replace it with yours']],
  runs: [{ expect: [/Question: When does our classroom/, /120 readings, 9\.9 minutes/, /Too dark from 4[2-4]\d seconds/, /Limits:/], charts: 1 }],
  plan: [
    { title: 'Session 28 · question and plan', say: 'A good question is specific, can be measured with our sensors, and matters to someone.', steps: [
      'Pick a question. Ideas: When does our classroom get too dark to read? How fast does a plant pot dry out? Which corner of school is noisiest (sound sensor)? How quickly does a cup of tea cool? Does the water tank fill at night?',
      'Plan on one page: the question, the sensor and pin, how often to log (every 1 s? 10 s?), for how long, and where.',
      'Build the logger in Studio (start from the Data Logger lesson). Test it for one minute and open the log in the Lab.',
    ] },
    { title: 'Session 29 · collect and analyse', steps: [
      'Run the real logging (it can run during lunch break or overnight on a laptop).',
      'Open the log in the Lab with this template. Fill in every <code>___</code>.',
      'Make one chart that answers the question. Title = the question.',
      'Write your answer in 3 sentences with numbers. Then write two limits of your data.',
    ] },
    { title: 'Session 30 · present', steps: [
      'Present in 3 minutes: question → how you measured → chart → answer → limits.',
      'Give and receive feedback with the rubric below.',
      'Save your program, CSV and chart in your portfolio.',
    ] },
  ],
  extraSections: `<section><h2>Rubric</h2><table><tr><th></th><th>Beginning</th><th>Developing</th><th>Strong</th></tr>
<tr><td>Question</td><td>Vague, or not measurable</td><td>Measurable</td><td>Specific, measurable, and it matters to someone</td></tr>
<tr><td>Data</td><td>A few readings</td><td>A planned log</td><td>A planned log, with notes on how and where it was taken</td></tr>
<tr><td>Python</td><td>Template runs</td><td>Cleaned and summarised</td><td>Own analysis beyond the template</td></tr>
<tr><td>Chart</td><td>A chart</td><td>Titled and labelled</td><td>Answers the question at a glance, honest axes</td></tr>
<tr><td>Answer and limits</td><td>An opinion</td><td>An answer with numbers</td><td>An answer with numbers, and what the data cannot tell</td></tr></table></section>`,
  challenges: ['Collect a second log on another day: is the answer the same?', 'Add a second sensor that could explain the first.', 'Present your data story to a younger class in a way they understand.'],
};

export const ALL_PYTHON = [...BASICS, ...DATA_LESSONS, ...SENSOR_LESSONS, CAPSTONE];
