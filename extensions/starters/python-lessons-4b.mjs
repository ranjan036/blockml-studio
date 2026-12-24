// CODE AI Level 4, Stage 4B (Class 11): the Python lessons, as data (same shape as
// python-lessons.mjs). build-stage4b.mjs makes the pages; test/python-lessons.test.js runs
// every program and fix-the-bug version in real Python (scikit-learn included).
// Every data file is practice data invented for the lessons (seeded), and the pages say so.
import { seeded } from './python-lab.mjs';

const r1 = (x) => Math.round(x * 10) / 10;
const INVENTED = 'practice data invented for this lesson';
const gauss = (rnd) => { let s = 0; for (let i = 0; i < 6; i++) s += rnd(); return s - 3; }; // about −3..3, spread ≈ 0.7

// ---- practice data --------------------------------------------------------------------
function sportsDay() {
  return `name,class,house,run_100m
Asha,9,Red,14.2
Bikash,10,blue,13.1
Riya,9,Green,15.0
Nayan,10, Red ,12.8
Jyoti,9,BLUE,
Dhruba,10,Green,13.6 s
Ankita,9,red,14.9
Mridul,10,Blue,12.9
Priyanka,9,green,15.4
Rahul,10,Red,13.3
Bornali,9,Blue,14.4
Pranjal,10,Green,did not run
Kabita,9,Red,14.7
Hiren,10,blue,13.0
Deepshikha,9,Green,15.1
Manash,10,RED,13.9
Bikash,10,blue,13.1
Rupjyoti,9,Blue,14.0
Pallavi,9,Green,14.6
Tanmoy,10,Red,12.6
`;
}

function rainfall() {
  const rnd = seeded(41);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const shape = [10, 25, 60, 150, 250, 330, 360, 300, 220, 110, 20, 8];
  const rows = ['month,Guwahati,Dibrugarh,Silchar'];
  months.forEach((m, i) => rows.push(`${m},${Math.round(shape[i] * (0.8 + rnd() * 0.3))},${Math.round(shape[i] * (1.05 + rnd() * 0.35))},${Math.round(shape[i] * (1.1 + rnd() * 0.35))}`));
  return rows.join('\n') + '\n';
}

function fruit() {
  const rnd = seeded(12);
  const rows = ['weight_g,redness,fruit'];
  for (let i = 0; i < 40; i++) {
    const apple = i % 2 === 0;
    const w = Math.round(apple ? 150 + gauss(rnd) * 22 : 185 + gauss(rnd) * 25);
    const red = r1(Math.max(0, Math.min(10, apple ? 7 + gauss(rnd) * 1.6 : 4 + gauss(rnd) * 1.4)));
    rows.push(`${w},${red},${apple ? 'apple' : 'orange'}`);
  }
  return rows.join('\n') + '\n';
}

function study() {
  const rnd = seeded(23);
  const rows = ['hours_studied,sleep_hours,score'];
  for (let i = 0; i < 40; i++) {
    const h = r1(rnd() * 8);
    const s = r1(5 + rnd() * 4);
    rows.push(`${h},${s},${Math.round(Math.min(100, 28 + 6 * h + 3 * s + gauss(rnd) * 7))}`);
  }
  return rows.join('\n') + '\n';
}

function shoppers() {
  const rnd = seeded(8);
  const rows = ['visits_per_month,spent_rupees'];
  const groups = [[2, 400], [10, 900], [6, 3500]];
  for (let i = 0; i < 45; i++) {
    const [v, s] = groups[i % 3];
    rows.push(`${Math.max(1, Math.round(v + gauss(rnd) * 1.6))},${Math.round(s + gauss(rnd) * s * 0.22)}`);
  }
  return rows.join('\n') + '\n';
}

function riverAlarm() {
  const rnd = seeded(19);
  const rows = ['level_m,flood_next_day'];
  for (let i = 0; i < 80; i++) {
    const level = r1(3 + rnd() * 7);
    rows.push(`${level},${level + gauss(rnd) * 1.1 > 7.5 ? 'yes' : 'no'}`);
  }
  return rows.join('\n') + '\n';
}

const SPAM = ['You have WON a free phone! Click the link now', 'Congratulations, you won 10 lakh rupees, send your bank details',
  'FREE recharge for you, click here to claim today', 'Win a free trip, reply YES now', 'Your account is blocked, click link to unlock and win reward',
  'Claim your prize money now, limited offer', 'Urgent! You won a lottery, call this number', 'Free gift card waiting, click the link',
  'Earn money fast from home, click now', 'You are selected for a free laptop, send OTP', 'Exclusive offer just for you, win cash now',
  'Last chance to claim your free reward', 'Click now to double your money', 'You won! Send your details to claim the prize',
  'Free data pack, click link to win', 'Lucky winner! Claim your free phone today', 'Get a loan with no checks, click now',
  'Congratulations winner, your prize is ready, click', 'Free movie tickets, send OTP to claim', 'Win big today, click the link now'];
const HAM = ['Are you coming to school tomorrow?', 'Mummy, I will be late, I have football practice', 'Can you send me the maths homework?',
  'The science test is on Monday', 'Happy birthday! See you at the party', 'Please buy milk on the way home', 'Did you finish the project?',
  'Let us meet at the library at 4', 'Grandma is coming on Sunday', 'The bus is late today', 'Thank you for the notes',
  'What time does the match start?', 'I forgot my lunch box at your house', 'Good luck for the exam tomorrow', 'Can we practise the song after class?',
  'Dinner is ready, come home', 'The robotics club meets on Friday', 'Did you see the rain today?', 'Please call me when you reach', 'Our team won the quiz!'];
function messages() {
  const rnd = seeded(3);
  const all = [...SPAM.map((t) => [t, 'spam']), ...HAM.map((t) => [t, 'ham'])];
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return ['text,label', ...all.map(([t, l]) => `"${t}",${l}`)].join('\n') + '\n';
}

function shoes() {
  const rnd = seeded(15);
  const rows = ['height_cm,shoe_size,group'];
  for (let i = 0; i < 30; i++) { const h = 158 + gauss(rnd) * 9; rows.push(`${Math.round(h)},${r1(Math.max(4, (h - 100) / 7.5 + gauss(rnd) * 0.5))},Class 10`); }
  for (let i = 0; i < 15; i++) { const h = 135 + gauss(rnd) * 7; rows.push(`${Math.round(h)},${r1(Math.max(1, (h - 100) / 7.5 + 1.6 + gauss(rnd) * 0.4))},Class 6`); }
  return rows.join('\n') + '\n';
}

function roomLog() {
  const rnd = seeded(27);
  const rows = ['time_s,light,temp,label'];
  let t = 0;
  for (const [label, light, temp, n] of [['cosy', 540, 480, 30], ['too dark', 290, 470, 30], ['too hot', 560, 600, 30]]) {
    for (let i = 0; i < n; i++) {
      rows.push(`${r1(t)},${Math.round(light + gauss(rnd) * 120)},${Math.round(temp + gauss(rnd) * 60)},${label}`);
      t += 0.5;
    }
  }
  return rows.join('\n') + '\n';
}

function mangoes() {
  const rnd = seeded(31);
  const rows = ['firmness,smell,ripe'];
  for (let i = 0; i < 120; i++) {
    const f = r1(rnd() * 10);
    const sm = r1(rnd() * 10);
    rows.push(`${f},${sm},${(10 - f) * 0.6 + sm * 0.4 + gauss(rnd) * 1.4 > 5 ? 'yes' : 'no'}`);
  }
  return rows.join('\n') + '\n';
}

export const DATA_4B = { sports: sportsDay(), rainfall: rainfall(), fruit: fruit(), study: study(), shoppers: shoppers(), river: riverAlarm(), messages: messages(), shoes: shoes(), room: roomLog(), mangoes: mangoes() };

// ---- Module 1: Python with libraries --------------------------------------------------
export const LIBRARIES = [
  {
    slug: 'library-tour', title: 'A Tour of Python\'s Libraries', sessions: 1,
    objective: 'I can import a library, use its functions, and find out what a library can do.',
    about: 'Python comes with hundreds of ready-made libraries: <code>math</code> for maths, <code>random</code>, <code>datetime</code> for dates, <code>statistics</code> for averages. Other people\'s libraries (numpy, pandas, scikit-learn) turn Python into a tool for science and AI. Today: a quick tour, and how to read what a library offers.',
    learn: ['<code>import math</code> and <code>from statistics import mean</code>', '<code>math.sqrt</code>, <code>math.pi</code>', 'Dates with <code>datetime</code>', '<code>statistics.mean / median / mode</code>', '<code>help()</code> and <code>dir()</code> to explore a library'],
    applied: 'Professional programmers spend much of their time using libraries rather than writing everything themselves.',
    realLife: 'An app that tells you how many days are left until your exam uses a date library.',
    funFact: 'Python\'s motto is "batteries included": a lot comes built in.',
    code: `import math
import random
from datetime import date
from statistics import mean, median, mode

print("Square root of 2:", round(math.sqrt(2), 4))
print("Area of a circle with radius 7:", round(math.pi * 7 ** 2, 1))

exam = date(2027, 3, 1)
today = date(2026, 12, 20)
print("Days until the exam:", (exam - today).days)

marks = [72, 85, 64, 90, 58, 77, 85]
print("Mean:", round(mean(marks), 1), " Median:", median(marks), " Mode:", mode(marks))

random.seed(7)
print("A random team order:", random.sample(["Red", "Blue", "Green", "Yellow"], 4))
`,
    runs: [{ expect: [/Square root of 2: 1\.4142\n/, /Area of a circle with radius 7: 153\.9\n/, /Days until the exam: 71\n/, /Mean: 75\.9 {2}Median: 77 {2}Mode: 85\n/, /A random team order: \['\w+', '\w+', '\w+', '\w+'\]/] }],
    plan: [{ title: 'Session 1', say: 'Stage 4B: Python with libraries, then machine learning. Today: what is already in the toolbox?', steps: [
      'Run it. Change <code>today</code> to today\'s date.',
      'How many days old are you? Use <code>date</code> and your birthday.',
      'Type <code>print(dir(math))</code>: pick two functions you have never seen and try them.',
      'Why is the median different from the mean here? When is the median the better "middle"?',
      'Open the 🐞 version and read the error.',
    ] }],
    bug: {
      symptom: 'The program stops at once with <i>NameError: name \'sqrt\' is not defined</i>.',
      hints: ['How was <code>math</code> imported?', 'When you write <code>import math</code>, how must you call its functions?'],
      answer: 'With <code>import math</code>, the functions live inside <code>math</code>: write <code>math.sqrt(2)</code>. Only <code>from math import sqrt</code> lets you write <code>sqrt(2)</code> on its own.',
      change: ['round(math.sqrt(2), 4)', 'round(sqrt(2), 4)'],
      run: { error: 'NameError' },
    },
    challenges: ['Print what weekday you were born on (<code>.strftime("%A")</code>).', 'Simulate 1000 dice rolls with <code>random</code> and count the sixes.', 'Find the hypotenuse of a 5 by 12 triangle with <code>math.hypot</code>.'],
    words: [['import math', 'use a library; write math.sqrt'], ['from x import y', 'use y on its own'], ['help(x) / dir(x)', 'what is in it?']],
  },
  {
    slug: 'numpy-arrays', title: 'NumPy: Fast Maths on Whole Arrays', sessions: 2,
    objective: 'I can do maths on a whole array at once with NumPy, and pick values with a test.',
    about: 'A Python list needs a loop to add 5 to every mark. A NumPy array does it in one line, and millions of times faster on big data. Every AI library is built on NumPy arrays: images, sounds and sensor logs are all arrays of numbers.',
    learn: ['<code>np.array</code>', 'Maths on every item: <code>marks + 5</code>, <code>marks * 1.1</code>', '<code>.mean()</code>, <code>.max()</code>, <code>.argmax()</code>', 'Picking with a test: <code>marks[marks &gt;= 75]</code>', '2-D arrays: rows and columns, <code>.shape</code>'],
    applied: 'Weather models, image editing, games physics and every neural network run on arrays like these.',
    realLife: 'A photo on your phone is an array: height × width × 3 colour numbers.',
    funFact: 'NumPy is used by scientists who made the first image of a black hole (2019).',
    code: `import numpy as np

marks = np.array([72, 85, 64, 90, 58, 77])
print("Marks:", marks)
print("Plus 5 grace marks:", marks + 5)
print("Out of 50:", marks / 2)
print("Average:", round(marks.mean(), 1), " Highest:", marks.max(), " at position", marks.argmax())
print("Passed (>= 60):", marks[marks >= 60])
print("How many passed:", (marks >= 60).sum())

# A table: 3 students x 4 tests
tests = np.array([[72, 80, 65, 90],
                  [85, 88, 91, 79],
                  [64, 70, 58, 75]])
print("Shape:", tests.shape)
print("Each student's average:", tests.mean(axis=1).round(1))
print("Each test's average:", tests.mean(axis=0).round(1))
`,
    runs: [{ expect: [/Plus 5 grace marks: \[77 90 69 95 63 82\]/, /Average: 74\.3 {2}Highest: 90 {2}at position 3/, /Passed \(>= 60\): \[72 85 64 90 77\]/, /How many passed: 5/, /Shape: \(3, 4\)/, /Each student's average: \[76\.8 85\.8 66\.8\]/] }],
    plan: [
      { title: 'Session 2', steps: [
        'Run it and compare with the Class Marks lesson from Stage 4A: how many loops did that need?',
        'Scale the marks so the top mark becomes 100: <code>marks / marks.max() * 100</code>.',
        'Print the marks above the average.',
      ] },
      { title: 'Session 3', steps: [
        'Make a 7 × 3 array: the temperature at 8 am, 1 pm and 6 pm for a week. Which day was hottest at 1 pm?',
        '<code>np.arange(0, 10, 0.5)</code> and <code>np.linspace(0, 1, 5)</code>: what do they make?',
        'Time it: add 1 to a million numbers with a list loop, then with NumPy (<code>import time</code>).',
        'Open the 🐞 version: what does + do to a list?',
      ] },
    ],
    bug: {
      symptom: 'The program stops at the grace-marks line with <i>TypeError: can only concatenate list (not "int") to list</i>.',
      hints: ['Is <code>marks</code> a NumPy array or a plain list in the 🐞 version?', 'What does + mean for two lists? For a list and a number?'],
      answer: 'The 🐞 version makes <code>marks</code> a plain list. A list + a number is an error (lists only join to lists). <code>np.array([...])</code> makes maths work on every item.',
      change: ['marks = np.array([72, 85, 64, 90, 58, 77])', 'marks = [72, 85, 64, 90, 58, 77]'],
      run: { error: 'TypeError' },
    },
    challenges: ['Convert a week of °C temperatures to °F in one line.', 'Make a 10 × 10 times-table array with <code>np.outer</code>.', 'Count how many numbers in <code>np.random.rand(1000)</code> are above 0.5.'],
    words: [['np.array([...])', 'an array'], ['a[a > 5]', 'only the items that pass'], ['.shape', 'rows, columns'], ['axis=0 / axis=1', 'down the columns / along the rows']],
  },
  {
    slug: 'images-are-numbers', title: 'Images Are Numbers', sessions: 1,
    objective: 'I can make and change a picture as an array of numbers: flip, invert, brighten and threshold it.',
    about: 'A black-and-white picture is a grid of numbers: 0 is black, 255 is white. Draw a smiley as a 10 × 10 array, then change the numbers to flip it, make a negative, and threshold it (everything darker than half becomes black): what a camera AI does first with every photo.',
    learn: ['A greyscale image is a 2-D array of 0–255', '<code>plt.imshow(img, cmap="gray")</code>', 'Flip with <code>img[::-1]</code>, negative with <code>255 - img</code>', 'Threshold with a test', 'Colour images have 3 numbers per pixel (red, green, blue)'],
    applied: 'Phone camera filters, medical scans and face detection all start as array maths.',
    realLife: 'A scanner app turns your notebook page black and white with a threshold so the text is sharp.',
    funFact: 'A 12-megapixel photo is 36 million numbers.',
    code: `import numpy as np
import matplotlib.pyplot as plt

img = np.full((10, 10), 230)        # a light grey square
img[2:4, 2:4] = 20                  # left eye
img[2:4, 6:8] = 20                  # right eye
img[6, 2:8] = 30                    # mouth
img[5, 1] = 30
img[5, 8] = 30

flipped = img[::-1]                 # upside down
negative = 255 - img
threshold = np.where(img < 128, 0, 255)

fig, ax = plt.subplots(1, 4, figsize=(9, 2.6))
for a, picture, name in zip(ax, [img, flipped, negative, threshold], ["original", "flipped", "negative", "threshold"]):
    a.imshow(picture, cmap="gray", vmin=0, vmax=255)
    a.set_title(name)
    a.axis("off")
plt.show()

print("Size:", img.shape, " darkest:", img.min(), " brightest:", img.max())
print("Dark pixels:", (img < 128).sum())
`,
    runs: [{ expect: [/Size: \(10, 10\) {2}darkest: 20 {2}brightest: 230/, /Dark pixels: 16/], charts: 1 }],
    output: 'Size: (10, 10)  darkest: 20  brightest: 230\nDark pixels: 16\n',
    plan: [{ title: 'Session 4', steps: [
      'Run it: four smileys. Find the mouth in the array code.',
      'Draw your initial in the array instead.',
      'Mirror it left-right (hint: <code>img[:, ::-1]</code>) and make it brighter by 40 (keep within 255 with <code>np.clip</code>).',
      'Make a colour image: <code>np.zeros((10, 10, 3))</code> and set one row to red [1, 0, 0].',
      'Open the 🐞 version: why is the negative wrong?',
    ] }],
    bug: {
      symptom: 'The "negative" picture looks almost completely black instead of a light face on a dark background.',
      hints: ['What is −230? Can a pixel be negative?', 'In a negative, white (255) should become black (0).'],
      answer: 'The 🐞 version uses <code>-img</code>, which gives negative numbers; with the 0–255 scale they all show as black. A negative is <code>255 - img</code>.',
      change: ['negative = 255 - img', 'negative = -img'],
      run: { charts: 1 },
    },
    challenges: ['Blur the image: each pixel becomes the average of itself and its neighbours.', 'Make an 8 × 8 chessboard with <code>np.indices</code> and %.', 'Count the dark pixels in each row.'],
    words: [['img[r, c]', 'the pixel in row r, column c'], ['img[2:4, 2:4]', 'a block of pixels'], ['np.where(test, a, b)', 'a where the test is true, else b'], ['plt.imshow', 'show an array as a picture']],
  },
  {
    slug: 'cleaning-data', title: 'Cleaning Messy Data: Sports Day', sessions: 2,
    objective: 'I can find and fix messy data: missing values, numbers stored as text, inconsistent spelling and duplicates.',
    about: 'Real data is messy. The sports-day sheet was typed by three teachers: house names in different cases, a time written "13.6 s", one "did not run", a missing time and a student entered twice. Data scientists say most of their time goes on cleaning. Today you clean it, then find each house\'s fastest runner.',
    learn: ['<code>.isna()</code> and <code>.dropna()</code>', '<code>.str.strip().str.title()</code> for tidy text', '<code>pd.to_numeric(…, errors="coerce")</code>', '<code>.drop_duplicates()</code>', 'Checking the data before and after'],
    applied: 'Hospitals, banks and election offices clean data before anyone may trust a result.',
    realLife: 'Aadhaar enrolment data is checked for duplicates so the same person is not counted twice.',
    funFact: 'A misspelt column or a "13.6 s" can make a whole analysis wrong without any error message.',
    code: `import pandas as pd

day = pd.read_csv("sports-day.csv")
print("Rows:", len(day))
print("Houses as typed:", sorted(day["house"].unique()))

# 1. Tidy text: remove spaces at the ends, make "Red" / "RED" / " red " the same
day["house"] = day["house"].str.strip().str.title()

# 2. Times as numbers: "13.6 s" -> 13.6, "did not run" -> missing
day["run_100m"] = pd.to_numeric(day["run_100m"].str.replace("s", "").str.strip(), errors="coerce")

# 3. Remove the student typed twice, then rows with no time
day = day.drop_duplicates()
print("Missing times:", day["run_100m"].isna().sum())
day = day.dropna(subset=["run_100m"])

print("Clean rows:", len(day), " Houses:", sorted(day["house"].unique()))
fastest = day.loc[day.groupby("house")["run_100m"].idxmin(), ["house", "name", "run_100m"]]
print(fastest.to_string(index=False))
`,
    files: { 'sports-day.csv': DATA_4B.sports },
    fileNotes: [['sports-day.csv', `20 rows typed by hand, with mistakes on purpose (${INVENTED})`]],
    runs: [{ expect: [/Rows: 20\n/, /Missing times: 2\n/, /Clean rows: 17 {2}Houses: \['Blue', 'Green', 'Red'\]/, /Blue +Mridul +12\.9/, /Green +Dhruba +13\.6/, /Red +Tanmoy +12\.6/] }],
    plan: [
      { title: 'Session 5', say: 'Look before you clean: open the CSV and list every problem you can see.', steps: [
        'Download <code>sports-day.csv</code> from the Files box and list its problems on paper.',
        'Run the program step by step: put a <code>print(day)</code> after each step.',
        'Which problems did the program fix? Which did it hide (the two students with no time)?',
      ] },
      { title: 'Session 6', steps: [
        'Add the average time per house, and per class.',
        'Should a missing time be dropped or filled with the average? Discuss who is treated fairly.',
        'Find a messy table of your own (a class attendance sheet) and clean it.',
        'Open the 🐞 version: which house wins now?',
      ] },
    ],
    bug: {
      symptom: 'The fastest list shows five houses: Blue, Green, Red, and also "Blue" and "Red" again, with different winners.',
      hints: ['Print <code>day["house"].unique()</code> after cleaning.', 'Is " Red " the same text as "Red"?'],
      answer: 'The 🐞 version only uses <code>.str.title()</code>, not <code>.str.strip()</code>, so " Red " (with spaces) is still a different house. Clean both the case and the spaces.',
      change: ['day["house"].str.strip().str.title()', 'day["house"].str.title()'],
      run: { expect: [/Houses: \[' Red ', 'Blue', 'Green', 'Red'\]/] },
    },
    challenges: ['Flag impossible times (under 10 s or over 30 s) before trusting them.', 'Save the clean table as <code>sports-day-clean.csv</code>.', 'Count how many rows each cleaning step removed, and print a cleaning report.'],
    words: [['.str.strip()', 'remove spaces at the ends'], ['.str.title()', 'Capital First Letter'], ['pd.to_numeric(x, errors="coerce")', 'text to numbers; bad text becomes missing'], ['.dropna() / .drop_duplicates()', 'remove missing / repeated rows']],
  },
  {
    slug: 'distributions', title: 'Seeing the Spread: Histograms and Box Plots', sessions: 1,
    objective: 'I can show how data is spread with a histogram and a box plot, and explain mean, median and spread.',
    about: 'An average hides a lot. Two classes can both average 7 hours of sleep, one with everyone near 7 and one split between 5 and 9. Histograms and box plots show the whole spread, and the standard deviation measures it in one number.',
    learn: ['<code>plt.hist</code> with bins', '<code>plt.boxplot</code>: median, quartiles, outliers', 'Standard deviation <code>.std()</code>', 'Why an outlier pulls the mean but not the median'],
    applied: 'Doctors read growth charts; exam boards check mark distributions before results.',
    realLife: 'A school may look at the spread of marks, not just the average, before deciding a test was too hard.',
    funFact: 'Many natural measurements, like heights, make a bell-shaped histogram called the normal distribution.',
    code: `import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(4)
class_a = rng.normal(7, 0.5, 40).round(1)                 # everyone near 7 hours
class_b = np.concatenate([rng.normal(5.5, 0.5, 20), rng.normal(8.5, 0.5, 20)]).round(1)

for name, sleep in [("Class A", class_a), ("Class B", class_b)]:
    print(name, " mean:", round(sleep.mean(), 1), " median:", round(np.median(sleep), 1), " spread (std):", round(sleep.std(), 1))

fig, ax = plt.subplots(1, 2, figsize=(9, 3))
ax[0].hist([class_a, class_b], bins=10, label=["Class A", "Class B"])
ax[0].set_xlabel("hours of sleep")
ax[0].legend()
ax[1].boxplot([class_a, class_b])
ax[1].set_xticks([1, 2], ["Class A", "Class B"])
plt.show()
`,
    codeNote: 'The sleep numbers are made by the program (random, but the same every time: <code>default_rng(4)</code>).',
    runs: [{ expect: [/Class A {2}mean: 6\.9 {2}median: 7\.0 {2}spread \(std\): 0\.5\n/, /Class B {2}mean: 7\.0 {2}median: 7\.0 {2}spread \(std\): 1\.6\n/], charts: 1 }],
    plan: [{ title: 'Session 7', steps: [
      'Run it. Both means are about 7. Describe each class\'s histogram in one sentence.',
      'Add one student who sleeps 14 hours to Class A. What happens to the mean? The median?',
      'Draw a histogram of the heights in the Stage 4A class survey.',
      'Open the 🐞 version: what does the histogram show now?',
    ] }],
    bug: {
      symptom: 'Class B\'s histogram is just one wide block: the two groups (around 5.5 and 8.5 hours) can no longer be seen.',
      hints: ['How many bins (bars) does the histogram use?'],
      answer: 'The 🐞 version draws with <code>bins=1</code>, so all the data goes into one bar. Too few bins hide the shape; too many make it noisy. Try 8–15.',
      change: ['bins=10', 'bins=1'],
      run: { charts: 1 },
    },
    challenges: ['Plot a histogram of 1000 dice rolls, then of the sum of two dice. Why are the shapes different?', 'Find the outliers in the Sports Day times with a box plot.'],
    words: [['plt.hist(x, bins=10)', 'a histogram'], ['plt.boxplot', 'median, middle half, whiskers, outliers'], ['.std()', 'standard deviation: the typical distance from the mean']],
  },
  {
    slug: 'objects', title: 'Objects: Your Own Robot Class', sessions: 1,
    objective: 'I can write a class with attributes and methods, and make several objects from it.',
    about: 'A class is a blueprint; objects are the things built from it. A <code>Robot</code> class keeps each robot\'s name, position and battery, and gives it methods: <code>forward</code>, <code>charge</code>, <code>report</code>. Every library you use is built from classes: a pandas DataFrame and a scikit-learn model are objects.',
    learn: ['<code>class Robot:</code> and <code>__init__</code>', '<code>self</code>: this object\'s own values', 'Methods: functions that belong to an object', 'Many objects from one class', 'Why <code>model.fit()</code> and <code>df.head()</code> have a dot'],
    applied: 'Games keep every player, enemy and bullet as an object; apps keep every user as an object.',
    realLife: 'In a game, every car on the track is an object of the same Car class, each with its own position and speed.',
    funFact: 'In Python, even a number is an object: try <code>(5).bit_length()</code>.',
    code: `class Robot:
    def __init__(self, name, battery=100):
        self.name = name
        self.battery = battery
        self.x = 0

    def forward(self, steps):
        if self.battery < steps * 5:
            print(self.name, "is too tired to go", steps, "steps")
            return
        self.x = self.x + steps
        self.battery = self.battery - steps * 5

    def charge(self):
        self.battery = 100

    def report(self):
        print(f"{self.name}: at x={self.x}, battery {self.battery}%")

rover = Robot("Rover")
tiny = Robot("Tiny", battery=30)

rover.forward(4)
tiny.forward(4)
tiny.forward(10)
tiny.charge()
tiny.forward(10)
rover.report()
tiny.report()
`,
    runs: [{ expect: [/Tiny is too tired to go 10 steps\nRover: at x=4, battery 80%\nTiny: at x=14, battery 50%\n/] }],
    output: 'Tiny is too tired to go 10 steps\nRover: at x=4, battery 80%\nTiny: at x=14, battery 50%\n',
    plan: [{ title: 'Session 8', steps: [
      'Before you run it, predict the two reports. Then run.',
      'Add a <code>back(steps)</code> method.',
      'Make a list of five robots and move them all with a loop.',
      'Add a <code>race</code>: each robot moves a random number of steps until one reaches x = 20.',
      'Open the 🐞 version: why does the battery never go down?',
    ] }],
    bug: {
      symptom: 'Both robots move, but the report shows their batteries still at 100% and 30%.',
      hints: ['In <code>forward</code>, which battery is changed?', 'What is the difference between <code>battery</code> and <code>self.battery</code>?'],
      answer: 'The 🐞 version writes <code>battery = self.battery - steps * 5</code>: that makes a new local variable that disappears when the method ends. The object\'s own value is <code>self.battery</code>.',
      change: ['        self.battery = self.battery - steps * 5', '        battery = self.battery - steps * 5'],
      run: { expect: [/Rover: at x=4, battery 100%/] },
    },
    challenges: ['Make a <code>BankAccount</code> class with deposit, withdraw (not below 0) and a history list.', 'Give Robot a <code>__str__</code> method so <code>print(rover)</code> works.'],
    words: [['class Name:', 'a blueprint'], ['__init__', 'runs when an object is made'], ['self', 'this object'], ['obj.method()', 'ask an object to do something']],
  },
  {
    slug: 'text-data', title: 'Words as Data', sessions: 1,
    objective: 'I can count words in a text, find the most common ones and turn sentences into numbers.',
    about: 'Computers cannot read, but they can count. Split a text into words, count them with <code>Counter</code>, remove common "stop words", and you can see what a text is about. Counting words is also how the spam filter in Module 2 turns messages into numbers a model can learn from.',
    learn: ['<code>.lower()</code>, <code>.split()</code> and cleaning punctuation', '<code>collections.Counter</code> and <code>.most_common</code>', 'Stop words', 'A bag of words: a sentence as word counts'],
    applied: 'Search engines, spam filters and chatbots all begin by turning words into numbers.',
    realLife: 'Social media "trending" lists count the words people are using most right now.',
    funFact: 'In English, "the" makes up about 5% of all the words people write.',
    code: `from collections import Counter
import string

text = """The Brahmaputra is a mighty river. The river floods in the monsoon,
and the floods bring new soil to the fields. Farmers plant rice after the floods.
The river is also home to the Gangetic dolphin."""

clean = text.lower().translate(str.maketrans("", "", string.punctuation))
words = clean.split()
print("Words:", len(words), " Different words:", len(set(words)))

stop = {"the", "is", "a", "in", "and", "to", "after", "also"}
counts = Counter(w for w in words if w not in stop)
print("Most common:", counts.most_common(3))

# A bag of words: each sentence as counts of the chosen words
vocabulary = ["river", "floods", "rice", "dolphin"]
for sentence in text.lower().split("."):
    if sentence.strip():
        print([sentence.split().count(w) for w in vocabulary], sentence.strip()[:40])
`,
    runs: [{ expect: [/Words: 36 {2}Different words: 23\n/, /Most common: \[\('river', 3\), \('floods', 3\), \('brahmaputra', 1\)\]/, /\[1, 0, 0, 0\] the brahmaputra is a mighty river/] }],
    plan: [{ title: 'Session 9', steps: [
      'Run it. Which words tell you what the text is about?',
      'Paste a paragraph from your English textbook and find its top 5 words.',
      'Add to the stop words until the top words are all meaningful.',
      'Why does the bag of words for "floods," and "floods" differ? Fix it.',
      'Open the 🐞 version: what are the most common words now?',
    ] }],
    bug: {
      symptom: 'The most common words are "the" (8 times), "river" and "floods": "the" tells us nothing.',
      hints: ['Which words does the counter skip?'],
      answer: 'The 🐞 version counts every word, including stop words, so "the" wins. Leave out the stop words: <code>Counter(w for w in words if w not in stop)</code>.',
      change: ['Counter(w for w in words if w not in stop)', 'Counter(words)'],
      run: { expect: [/Most common: \[\('the', 8\)/] },
    },
    challenges: ['Find the longest word.', 'Count words in two texts and print the words that appear in both.', 'Draw a bar chart of the top 10 words.'],
    words: [['text.split()', 'cut text into words'], ['Counter(words)', 'count each word'], ['.most_common(3)', 'the top 3'], ['set(words)', 'each word once']],
  },
  {
    slug: 'rain-report', title: 'Mini Project: A Rainfall Report', sessions: 1,
    objective: 'I can combine pandas, NumPy and charts into a short report that answers questions with numbers.',
    about: 'Put Module 1 together: a table of monthly rainfall for three towns. Answer three questions with code (which town is wettest, which month, how much of the year\'s rain falls in the monsoon) and make one clear chart.',
    learn: ['Planning questions before code', 'Column totals and <code>.idxmax()</code>', 'A percentage of a total', 'A grouped chart from a DataFrame: <code>.plot.bar()</code>', 'Writing answers as sentences with numbers'],
    applied: 'Agriculture offices, insurance companies and town planners write reports like this every year.',
    realLife: 'Farmers plan sowing by how much rain is expected in each month.',
    funFact: 'Mawsynram and Cherrapunji in Meghalaya, next door to Assam, are among the wettest places on Earth.',
    code: `import pandas as pd
import matplotlib.pyplot as plt

rain = pd.read_csv("rainfall.csv", index_col="month")
towns = rain.columns.tolist()

totals = rain.sum()
print("Rain in the year (mm):")
print(totals.to_string())
print("Wettest town:", totals.idxmax())

monthly = rain.mean(axis=1)
print("Wettest month on average:", monthly.idxmax())

monsoon = rain.loc[["Jun", "Jul", "Aug", "Sep"]].sum()
share = (monsoon / totals * 100).round()
print("Share of the year's rain in June-September (%):")
print(share.to_string())

rain.plot.bar(figsize=(9, 3.5))
plt.ylabel("rain (mm)")
plt.title("Monthly rainfall")
plt.show()
`,
    files: { 'rainfall.csv': DATA_4B.rainfall },
    fileNotes: [['rainfall.csv', `monthly rain for three towns, ${INVENTED} (shaped like a real monsoon year, but not real measurements)`]],
    runs: [{ expect: [/Wettest town: (Dibrugarh|Silchar)\n/, /Wettest month on average: Jul\n/, /Guwahati +\d\d\.0\n/], charts: 1 }],
    plan: [{ title: 'Session 10 · mini project', say: 'A report answers questions. Write the questions first, then the code, then the sentences.', steps: [
      'Run it. Write the three answers as sentences with numbers.',
      'Add a question of your own and answer it (driest month? biggest month-to-month jump?).',
      'Make one more chart that a farmer would find useful.',
      'Compare with real data: the India Meteorological Department publishes rainfall; how close is our practice data to Guwahati\'s real year?',
      'Open the 🐞 version: is Guwahati\'s "share" believable?',
    ] }],
    bug: {
      symptom: 'The monsoon "share" comes out over 100%: more rain in four months than in the whole year.',
      hints: ['Which months are added up in <code>monsoon</code>?'],
      answer: 'The 🐞 version divides each town\'s monsoon rain by <code>monthly.max()</code>: the rain of one month (the wettest, averaged over the towns), not the town\'s own total for the year. A share must be divided by its own whole: <code>monsoon / totals * 100</code>.',
      change: ['share = (monsoon / totals * 100).round()', 'share = (monsoon / monthly.max() * 100).round()'],
      run: { expect: [/Share of the year's rain in June-September \(%\):\nGuwahati +\d{3,}\.0/] },
    },
    challenges: ['Turn the report into a function <code>report(file)</code> that works for any rainfall CSV.', 'Write the answers into a text file <code>report.txt</code>.'],
  },
];

// ---- Module 2: machine learning and honest evaluation ---------------------------------
export const ML = [
  {
    slug: 'first-classifier', title: 'Your First Classifier: Apple or Orange?', sessions: 2,
    objective: 'I can train a classifier with scikit-learn, test it on fruit it never saw, and use it to predict.',
    about: 'In Stage 4A you wrote the learning loop yourself. Real projects use <b>scikit-learn</b>: the same few lines train hundreds of kinds of model. Today\'s model sorts fruit by weight and redness, using <b>k nearest neighbours</b>: a new fruit gets the answer most of its closest neighbours have.',
    learn: ['Features (what we measure) and the label (the answer): <code>X</code> and <code>y</code>', '<code>train_test_split</code> keeps test data hidden', '<code>KNeighborsClassifier</code>: <code>.fit</code>, <code>.predict</code>, <code>.score</code>', 'A scatter chart coloured by label', 'Predicting a new fruit'],
    applied: 'Fruit-sorting machines in packing houses use cameras and models like this to grade fruit by size and colour.',
    realLife: 'Your phone\'s photo app sorts pictures into people, food and places with classifiers.',
    funFact: 'The k-nearest-neighbours idea is more than 70 years old: it was described in 1951.',
    code: `import pandas as pd
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier

fruit = pd.read_csv("fruit.csv")
X = fruit[["weight_g", "redness"]]   # features: what we measure
y = fruit["fruit"]                    # label: the answer

for name, colour in [("apple", "red"), ("orange", "orange")]:
    part = fruit[fruit["fruit"] == name]
    plt.scatter(part["weight_g"], part["redness"], color=colour, label=name)
plt.xlabel("weight (g)")
plt.ylabel("redness (0-10)")
plt.legend()
plt.show()

# Keep a quarter of the fruit hidden for the test
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=1)
print("Training fruit:", len(X_train), " Test fruit:", len(X_test))

model = KNeighborsClassifier(n_neighbors=3)
model.fit(X_train, y_train)
print("Accuracy on the test fruit:", round(model.score(X_test, y_test) * 100), "%")

new = pd.DataFrame({"weight_g": [182], "redness": [4.5]})
print("A 182 g fruit with redness 4.5 is probably an", model.predict(new)[0])
`,
    files: { 'fruit.csv': DATA_4B.fruit },
    fileNotes: [['fruit.csv', `40 fruit: weight, redness and the answer, ${INVENTED}`]],
    runs: [{ expect: [/Training fruit: 30 {2}Test fruit: 10\n/, /Accuracy on the test fruit: 80 %\n/, /is probably an orange\n/], charts: 1 }],
    plan: [
      { title: 'Session 11', say: 'Machine learning in three lines: make the model, fit it to examples, ask it.', steps: [
        'Look at the chart first. Could you draw a line that separates apples from oranges? Where would it go?',
        'Run it. How many fruit did the model learn from? How many were kept for the test?',
        'Predict three fruit of your own: a 140 g fruit with redness 8, a 200 g fruit with redness 3, and one right on the border.',
        'Change <code>n_neighbors</code> to 1, 5 and 15. Write down the test accuracy each time.',
      ] },
      { title: 'Session 12', steps: [
        'Change <code>random_state</code> to 2, 3 and 4: a different quarter is hidden each time. Does the accuracy change? Why does that matter?',
        'Make a fruit the model gets wrong. Where is it on the chart?',
        'Measure 10 real fruits at home (kitchen scale, redness by eye 0–10) and test the model on them.',
        'Open the 🐞 version. Is 100% believable?',
      ] },
    ],
    bug: {
      symptom: 'The model now scores 100% on the test, even though it learned from only 10 fruit.',
      hints: ['Which fruit does <code>.fit</code> learn from in the 🐞 version?', 'Which fruit is it tested on?'],
      answer: 'The 🐞 version fits the model on the <b>test</b> fruit (<code>model.fit(X_test, y_test)</code>) and then tests it on the same fruit: with one neighbour, every test fruit finds itself, so it has seen every answer. A test only counts on data the model never learned from. Fit on <code>X_train, y_train</code>.',
      change: ['model = KNeighborsClassifier(n_neighbors=3)\nmodel.fit(X_train, y_train)', 'model = KNeighborsClassifier(n_neighbors=1)\nmodel.fit(X_test, y_test)'],
      run: { expect: [/Accuracy on the test fruit: 100 %/] },
    },
    challenges: ['Add a third fruit, mosambi, with your own invented measurements. Can the model learn three classes?', 'Print the 3 nearest neighbours of the new fruit with <code>model.kneighbors(new)</code>.', 'Plot the new fruit on the chart as a black star.'],
    words: [['features (X)', 'what we measure'], ['label (y)', 'the answer we want'], ['.fit(X, y)', 'learn from examples'], ['.predict(X)', 'give answers'], ['.score(X, y)', 'accuracy, 0 to 1']],
  },
  {
    slug: 'decision-tree', title: 'Decision Trees: Rules You Can Read', sessions: 1,
    objective: 'I can train a decision tree, print its rules, and explain how it decides.',
    about: 'A k-nearest-neighbours model cannot tell you <i>why</i>. A <b>decision tree</b> can: it learns a few yes/no questions ("Is the weight above 167 g?") and you can read them, draw them and check them. You built if-else rules by hand in Level 1; here the computer finds the rules.',
    learn: ['<code>DecisionTreeClassifier(max_depth=2)</code>', 'Reading the rules with <code>export_text</code>', 'Drawing the tree with <code>plot_tree</code>', 'Why short trees are easier to trust', 'Explainable AI'],
    applied: 'Banks and hospitals often prefer models whose decisions can be explained to the people they affect.',
    realLife: 'A doctor\'s checklist (fever? then rash? then…) is a decision tree written by people.',
    funFact: 'Many rules about AI say a person may ask why a computer made a decision about them: trees can answer.',
    code: `import pandas as pd
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier, export_text, plot_tree

fruit = pd.read_csv("fruit.csv")
features = ["weight_g", "redness"]
X_train, X_test, y_train, y_test = train_test_split(fruit[features], fruit["fruit"], test_size=0.25, random_state=1)

tree = DecisionTreeClassifier(max_depth=2, random_state=0)
tree.fit(X_train, y_train)
print("Test accuracy:", round(tree.score(X_test, y_test) * 100), "%")
print(export_text(tree, feature_names=features))

plt.figure(figsize=(8, 4))
plot_tree(tree, feature_names=features, class_names=tree.classes_, filled=True)
plt.show()
`,
    files: { 'fruit.csv': DATA_4B.fruit },
    fileNotes: [['fruit.csv', `40 fruit, ${INVENTED}`]],
    runs: [{ expect: [/Test accuracy: 100 %\n/, /\|--- redness <= 6\.00\n/, /\|   \|--- weight_g <= 147\.00\n/], charts: 1 }],
    plan: [{ title: 'Session 13', say: 'A model you can read is a model you can check.', steps: [
      'Run it. Read the rules aloud as if-else sentences.',
      'Follow the tree by hand for a 182 g fruit with redness 4.5. Does it agree with the kNN model?',
      'Change <code>max_depth</code> to 1 and to 5. How do the rules and the accuracy change?',
      'Write the depth-2 tree as an if-elif-else Python function <code>guess(weight, redness)</code>.',
      'Open the 🐞 version. Can you still read the rules?',
    ] }],
    bug: {
      symptom: 'The rules print as <code>feature_0 &lt;= …</code> and <code>feature_1 &gt; …</code>: nobody can tell which is weight and which is redness.',
      hints: ['What does <code>export_text</code> need to know to print real names?'],
      answer: 'The 🐞 version leaves out <code>feature_names=features</code>, so the tree only knows column numbers. An explainable model is only explainable if its rules use the real names.',
      change: ['print(export_text(tree, feature_names=features))', 'print(export_text(tree))'],
      run: { expect: [/feature_0/] },
    },
    challenges: ['Turn the rules into Studio blocks (if-else with two tests) that make a sprite say "apple" or "orange".', 'Which feature does the tree ask about first? Why might that one matter most?', 'Train a tree on the class survey from Stage 4A to guess the favourite subject. Is it any good?'],
    words: [['decision tree', 'yes/no questions learned from data'], ['max_depth', 'how many questions deep'], ['export_text', 'the rules as text'], ['explainable', 'you can see why it decided']],
  },
  {
    slug: 'flood-alarm', title: 'When Wrong Is Worse: The Flood Alarm', sessions: 2,
    objective: 'I can read a confusion matrix, count the two kinds of mistake, and move a threshold to make the worse mistake rarer.',
    about: 'Accuracy hides <i>which</i> mistakes a model makes. For a flood alarm, a <b>missed flood</b> can cost lives; a <b>false alarm</b> costs a night\'s sleep. A <b>confusion matrix</b> counts both. Then you change how sure the model must be before it warns, and watch one mistake fall while the other rises.',
    learn: ['<code>LogisticRegression</code> and <code>predict_proba</code>: how sure is the model?', 'The confusion matrix: hits, misses, false alarms, correct all-clears', 'Recall: how many real floods were caught', 'Moving the threshold from 0.5', 'Choosing the trade-off with the people affected'],
    applied: 'Medical tests, fraud alarms and earthquake warnings are all tuned this way: catch nearly everything, accept some false alarms.',
    realLife: 'A smoke alarm goes off for burnt toast because a missed fire is far worse than an annoying beep.',
    funFact: 'The confusion matrix gets its name because it shows which answers a model confuses with which.',
    code: `import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix

river = pd.read_csv("river.csv")
X_train, X_test, y_train, y_test = train_test_split(river[["level_m"]], river["flood_next_day"], test_size=0.3, random_state=4)

model = LogisticRegression()
model.fit(X_train, y_train)
sure = model.predict_proba(X_test)[:, 1]   # how sure the model is that a flood comes

for threshold in [0.5, 0.2]:
    warn = ["yes" if s >= threshold else "no" for s in sure]
    cm = confusion_matrix(y_test, warn, labels=["yes", "no"])
    print("Warn when at least", threshold, "sure:")
    print("  floods caught:", cm[0, 0], "  floods MISSED:", cm[0, 1])
    print("  false alarms:", cm[1, 0], "  correct all-clear:", cm[1, 1])
    print("  accuracy:", round((cm[0, 0] + cm[1, 1]) / cm.sum() * 100), "%")
`,
    files: { 'river.csv': DATA_4B.river },
    fileNotes: [['river.csv', `80 days: river level and whether it flooded the next day, ${INVENTED}`]],
    runs: [{ expect: [/at least 0\.5 sure:\n  floods caught: 11   floods MISSED: 1\n  false alarms: 0 /, /at least 0\.2 sure:\n  floods caught: 12   floods MISSED: 0\n  false alarms: 4 /, /accuracy: 96 %\n[\s\S]*accuracy: 83 %/] }],
    plan: [
      { title: 'Session 14', say: 'Two models can have the same accuracy and very different mistakes.', steps: [
        'Draw an empty 2 × 2 table: rows = what really happened (flood / no flood), columns = what the alarm said. Name the four boxes.',
        'Run it. Fill in your table for threshold 0.5.',
        'Which box is the dangerous one? Which is the annoying one?',
        'Print <code>sure.round(2)</code> next to <code>y_test.values</code>. Find the floods the model was unsure about.',
      ] },
      { title: 'Session 15', steps: [
        'Compare threshold 0.5 and 0.2. Which mistake went down? Which went up? Did the accuracy go up or down?',
        'Try 0.1 and 0.8. Make a table of missed floods and false alarms for each.',
        'Role-play: a village head, a farmer and a shopkeeper. Which threshold would each choose, and why?',
        'Open the 🐞 version: do the numbers still make sense?',
      ] },
    ],
    bug: {
      symptom: 'Lowering the threshold to 0.2 seems to change the wrong numbers: "false alarms" goes down and "floods MISSED" goes up, although a lower threshold warns more often.',
      hints: ['In <code>confusion_matrix</code>, which comes first: the truth or the prediction?', 'Swap them and compare.'],
      answer: 'The 🐞 version calls <code>confusion_matrix(warn, y_test, …)</code>: prediction first, so the table is turned round and "missed floods" now counts false alarms. scikit-learn always takes the truth first: <code>confusion_matrix(y_test, warn, …)</code>.',
      change: ['cm = confusion_matrix(y_test, warn, labels=["yes", "no"])', 'cm = confusion_matrix(warn, y_test, labels=["yes", "no"])'],
      run: { expect: [/at least 0\.2 sure:\n  floods caught: 12   floods MISSED: 4\n  false alarms: 0 /] },
    },
    challenges: ['Print the recall: floods caught ÷ all real floods.', 'Find the highest threshold that misses no floods in the test.', 'Draw how missed floods and false alarms change as the threshold goes from 0 to 1 (a line chart of both).'],
    words: [['confusion matrix', 'counts each kind of right and wrong'], ['false alarm', 'warned, but nothing happened'], ['miss', 'it happened, but no warning'], ['threshold', 'how sure before we say yes'], ['recall', 'share of real cases caught']],
  },
  {
    slug: 'predict-a-score', title: 'Predicting a Number: Linear Regression', sessions: 1,
    objective: 'I can train a regression model with two features, measure its error in the units that matter, and use it to predict.',
    about: 'Some questions want a number, not a class: <i>what score will a student get?</i> <b>Linear regression</b> learns how much each feature adds. With two features, study hours and sleep, the model learns two "weights", and the <b>mean absolute error</b> says how many marks it is usually out by.',
    learn: ['<code>LinearRegression</code> with two features', '<code>.coef_</code>: how much each feature adds', 'Mean absolute error, in marks', 'Predicting needs a table, even for one student', 'A prediction is not destiny'],
    applied: 'Shops predict how much stock to order; power companies predict tomorrow\'s electricity use.',
    realLife: 'A taxi app predicts the fare from distance and time with regression.',
    funFact: 'The word "regression" comes from Francis Galton\'s 1880s study of the heights of parents and children.',
    code: `import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error

study = pd.read_csv("study.csv")
features = ["hours_studied", "sleep_hours"]
X_train, X_test, y_train, y_test = train_test_split(study[features], study["score"], test_size=0.25, random_state=3)

model = LinearRegression()
model.fit(X_train, y_train)
for name, weight in zip(features, model.coef_):
    print("Each extra hour of", name, "adds about", round(weight, 1), "marks")

error = mean_absolute_error(y_test, model.predict(X_test))
print("On test students the model is out by about", round(error, 1), "marks")

me = pd.DataFrame({"hours_studied": [4], "sleep_hours": [8]})
print("Prediction for 4 hours of study and 8 hours of sleep:", round(model.predict(me)[0]))
`,
    files: { 'study.csv': DATA_4B.study },
    fileNotes: [['study.csv', `40 students: study hours, sleep and test score, ${INVENTED}`]],
    runs: [{ expect: [/hours_studied adds about 6\.1 marks\n/, /sleep_hours adds about 1\.7 marks\n/, /out by about 5\.0 marks\n/, /8 hours of sleep: 73\n/] }],
    plan: [{ title: 'Session 16', say: 'A prediction always comes with an error. Say both.', steps: [
      'Run it. Say the two weights in a sentence each.',
      'Predict for 0 hours of study and 4 hours of sleep, then for 8 and 9. Are both believable?',
      'Use only <code>hours_studied</code>. Does the error get bigger or smaller?',
      'Discuss: a teacher uses this model to decide who gets extra help. What could go wrong?',
      'Open the 🐞 version and read the error.',
    ] }],
    bug: {
      symptom: 'The last line stops with <i>ValueError</i>: the model wanted a 2-D table but got a flat list.',
      hints: ['How many students are we predicting for? How must even one student be given to the model?'],
      answer: 'The 🐞 version passes <code>[4, 8]</code>, a flat list. scikit-learn always wants a table: one row per student, one column per feature, even for one student. Use a DataFrame with the same column names (or <code>[[4, 8]]</code>).',
      change: ['round(model.predict(me)[0])', 'round(model.predict([4, 8])[0])'],
      run: { error: 'ValueError' },
    },
    challenges: ['Print the prediction and the real score side by side for every test student.', 'Which student did the model get most wrong? Why might that be?', 'Draw predicted against real scores as a scatter chart with a diagonal line.'],
    words: [['regression', 'predicting a number'], ['.coef_', 'how much each feature adds'], ['mean absolute error', 'the usual size of a mistake'], ['2-D', 'rows and columns']],
  },
  {
    slug: 'overfitting', title: 'Too Good to Be True: Overfitting', sessions: 1,
    objective: 'I can show overfitting with a chart of training and test accuracy, and choose a model by its test score.',
    about: 'Is a mango ripe? Firmness and smell help, but real mangoes are messy: some soft ones are not ripe yet. Let a decision tree ask as many questions as it likes and it learns every training mango by heart, odd ones included: 100% on training, worse on new mangoes. That is <b>overfitting</b>: memorising instead of learning. The cure is to judge every choice by data the model has not seen.',
    learn: ['Training accuracy vs test accuracy', 'A loop over <code>max_depth</code> from 1 to 10', 'A chart of both scores', 'Choosing by the test score', 'Why simpler is often better'],
    applied: 'Every AI team keeps a hidden test set and checks it last, so they are not fooled by their own training scores.',
    realLife: 'A student who memorises last year\'s answers scores 100% on last year\'s paper and badly on this year\'s.',
    funFact: '"With four parameters I can fit an elephant, and with five I can make him wiggle his trunk," said the mathematician John von Neumann.',
    code: `import pandas as pd
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier

mangoes = pd.read_csv("mangoes.csv")
X_train, X_test, y_train, y_test = train_test_split(mangoes[["firmness", "smell"]], mangoes["ripe"], test_size=0.3, random_state=1)

depths = list(range(1, 11))
train_scores = []
test_scores = []
for d in depths:
    tree = DecisionTreeClassifier(max_depth=d, random_state=0).fit(X_train, y_train)
    train_scores.append(round(tree.score(X_train, y_train) * 100))
    test_scores.append(round(tree.score(X_test, y_test) * 100))

best = depths[test_scores.index(max(test_scores))]
print("Training accuracy:", train_scores)
print("Test accuracy:    ", test_scores)
print("Best depth on the test:", best)

plt.plot(depths, train_scores, marker="o", label="training")
plt.plot(depths, test_scores, marker="o", label="test")
plt.xlabel("max_depth (questions deep)")
plt.ylabel("accuracy (%)")
plt.legend()
plt.show()
`,
    files: { 'mangoes.csv': DATA_4B.mangoes },
    fileNotes: [['mangoes.csv', `120 mangoes: firmness and smell (0-10) and whether it was ripe, ${INVENTED}`]],
    runs: [{ expect: [/Training accuracy: \[77, 77, 88, 92, 94, 96, 99, 100, 100, 100\]\n/, /Test accuracy: {5}\[83, 83, 69, 67, 64, 69, 67, 67, 67, 67\]\n/, /Best depth on the test: 1\n/], charts: 1 }],
    plan: [{ title: 'Session 17', say: 'If a score looks too good, ask: on which data?', steps: [
      'Run it. Where do the two lines split apart? What is happening to the tree there?',
      'Print the rules of the depth-10 tree (<code>export_text</code>). How many rules does it need for 84 mangoes? Would a fruit seller use rules like that?',
      'Change <code>random_state</code> in the split. Is the best depth always the same?',
      'Explain overfitting to a younger student with an example from school.',
      'Open the 🐞 version. Which depth does it choose, and why is that a trap?',
    ] }],
    bug: {
      symptom: 'The program picks a deep tree as "best": one that scores 100% on its training mangoes but worse on the test.',
      hints: ['Which list of scores does the 🐞 version use to choose the best depth?'],
      answer: 'The 🐞 version chooses with <code>train_scores</code>, and a deep tree always wins on its own training data. Choose with <code>test_scores</code> (or a separate validation set), because the test shows how the tree does on new mangoes.',
      change: ['best = depths[test_scores.index(max(test_scores))]', 'best = depths[train_scores.index(max(train_scores))]'],
      run: { expect: [/Best depth on the test: 8\n/] },
    },
    challenges: ['Do the same for k in k-nearest neighbours (k = 1 to 15). Is k = 1 overfitting?', 'Use only 30 mangoes for training. Does the overfitting get better or worse?'],
    words: [['overfitting', 'learning the training data by heart'], ['underfitting', 'too simple to learn the pattern'], ['validation', 'checking choices on unseen data']],
  },
  {
    slug: 'clustering', title: 'Finding Groups Without Answers: Clustering', sessions: 1,
    objective: 'I can find groups in data that has no labels with k-means, and describe each group.',
    about: 'So far every example came with an answer. Often there are none: a shop knows only how often each customer comes and how much they spend. <b>Unsupervised learning</b> finds groups on its own. <b>K-means</b> places k centres and moves them until each sits in the middle of its own cloud of points.',
    learn: ['Supervised vs unsupervised learning', '<code>KMeans(n_clusters=3)</code>', 'Scaling features so rupees do not drown visits', 'Describing groups with <code>groupby</code>', 'Naming clusters is a human job'],
    applied: 'Shops, streaming apps and banks group customers this way to decide what to offer whom.',
    realLife: 'A music app groups songs that are played by the same kinds of listeners, without anyone labelling them.',
    funFact: 'Astronomers use clustering to find groups of stars that were born together.',
    code: `import pandas as pd
import matplotlib.pyplot as plt
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

shop = pd.read_csv("shoppers.csv")
scaled = StandardScaler().fit_transform(shop)   # both columns on the same scale

kmeans = KMeans(n_clusters=3, n_init=10, random_state=0)
shop["group"] = kmeans.fit_predict(scaled)

print(shop.groupby("group").mean().round())
print("Shoppers in each group:", shop["group"].value_counts().sort_index().tolist())

plt.scatter(shop["visits_per_month"], shop["spent_rupees"], c=shop["group"], cmap="viridis")
plt.xlabel("visits per month")
plt.ylabel("rupees spent per month")
plt.title("Shoppers in groups")
plt.show()
`,
    files: { 'shoppers.csv': DATA_4B.shoppers },
    fileNotes: [['shoppers.csv', `45 shoppers, visits and spending per month, ${INVENTED}`]],
    runs: [{ expect: [/Shoppers in each group: \[15, 15, 15\]\n/, /^0 +2\.0 +405\.0$/m, /^2 +6\.0 +3599\.0$/m], charts: 1 }],
    plan: [{ title: 'Session 18', say: 'The computer finds the groups. You decide what they mean.', steps: [
      'Before running: look at the numbers in the CSV. How many groups do you think there are?',
      'Run it. Give each group a name (for example "big monthly shop") from its averages.',
      'Try 2, 4 and 5 clusters. Which number makes the most sense? There is no answer key.',
      'Remove the scaling and cluster <code>shop</code> directly. What changes, and why?',
      'Open the 🐞 version. Look at the chart: do the colours match the clouds?',
    ] }],
    bug: {
      symptom: 'The chart shows three clear clouds of points, but the program finds only two groups, and one colour covers two clouds.',
      hints: ['How many clusters does the 🐞 version ask for?'],
      answer: 'The 🐞 version asks for <code>n_clusters=2</code>. K-means always makes exactly the number of groups you ask for, even when the data has more. Look at the data, try several k, and choose the one that makes sense.',
      change: ['KMeans(n_clusters=3, n_init=10, random_state=0)', 'KMeans(n_clusters=2, n_init=10, random_state=0)'],
      run: { expect: [/Shoppers in each group: \[\d+, \d+\]\n/] },
    },
    challenges: ['Write one offer a shop could make to each group.', 'Cluster the class survey from Stage 4A on sleep and screen time. Name the groups.', 'Print where the cluster centres are (<code>kmeans.cluster_centers_</code>). Why are they strange numbers?'],
    words: [['unsupervised', 'learning without answers'], ['cluster', 'a group of similar rows'], ['k-means', 'k centres, each in the middle of its group'], ['scaling', 'putting features on the same scale']],
  },
  {
    slug: 'spam-filter', title: 'A Spam Filter That Learns', sessions: 1,
    objective: 'I can turn messages into word counts, train a Naive Bayes spam filter, and test it on new messages.',
    about: 'Words can be data too. A <b>CountVectorizer</b> turns each message into counts of words (the "bag of words" from Words as Data). A <b>Naive Bayes</b> model then learns which words appear more in spam ("free", "win", "click") and which in normal messages, and weighs them up for a new message.',
    learn: ['Bag of words with <code>CountVectorizer</code>', '<code>fit_transform</code> on training text, <code>transform</code> on new text', '<code>MultinomialNB</code>', 'The words that count most', 'A filter must not block real messages'],
    applied: 'Email and SMS spam filters, and filters that sort customer complaints, work like this.',
    realLife: 'Your phone puts some messages in a "spam" or "promotions" folder for you.',
    funFact: 'Naive Bayes spam filters became popular in 2002, after an essay called "A Plan for Spam".',
    code: `import pandas as pd
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB

msgs = pd.read_csv("messages.csv")
words = CountVectorizer()
X = words.fit_transform(msgs["text"])          # learn the vocabulary, count the words
print("Messages:", X.shape[0], " Different words:", X.shape[1])

model = MultinomialNB()
model.fit(X, msgs["label"])

new = ["Click now to win a free phone",
       "Can you bring my maths book tomorrow?",
       "You won the quiz, well done!",
       "Free football practice after school"]
guesses = model.predict(words.transform(new))  # same vocabulary as the training text
for text, guess in zip(new, guesses):
    print(guess.upper().ljust(5), text)
`,
    files: { 'messages.csv': DATA_4B.messages },
    fileNotes: [['messages.csv', `40 short messages labelled spam or ham (normal), ${INVENTED}`]],
    runs: [{ expect: [/Messages: 40 {2}Different words: 140\n/, /SPAM  Click now to win a free phone\n/, /HAM   Can you bring my maths book tomorrow\?\n/, /HAM   You won the quiz, well done!\n/, /HAM   Free football practice after school\n/] }],
    plan: [{ title: 'Session 19', say: 'A filter has two jobs: catch spam, and never lose a real message.', steps: [
      'Run it. Which of the four new messages is hardest? Why?',
      'Write 4 messages of your own: 2 spam, 2 normal, including one that tries to trick the filter.',
      'Print the 10 most "spammy" words (hint: <code>model.feature_log_prob_</code> and <code>words.get_feature_names_out()</code>).',
      'Discuss: which is worse, a real message from school lost in spam, or a spam in the inbox?',
      'Open the 🐞 version and read the error.',
    ] }],
    bug: {
      symptom: 'The program stops at <code>model.predict</code> with a <i>ValueError</i> about the number of features.',
      hints: ['How many columns does the training table have? How many does the new table have?', 'Which line makes a new vocabulary?'],
      answer: 'The 🐞 version uses <code>words.fit_transform(new)</code> for the new messages, which builds a new, much smaller vocabulary: the columns no longer match what the model learned. New text must use <code>words.transform(new)</code>: the same words, in the same columns.',
      change: ['model.predict(words.transform(new))', 'model.predict(words.fit_transform(new))'],
      run: { error: 'ValueError' },
    },
    challenges: ['Add 10 messages to the CSV, including ones in Assamese or Hindi written in English letters. Does the filter cope?', 'Split the messages into training and test sets and print the accuracy.', 'Make the filter say "not sure" when the probability is between 0.4 and 0.6.'],
    words: [['bag of words', 'counts of each word, order ignored'], ['vocabulary', 'the words the model knows'], ['transform', 'count words using the same vocabulary'], ['ham', 'a normal message, not spam']],
  },
  {
    slug: 'who-is-missing', title: 'Who Is Missing? Bias in Training Data', sessions: 1,
    objective: 'I can show that a model trained on one group works badly for a group it never saw, and fix it with fairer data.',
    about: 'A shoe-size model is trained only on Class 10 students. It looks excellent, until it is used for Class 6: in our data, younger students have bigger feet for their height, so the Class 10 rule gets them wrong. A model is only as fair as its data: if a group is missing from training, the model fails them, often without anyone noticing.',
    learn: ['Testing a model group by group', 'Error for each group, not just overall', 'Retraining with everyone included, and the group as a feature', 'Who checks, and who is affected', 'Real cases of biased AI'],
    applied: 'Before a medical AI is used, it must be tested separately on women and men, children and adults, and people of different backgrounds.',
    realLife: 'Some speech recognisers understood the accents in their training data well, and other accents badly.',
    funFact: 'For decades crash-test dummies were based on an average man, so cars were tested less well for women.',
    code: `import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error

feet = pd.read_csv("shoes.csv")
feet["class_6"] = (feet["group"] == "Class 6").astype(int)   # 1 for Class 6, 0 for Class 10
older = feet[feet["group"] == "Class 10"]
younger = feet[feet["group"] == "Class 6"]

# 1. Trained only on Class 10
model = LinearRegression().fit(older[["height_cm"]], older["shoe_size"])
for name, part in [("Class 10", older), ("Class 6", younger)]:
    error = mean_absolute_error(part["shoe_size"], model.predict(part[["height_cm"]]))
    print("Trained on Class 10 only, error for", name, ":", round(error, 1), "sizes")

# 2. Trained on everyone, and told which class each student is in
features = ["height_cm", "class_6"]
fair = LinearRegression().fit(feet[features], feet["shoe_size"])
for name, part in [("Class 10", older), ("Class 6", younger)]:
    error = mean_absolute_error(part["shoe_size"], fair.predict(part[features]))
    print("Trained on everyone, error for", name, ":", round(error, 1), "sizes")
`,
    files: { 'shoes.csv': DATA_4B.shoes },
    fileNotes: [['shoes.csv', `45 students' height and shoe size from two classes, ${INVENTED}`]],
    runs: [{ expect: [/Class 10 only, error for Class 10 : 0\.3 sizes\n/, /Class 10 only, error for Class 6 : 1\.7 sizes\n/, /everyone, error for Class 6 : 0\.2 sizes\n/] }],
    plan: [{ title: 'Session 20', say: 'Ask of every model: who was in the data, and who will it be used on?', steps: [
      'Run it. How much worse is the first model for Class 6? Would anyone have noticed if only Class 10 tested it?',
      'Draw height against shoe size coloured by class, with both models\' lines. Why does one line miss Class 6?',
      'Read about one real case of biased AI (face recognition, loans, hiring) and present it in 2 minutes.',
      'Write a checklist of 4 questions to ask before an AI is used in your school.',
      'Open the 🐞 version: it says the model works well "for Class 6". Is that true?',
    ] }],
    bug: {
      symptom: 'The first model now looks just as good "for Class 6" as for Class 10, so it seems fine for younger students.',
      hints: ['In the 🐞 version, which rows are used for the "Class 6" check?'],
      answer: 'The 🐞 version picks the Class 10 rows again for the "Class 6" check (<code>feet["group"] == "Class 10"</code>), so the younger students are never actually tested. Test every group the model will be used on, each with its own rows.',
      change: ['younger = feet[feet["group"] == "Class 6"]', 'younger = feet[feet["group"] == "Class 10"]'],
      run: { expect: [/Class 10 only, error for Class 6 : 0\.3 sizes\n/] },
    },
    challenges: ['Add Class 8 students with your own invented numbers. Where do they fit?', 'Find out how many of each group are in the data (<code>value_counts</code>). Is 30 against 15 fair?'],
    words: [['bias', 'a model works worse for some groups'], ['representative', 'the data includes everyone it will be used on'], ['audit', 'testing a model group by group']],
  },
];

// ---- Module 3: a model trained on sensor data drives the Arduino ----------------------
// The Studio lessons of this module (Room Logger, Model on the Board) are in build-stage4b.mjs.
function boardTest() {
  // What the board said in a real-world test: right in most lab-like cases, weaker near a heater and in evening lamp light.
  const rnd = seeded(44);
  const rows = ['trial,place,truth,board_said'];
  const plan = [['desk', 'cosy', 10, 0.95], ['cupboard', 'too dark', 10, 0.95], ['near heater', 'too hot', 10, 0.9], ['evening lamp', 'cosy', 10, 0.5]];
  let n = 1;
  for (const [place, truth, k, p] of plan) {
    for (let i = 0; i < k; i++) {
      const right = rnd() < p;
      const wrong = truth === 'cosy' ? 'too dark' : 'cosy';
      rows.push(`${n++},${place},${truth},${right ? truth : wrong}`);
    }
  }
  return rows.join('\n') + '\n';
}
DATA_4B.boardTest = boardTest();

export const SENSOR_ML = [
  {
    slug: 'train-room-model', title: 'Train a Model on Your Sensor Data', sessions: 2,
    objective: 'I can train a small decision tree on my own labelled sensor log, test it fairly, and read its rules so they can run on the Arduino.',
    about: 'The Room Logger gave you a table: light, temperature and a label (cosy, too dark, too hot) you chose by pressing keys. Now Python learns the rules from it. A <b>small</b> tree is the goal: two questions deep, so the rules are short enough to become Arduino blocks in the next lesson. But first, watch out for a column that gives the answer away.',
    learn: ['Training on your own labelled log', 'Choosing features: light and temp, <b>not</b> time', 'Leakage: a feature that secretly contains the answer', '<code>pd.crosstab</code>: a confusion table with names', 'Reading thresholds from the rules'],
    applied: 'Smart thermostats and factory sensors are trained on logged data on a computer, then the small model is copied onto a cheap chip.',
    realLife: 'A fitness band learns what "running" looks like in its motion sensor data, then decides on the band itself.',
    funFact: 'Running small models on microcontrollers is called TinyML: some run on chips that cost less than a samosa.',
    code: `import pandas as pd
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier, export_text

log = pd.read_csv("room-log.csv")
print(len(log), "labelled readings:", log["label"].value_counts().to_dict())

features = ["light", "temp"]   # what the Arduino can measure
X_train, X_test, y_train, y_test = train_test_split(log[features], log["label"], test_size=0.3, random_state=2, stratify=log["label"])

tree = DecisionTreeClassifier(max_depth=2, random_state=0)
tree.fit(X_train, y_train)
print("Test accuracy:", round(tree.score(X_test, y_test) * 100), "%")
print(pd.crosstab(y_test, tree.predict(X_test), rownames=["really"], colnames=["model said"]))
print(export_text(tree, feature_names=features))

colours = {"cosy": "green", "too dark": "black", "too hot": "red"}
for label, colour in colours.items():
    part = log[log["label"] == label]
    plt.scatter(part["light"], part["temp"], color=colour, label=label)
plt.xlabel("light (0-1023)")
plt.ylabel("temp reading (0-1023)")
plt.legend()
plt.show()
`,
    files: { 'room-log.csv': DATA_4B.room },
    fileNotes: [['room-log.csv', `90 readings logged with the Room Logger, ${INVENTED}; use your own log from Session 21`]],
    runs: [{ expect: [/Test accuracy: 89 %\n/, /\|--- temp <= 540\.50\n/, /\|   \|--- light <= 379\.00\n/], charts: 1 }],
    plan: [
      { title: 'Session 22', say: 'The data is yours, so the model is yours. Check both.', steps: [
        'Open <b>your</b> log from Session 21 (Studio: <b>Open in Python Lab</b>, or <b>Add a file</b> and change the file name). Run the program on the practice log first.',
        'Look at the chart: are the three labels in separate clouds? If two overlap, what does that mean for the model?',
        'Run it on your log. Write the rules down as if-else sentences with your numbers.',
        'Read the crosstab: which label does the model confuse most?',
      ] },
      { title: 'Session 23', steps: [
        'Open the 🐞 version. The accuracy is perfect. Read its rules: what is it really using?',
        'Try <code>max_depth=3</code> and 4. Is the extra accuracy worth rules that are harder to put on the board?',
        'Add more readings to your log for the label the model confuses most, and train again.',
        'Copy your final rules (the two thresholds) into your notebook: you need them in Session 24.',
      ] },
    ],
    bug: {
      symptom: 'The test accuracy jumps from 89% to 96%, and the rules no longer mention light or temperature: they say "time_s &lt;= 14.5 → cosy".',
      hints: ['Which columns are in <code>features</code> in the 🐞 version?', 'How was the log made: all the cosy readings first, then too dark, then too hot?'],
      answer: 'The 🐞 version adds <code>time_s</code> to the features. Because each label was logged in one block of time, the time gives the answer away (<b>leakage</b>): the model learns "early = cosy", which is useless in a real room. Use only what the Arduino will measure later: <code>["light", "temp"]</code>.',
      change: ['features = ["light", "temp"]   # what the Arduino can measure', 'features = ["time_s", "light", "temp"]'],
      run: { expect: [/Test accuracy: 96 %\n/, /\|--- time_s <= 14\.50\n/] },
    },
    challenges: ['Log a fourth label (for example "too bright" with a torch) and train again.', 'Print how sure the tree is for one new reading with <code>predict_proba</code>.', 'Train a kNN model too. Is it better? Could it run on the Arduino as easily as the tree?'],
    words: [['leakage', 'a feature that secretly contains the answer'], ['crosstab', 'a table of truth against prediction'], ['threshold', 'the number in a rule, e.g. light <= 380'], ['TinyML', 'small models running on tiny chips']],
  },
  {
    slug: 'real-world-test', title: 'The Honest Test: Does It Work in a Real Room?', sessions: 1,
    objective: 'I can test a model in real conditions, compare the result with the lab test, and find where it fails.',
    about: 'In Python the room model scored well on test data from the same afternoon. Then the board went into real rooms: a desk, a cupboard, near a heater, and a room in the evening with a lamp on. A real-world test is the most honest evaluation there is, and it usually scores lower. The job is to find <i>where</i> and <i>why</i>.',
    learn: ['Recording a real-world test: truth and what the board said', 'Accuracy overall and place by place', 'A confusion table with <code>pd.crosstab</code>', 'Data shift: conditions the training data never had', 'What to do next: more data, a new feature, or a warning label'],
    applied: 'Self-driving car teams test in rain, fog and night after testing in sunshine, because conditions change what sensors see.',
    realLife: 'A face unlock that works in daylight can fail in a dark room: the light is different from its training.',
    funFact: 'Medicines are tested in labs and then in real hospitals: AI needs the same two steps.',
    code: `import pandas as pd

test = pd.read_csv("board-test.csv")
test["right"] = test["truth"] == test["board_said"]

print("Real-world accuracy:", round(test["right"].mean() * 100), "%  (the lab test was 89 %)")
print()
print("Accuracy in each place (%):")
print((test.groupby("place")["right"].mean() * 100).round().to_string())
print()
print(pd.crosstab(test["truth"], test["board_said"], rownames=["really"], colnames=["board said"]))
print()
print("Mistakes:")
print(test[~test["right"]].to_string(index=False))
`,
    files: { 'board-test.csv': DATA_4B.boardTest },
    fileNotes: [['board-test.csv', `40 real-world trials of the room model on the board, ${INVENTED}; use your own tally from Session 25`]],
    runs: [{ expect: [/Real-world accuracy: 85 %/, /evening lamp +80\.0\n/, /near heater +70\.0\n/] }],
    plan: [{ title: 'Session 26', say: 'A model is not finished when it scores well. It is finished when we know where it fails.', steps: [
      'Run it on the practice trials. Where does the board fail most? Why might a heater, or evening lamp light, confuse a model trained one afternoon at a desk?',
      'Type your own tally from Session 25 into a CSV with the same columns, add it with <b>Add a file</b>, and run the program on it.',
      'Write one sentence: "Our model works well when ___, but not when ___."',
      'Decide the fix: log more readings in the hard place, add a feature, or put a warning label on the device? Do it, if there is time.',
      'Open the 🐞 version: is the board really perfect?',
    ] }],
    bug: {
      symptom: 'The program says the real-world accuracy is 100% and lists no mistakes, but the table clearly shows some.',
      hints: ['What does the 🐞 version compare to decide if a trial was right?'],
      answer: 'The 🐞 version compares the truth with itself (<code>test["truth"] == test["truth"]</code>), which is always true. Right means the truth equals what the board said: <code>test["truth"] == test["board_said"]</code>. A test that cannot fail tells you nothing.',
      change: ['test["right"] = test["truth"] == test["board_said"]', 'test["right"] = test["truth"] == test["truth"]'],
      run: { expect: [/Real-world accuracy: 100 %/] },
    },
    challenges: ['Draw a bar chart of accuracy by place.', 'Collect 10 more trials in the hardest place, add them to your training log, retrain and test again.'],
    words: [['real-world test', 'testing where the device will really be used'], ['data shift', 'real conditions differ from the training data'], ['failure case', 'a situation where the model is often wrong']],
  },
];

// ---- Capstone: an ML project with an honest evaluation --------------------------------
export const CAPSTONE_4B = {
  slug: 'ml-project', title: 'Capstone: A Machine Learning Project, Honestly Evaluated', sessions: 4,
  objective: 'I can plan, train and honestly evaluate a machine learning model on data I collected, and present what it can and cannot do.',
  about: 'Your Stage 4B project joins the three strands: <b>robotics</b> collects labelled sensor data (or you collect data another way), <b>Python</b> trains and tests a model, and <b>AI-cycle</b> thinking makes the evaluation honest: a baseline to beat, a fair test, the mistakes it makes, and who could be affected. A strong project can run its model on the Arduino.',
  learn: ['Scoping an ML question with the 4Ws', 'Collecting and labelling enough data, fairly', 'A baseline: the score of always guessing the most common label', 'A fair test, a confusion table and a real-world check', 'A model card: what it is for, how good it is, where it fails'],
  applied: 'AI teams publish "model cards" so users know what a model was trained on and where it should not be used.',
  realLife: 'Farmers\' apps that spot crop disease from photos were tested field by field before being trusted.',
  funFact: 'The idea of the model card was published in 2019 by researchers who wanted AI to come with an honest label, like food does.',
  code: `# My ML project - fill in the parts marked ___
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier, export_text

question = "Is the room cosy, too dark or too hot?"   # ___ your question
data = pd.read_csv("room-log.csv")                     # ___ your data file
features = ["light", "temp"]                           # ___ what you measure
label = "label"                                        # ___ the answer column

print("Question:", question)
print(len(data), "examples:", data[label].value_counts().to_dict())

X_train, X_test, y_train, y_test = train_test_split(data[features], data[label], test_size=0.3, random_state=0, stratify=data[label])

# 1. Baseline: always guess the most common label
common = y_train.value_counts().idxmax()
print("Baseline (always", common + "):", round((y_test == common).mean() * 100), "%")

# 2. The model
model = DecisionTreeClassifier(max_depth=2, random_state=0).fit(X_train, y_train)
print("Model on the test data:", round(model.score(X_test, y_test) * 100), "%")
print(pd.crosstab(y_test, model.predict(X_test), rownames=["really"], colnames=["model said"]))
print(export_text(model, feature_names=features))

# 3. The honest part: the model card
print("Trained on: one room, one afternoon, one sensor kit.")   # ___ your data's limits
print("Do not use it for: ___")                                 # ___ where it should not be trusted
`,
  files: { 'room-log.csv': DATA_4B.room },
  fileNotes: [['room-log.csv', 'the practice room log, so the template runs; replace it with your own data']],
  runs: [{ expect: [/Baseline \(always too dark\): 33 %\n/, /Model on the test data: 89 %\n/] }],
  plan: [
    { title: 'Session 27', say: 'An ML project starts with a question and a plan for honest data, not with the model.', steps: [
      'Choose a question. Ideas: Is the room cosy, too dark or too hot? Is the plant thirsty? Which hand sign is it (using the distance sensor)? Is the door open or shut (light + tilt)? Is a cup of tea still hot enough?',
      'Fill in the 4Ws. Then plan: features, labels, how many examples of each (at least 30), where and when you will collect them.',
      'Build or adapt the logger (start from the Room Logger). Collect a first 10 examples of each label and check the CSV.',
    ] },
    { title: 'Session 28', steps: [
      'Collect the rest of the data. Vary the conditions (time of day, place, who holds the sensor), or your model will only know one afternoon.',
      'Open the log in the Lab with this template. Fill in every <code>___</code>. Does the model beat the baseline? By how much?',
      'Check for leakage: is any feature secretly the answer?',
    ] },
    { title: 'Session 29', steps: [
      'Put the model on the Arduino (from Model on the Board), or explain why your model could not run there.',
      'Do a real-world test: at least 20 trials, truth and what the model said. Find where it fails.',
      'Write the model card: what it is for, what it was trained on, test score, real-world score, where it fails, who could be affected.',
    ] },
    { title: 'Session 30', say: 'Present like a scientist: claims with numbers, and the limits said out loud.', steps: [
      'Present in 4 minutes: question → data → model and rules → baseline, test and real-world scores → failure cases → model card.',
      'Give and receive feedback with the rubric below.',
      'Save your data, program, rules and model card in your portfolio.',
    ] },
  ],
  challenges: ['Compare two kinds of model (a tree and kNN) fairly on the same test.', 'Retrain with data from the failure case and show the real-world score improve.', 'Make the device show how sure it is (for example, a blinking LED when unsure).'],
  extraSections: `<section><h2>Rubric</h2><table><tr><th></th><th>Beginning</th><th>Developing</th><th>Strong</th></tr>
<tr><td>Question and data</td><td>Vague question, a few examples</td><td>Clear question, 30+ examples per label</td><td>Clear question, varied conditions, labels checked</td></tr>
<tr><td>Model</td><td>Template runs</td><td>Beats the baseline, rules explained</td><td>Choices (features, depth) justified by test scores</td></tr>
<tr><td>Evaluation</td><td>One accuracy number</td><td>Baseline, test accuracy and confusion table</td><td>Plus a real-world test and its failure cases</td></tr>
<tr><td>Hardware</td><td>Data from the logger</td><td>Model rules on the Arduino</td><td>Works away from the laptop, tested in real places</td></tr>
<tr><td>Honesty</td><td>No limits stated</td><td>Some limits stated</td><td>A complete model card: limits, who could be affected, where not to use it</td></tr></table></section>`,
};

export const ALL_PYTHON_4B = [...LIBRARIES, ...ML, ...SENSOR_ML, CAPSTONE_4B];
