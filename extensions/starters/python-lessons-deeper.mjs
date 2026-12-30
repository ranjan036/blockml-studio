// CODE AI Level 4, "Go deeper" lessons for Stages 4A and 4B, as data (same shape as
// python-lessons.mjs). They have no session numbers: build-stage4a.mjs and build-stage4b.mjs
// put them in an optional module after the capstone. test/python-lessons.test.js runs every
// program and fix-the-bug version in real Python.
// Data files are practice data invented for the lessons (seeded), and the pages say so. The one
// exception is digit-reader: its handwriting is the real "digits" set that comes with scikit-learn.
import { seeded } from './python-lab.mjs';
import { DATA_4B } from './python-lessons-4b.mjs';

const INVENTED = 'practice data invented for this lesson';
const gauss = (rnd) => { let s = 0; for (let i = 0; i < 6; i++) s += rnd(); return s - 3; };

// ---- practice data --------------------------------------------------------------------
const STUDENTS = `roll,name,section
1,Asha,A
2,Bikash,A
3,Riya,A
4,Nayan,A
5,Jyoti,A
6,Dhruba,B
7,Ankita,B
8,Mridul,B
9,Priyanka,B
10,Rahul,B
11,Bornali,C
12,Pranjal,C
13,Kabita,C
14,Hiren,C
15,Manash,C
`;
const LOANS = `roll,month,kind
1,June,story
3,June,science
3,June,story
6,June,comic
7,June,story
11,June,science
13,June,story
51,June,comic
1,July,science
2,July,comic
3,July,science
7,July,story
9,July,science
11,July,story
11,July,science
15,July,comic
1,August,story
4,August,comic
6,August,comic
7,August,science
9,August,story
13,August,science
15,August,comic
3,August,story
`;

function farm() {
  const rnd = seeded(77);
  const rows = ['rain_mm,temp_c,soil_ph,compost_kg,plot_number,harvest'];
  for (let i = 0; i < 200; i++) {
    const rain = Math.round(200 + gauss(rnd) * 60);
    const temp = Math.round((27 + gauss(rnd) * 4) * 10) / 10;
    const ph = Math.round((6.2 + gauss(rnd) * 0.8) * 10) / 10;
    const compost = Math.round(5 + rnd() * 40);
    const plot = 1 + Math.floor(rnd() * 90);
    // Good harvest: rain near 210 mm, not too hot, enough compost; soil pH matters a little.
    const s = 1.6 - Math.abs(rain - 210) / 32 - Math.max(0, temp - 28) / 2.2 + (compost - 22) / 13 - Math.abs(ph - 6.3) * 0.7 + gauss(rnd) * 0.7;
    rows.push(`${rain},${temp},${ph},${compost},${plot},${s > 0 ? 'good' : 'poor'}`);
  }
  return rows.join('\n') + '\n';
}
export const DATA_DEEPER = { students: STUDENTS, loans: LOANS, farm: farm() };

// ---- Stage 4A --------------------------------------------------------------------------
export const DEEPER_4A = [
  {
    slug: 'unbreakable-input', title: 'Unbreakable Programs: try and except',
    objective: 'I can catch errors with try and except, so a wrong answer or a missing file does not stop my program.',
    about: 'Type <i>eighty</i> where a program expects a number and it stops with a ValueError. Real users type all sorts of things. With <code>try</code> and <code>except</code> your program can notice the error, explain it kindly and carry on.',
    learn: ['<code>try:</code> and <code>except ValueError:</code>', 'Asking again until the answer makes sense', 'Checking a range: <code>0 &lt;= mark &lt;= 100</code>', '<code>FileNotFoundError</code>: a file that is not there yet', 'Catching only the error you expect'],
    applied: 'Every form on a website checks what you type before it uses it: phone numbers, dates, amounts of money.',
    realLife: 'A ticket machine that gets a torn note does not switch itself off. It gives the note back and asks again.',
    funFact: 'In 1996 the first Ariane 5 rocket was lost about 40 seconds after launch: a number was too big for the box it was being put into, and nothing in the program dealt with that error.',
    code: `def ask_mark(question):
    while True:
        text = input(question)
        try:
            mark = int(text)
        except ValueError:
            print("  Please type a whole number, like 72.")
            continue
        if 0 <= mark <= 100:
            return mark
        print("  A mark is from 0 to 100.")

marks = []
for subject in ["Maths", "Science", "English"]:
    marks.append(ask_mark(subject + " mark: "))
average = round(sum(marks) / len(marks), 1)
print("Average:", average)

try:
    with open("last-average.txt") as f:
        print("Last time it was", f.read())
except FileNotFoundError:
    print("Nothing saved yet: this is the first run.")

with open("last-average.txt", "w") as f:
    f.write(str(average))
`,
    runs: [
      { inputs: ['72', 'eighty', '80', '105', '95'], expect: [/eighty\n  Please type a whole number, like 72\.\n/, /105\n  A mark is from 0 to 100\.\n/, /Average: 82\.3\nNothing saved yet: this is the first run\.\n$/] },
      { inputs: ['60', '70', '80'], fresh: false, expect: [/Average: 70\.0\nLast time it was 82\.3\n$/] },
    ],
    plan: [{ title: 'What to do', say: 'Try to break your own program before somebody else does.', steps: [
      'Run it and answer <code>72</code>, <code>eighty</code>, <code>80</code>, <code>105</code>, <code>95</code>. Which line answers each wrong value?',
      'Run it again. Where does "Last time" come from? Look in the Files box.',
      'Replace the five lines from <code>try:</code> to <code>continue</code> by just <code>mark = int(text)</code> and type <i>eighty</i> again. What happens now?',
      'Swap programs with a friend. Can they make yours stop with an error?',
    ] }],
    bug: {
      symptom: 'The program accepts a mark of 105, and even 5000, without a word.',
      hints: ['Read the range test aloud with mark = 105. Is it True?', 'When is "this <b>or</b> that" False? Both parts must be False.'],
      answer: 'The 🐞 version tests <code>0 &lt;= mark or mark &lt;= 100</code>. Every number passes at least one of the two tests, so the test is always True. Both must hold: use <code>and</code>, or Python\'s short form <code>0 &lt;= mark &lt;= 100</code>.',
      change: ['if 0 <= mark <= 100:', 'if 0 <= mark or mark <= 100:'],
      run: { inputs: ['72', '80', '105'], expect: [/Average: 85\.7\n/], notExpect: [/from 0 to 100/] },
    },
    challenges: ['Let the user type <code>q</code> to stop early.', 'Write <code>ask_number(question, low, high)</code> that works for any range, and use it for age, marks and months.', 'Make the Quiz Master program unbreakable.'],
    words: [['try:', 'run these lines, and watch for an error'], ['except ValueError:', 'what to do if that error happens'], ['continue', 'go back to the start of the loop'], ['raise', 'cause an error on purpose']],
  },
  {
    slug: 'test-your-code', title: 'Tests: Programs That Check Programs',
    objective: 'I can write tests for a function, with the edges included, and use a failing test to find a bug.',
    about: 'You check a program by running it and looking. That gets boring, and tired eyes miss things. So let Python do the checking: a list of inputs with the answers you worked out by hand, and a loop that compares. Run it after every change.',
    learn: ['A test = an input and the answer you expect', 'Testing the <b>edges</b>: 89 and 90, 74 and 75', '<code>raise ValueError</code> for impossible inputs', 'Reading a FAIL line as a clue', 'Running all tests after every change'],
    applied: 'Companies run thousands of small tests automatically every time a programmer changes one line.',
    realLife: 'Before a bus leaves the depot the driver goes through a list: brakes, lights, horn, doors. The same list, every day.',
    funFact: 'Some programmers write the test first and the function second. They call it test-driven development.',
    code: `def grade(mark):
    if mark < 0 or mark > 100:
        raise ValueError("a mark must be from 0 to 100")
    if mark >= 90:
        return "A"
    if mark >= 75:
        return "B"
    if mark >= 60:
        return "C"
    return "D"

# Each test: the input, and the answer worked out by hand
tests = [(100, "A"), (90, "A"), (89, "B"), (75, "B"),
         (74, "C"), (60, "C"), (59, "D"), (0, "D")]

passed = 0
for mark, expected in tests:
    got = grade(mark)
    if got == expected:
        passed = passed + 1
        print("ok  ", mark, got)
    else:
        print("FAIL", mark, "expected", expected, "but got", got)

try:
    grade(105)
    print("FAIL 105 was accepted")
except ValueError as problem:
    passed = passed + 1
    print("ok   105 refused:", problem)

print(passed, "of", len(tests) + 1, "tests passed")
`,
    runs: [{ expect: [/ok   75 B\n/, /ok   105 refused: a mark must be from 0 to 100\n9 of 9 tests passed\n$/], notExpect: [/FAIL/] }],
    plan: [{ title: 'What to do', say: 'A good test is one that could fail.', steps: [
      'Run it. Why are 89, 90, 74 and 75 better tests than 50 and 95?',
      'Change one number inside <code>grade</code>. Which tests notice?',
      'Your school adds a grade E below 35. Add the tests <b>first</b>, watch them fail, then change the function until they pass.',
      'Write tests for a function of your own, for example <code>turn_right</code> from Robot on a Grid.',
    ] }],
    bug: {
      symptom: 'One student with exactly 75 marks complains about a wrong grade. Everybody else is happy.',
      hints: ['Run the tests: which line says FAIL?', 'Is 75 bigger than 75?'],
      answer: 'The 🐞 version tests <code>mark &gt; 75</code>, so 75 itself falls through to C. It must be <code>&gt;=</code>. Mistakes like to hide at the edges, so test there.',
      change: ['if mark >= 75:', 'if mark > 75:'],
      run: { expect: [/FAIL 75 expected B but got C\n/, /8 of 9 tests passed\n$/] },
    },
    challenges: ['Write a function <code>is_leap(year)</code> and test 2024, 2023, 1900 and 2000.', 'Use <code>assert grade(90) == "A"</code>. What happens when an assert is wrong?', 'Break a friend\'s function in one place. Can their tests find it?'],
    words: [['test', 'an input with its known answer'], ['edge case', 'an input right at a border'], ['raise', 'cause an error on purpose'], ['assert', 'stop with an error if a test is False']],
  },
  {
    slug: 'dice-lab', title: 'Chance Lab: Ten Thousand Dice',
    objective: 'I can use a simulation to estimate a chance, and explain why more trials give a steadier answer.',
    about: 'Which total comes up most with two dice? You could throw them ten thousand times, or let Python do it in a blink. Trying something many times on a computer is called a <b>simulation</b>. It answers questions about chance when the maths is hard, and checks the maths when it is not.',
    learn: ['Making one trial a function', 'A list in one line: <code>[two_dice() for i in range(10000)]</code>', 'Turning counts into percentages', 'Few trials wobble, many trials settle', '<code>random.seed</code>: the same "random" numbers again'],
    applied: 'Weather offices run a forecast many times with small changes. "70 % chance of rain" means it rained in about 70 of every 100 runs.',
    realLife: 'One cricket match can be won by luck. A long league shows which team is stronger.',
    funFact: 'Scientists call this the Monte Carlo method, after a famous casino.',
    code: `import random
import matplotlib.pyplot as plt

random.seed(1)   # the same "random" numbers every run; remove it later

def two_dice():
    return random.randint(1, 6) + random.randint(1, 6)

rolls = [two_dice() for i in range(10000)]

totals = list(range(2, 13))
shares = []
for total in totals:
    share = rolls.count(total) / len(rolls) * 100
    shares.append(share)
    print(total, "came up", round(share, 1), "% of the time")

print("How often is it a 7?")
for n in [10, 100, 1000, 10000]:
    print("  after", n, "rolls:", round(rolls[:n].count(7) / n * 100, 1), "%")
print("  worked out by maths:", round(6 / 36 * 100, 1), "%")

plt.bar(totals, shares)
plt.title("Total of two dice, 10,000 rolls")
plt.xlabel("total")
plt.ylabel("% of rolls")
plt.show()
`,
    runs: [{ expect: [/^7 came up 1[67]\.\d % of the time$/m, /^2 came up [23]\.\d %/m, /after 10000 rolls: 1[67]\.\d %\n  worked out by maths: 16\.7 %/], charts: 1 }],
    plan: [{ title: 'What to do', say: 'Guess first, then simulate, then ask why.', steps: [
      'Before you run it: which totals will be common, and which rare? Write your guess.',
      'Run it. Then list all 36 ways two dice can fall. How many make 7? How many make 2?',
      'Remove <code>random.seed(1)</code> and run five times. Which "how often is it a 7" line changes most?',
      'Simulate three dice. What does the chart look like now?',
    ] }],
    bug: {
      symptom: 'The chart is flat: every total from 2 to 12 comes up equally often. Real dice do not do that.',
      hints: ['How many random numbers does one roll of two dice need?'],
      answer: 'The 🐞 version picks one random number from 2 to 12, so each total is equally likely. Two dice need two random numbers added together: six pairs make 7, only one makes 2.',
      change: ['return random.randint(1, 6) + random.randint(1, 6)', 'return random.randint(2, 12)'],
      run: { expect: [/^2 came up (8|9)\.\d %/m, /^12 came up (8|9)\.\d %/m], charts: 1 },
    },
    challenges: ['How often do you get at least one 6 in four throws of one die?', 'A quiz has 10 questions with 4 choices each. Simulate pure guessing 10,000 times. How often does it score 5 or more?', 'Find pi: drop random points in a square and count how many land inside the circle.'],
    words: [['simulation', 'trying something many times on a computer'], ['trial', 'one try'], ['random.seed(1)', 'start the random numbers at the same place'], ['[f() for i in range(n)]', 'a list built in one line']],
  },
  {
    slug: 'same-birthday', title: 'The Birthday Surprise',
    objective: 'I can simulate a puzzle about chance and trust the result over my first feeling.',
    about: 'How many people must be in a room before it is more likely than not that two of them share a birthday? Most people say 180 or so. Write down your guess, then let Python hold thousands of pretend parties.',
    learn: ['Turning a puzzle into a trial', '<code>set()</code>: a list without repeats', 'A function that uses another function', 'Reading an answer off a curve', 'Feelings about chance are often wrong'],
    applied: 'The same sum tells engineers how soon two computer records will get the same ID by accident.',
    realLife: 'Check your own class: with 40 students, a shared birthday is very likely.',
    funFact: 'With 57 people the chance is already 99 %, although there are 365 days to choose from.',
    code: `import random
import matplotlib.pyplot as plt

random.seed(1)

def shared_birthday(people):
    birthdays = [random.randint(1, 365) for p in range(people)]
    return len(set(birthdays)) < people

def chance(people, parties=2000):
    hits = 0
    for p in range(parties):
        if shared_birthday(people):
            hits = hits + 1
    return hits / parties * 100

sizes = [5, 10, 15, 20, 23, 30, 40, 57]
chances = []
for people in sizes:
    c = chance(people)
    chances.append(c)
    print(people, "people:", round(c), "%")

plt.plot(sizes, chances, marker="o")
plt.axhline(50, linestyle="--")
plt.title("Chance that two people share a birthday")
plt.xlabel("people in the room")
plt.ylabel("chance (%)")
plt.show()
`,
    runs: [{ expect: [/^5 people: [234] %$/m, /^23 people: (4[89]|5[0-4]) %$/m, /^57 people: (99|100) %$/m], charts: 1 }],
    plan: [{ title: 'What to do', say: 'Two people out of 23 make a pair. How many pairs are there?', steps: [
      'Write down your guess, and ask three people at home for theirs. Then run it.',
      'Print <code>set([4, 9, 4])</code>. Why does a shorter set mean a shared birthday?',
      'Count the pairs: 23 people make 23 × 22 ÷ 2 pairs. Does the answer still surprise you?',
      'Change <code>parties</code> to 20, then to 10000. What happens to the curve?',
    ] }],
    bug: {
      symptom: 'The curve goes down: the more people in the room, the smaller the chance of a shared birthday.',
      hints: ['What does <code>len(set(birthdays)) == people</code> tell you: that a birthday repeats, or that none does?'],
      answer: 'The 🐞 version returns True when the set is as long as the list, which means that <b>nobody</b> shares a birthday. A repeat makes the set shorter: use <code>&lt;</code>.',
      change: ['return len(set(birthdays)) < people', 'return len(set(birthdays)) == people'],
      run: { expect: [/^5 people: 9[678] %$/m, /^57 people: [01] %$/m], charts: 1 },
    },
    challenges: ['How many people until somebody shares <b>your</b> birthday? Why is it so many more?', 'What if you only look at the birth month?', 'Find the smallest group with a chance over 50 % with a loop, not by eye.'],
    words: [['set()', 'values without repeats'], ['parties=2000', 'an input with a ready-made value'], ['return a < b', 'gives back True or False']],
  },
  {
    slug: 'joining-tables', title: 'Joining Tables: The Library Detective',
    objective: 'I can join two tables on a shared column, find rows with no partner, and summarise them in a pivot table.',
    about: 'The library writes down only roll numbers. The school register knows who they are. Neither table can answer "Which section borrows most?" alone. <b>Joining</b> puts the matching rows side by side. It also shows what does not match, and that is often the interesting part.',
    learn: ['<code>merge</code> on a shared column', '<code>how="left"</code>: keep every row of the first table', 'Finding rows without a partner', '<code>pivot_table</code>: rows, columns and counts', 'Missing is not zero, until you decide it is'],
    applied: 'Banks, hospitals and railways keep separate tables and join them by a number: account, patient, ticket.',
    realLife: 'Matching a stack of exam papers to the register by roll number is a join, done by hand.',
    funFact: 'Joining tables by a shared key goes back to a paper by Edgar F. Codd of IBM in 1970. Most databases still work that way.',
    code: `import pandas as pd

students = pd.read_csv("students.csv")
loans = pd.read_csv("loans.csv")
print(len(students), "students,", len(loans), "loans")

# 1. Give every loan its student
joined = loans.merge(students, on="roll", how="left")
lost = joined[joined["name"].isna()]
print("Loans with no student in the register:", lost["roll"].tolist())

# 2. Which section borrows what?
print(joined.pivot_table(index="section", columns="kind", values="roll", aggfunc="count", fill_value=0))

# 3. Give every student their number of loans, also those with none
counts = loans.groupby("roll").size().reset_index(name="books")
everyone = students.merge(counts, on="roll", how="left")
everyone["books"] = everyone["books"].fillna(0)
never = everyone[everyone["books"] == 0]
print("Never borrowed:", never["name"].tolist())
print(everyone.groupby("section")["books"].mean().round(1))
`,
    files: { 'students.csv': STUDENTS, 'loans.csv': LOANS },
    fileNotes: [['students.csv', `the register: 15 students, ${INVENTED}`], ['loans.csv', `24 library loans, ${INVENTED}`]],
    runs: [{ expect: [/^15 students, 24 loans$/m, /no student in the register: \[51\]/, /Never borrowed: \['Jyoti', 'Mridul', 'Rahul', 'Pranjal', 'Hiren'\]/] }],
    plan: [{ title: 'What to do', say: 'Look at both tables before you join them.', steps: [
      'Open both CSV files. Which column do they share?',
      'Run it. Roll 51 is not in the register. What might have happened? (Look at the rolls 1 and 15.)',
      'Read the pivot table aloud: "Section B borrowed … comics."',
      'Count the loans per month and section with another <code>pivot_table</code>.',
    ] }],
    bug: {
      symptom: 'The report says nobody has never borrowed a book, and the section averages look too good.',
      hints: ['How many rows does <code>everyone</code> have? There are 15 students.', 'What does an <b>inner</b> join do with a student who has no loans?'],
      answer: 'The 🐞 version uses <code>how="inner"</code>, which keeps only students found in <b>both</b> tables. Students with no loans vanish, and the averages count borrowers only. Use <code>how="left"</code> and count the rows after every join.',
      change: ['everyone = students.merge(counts, on="roll", how="left")', 'everyone = students.merge(counts, on="roll", how="inner")'],
      run: { expect: [/Never borrowed: \[\]/] },
    },
    challenges: ['Add a third table with the class teacher of each section, and join it.', 'Which month was busiest for each kind of book?', 'Find the roll number in the loans with the most <b>different</b> kinds of book.'],
    words: [['merge', 'join two tables on a shared column'], ['key', 'the shared column, here roll'], ['how="left"', 'keep every row of the first table'], ['NaN', 'pandas\' sign for "nothing here"'], ['pivot_table', 'a summary with rows and columns']],
  },
];

// ---- Stage 4B --------------------------------------------------------------------------
const TALES = `the river is high today . the river is calm at night . the boat is on the river .
the boat is small and the river is wide . a fisher sits in the boat . the fisher sings at night .
the fisher waits for the fish . the fish waits under the boat . a bird sits on the boat .
the bird sings and the fisher sings . the rain falls on the river . the rain falls at night .
the river is high and the boat is small . a child waits for the boat . the child sings in the rain .`;

export const DEEPER_4B = [
  {
    slug: 'fair-scores', title: 'Fair Scores: Every Row Takes the Test',
    objective: 'I can judge a model with cross-validation, and say how far to trust its score.',
    about: 'You split the data, trained a model and got a score. Shuffle the data differently and the score changes. Which one is true? <b>Cross-validation</b> cuts the data into five parts and holds five exams. Every row is in the test exactly once, and you get an average and a spread instead of one lucky number.',
    learn: ['One split can be lucky or unlucky', '<code>cross_val_score(…, cv=5)</code>', 'Mean and spread of the five scores', 'Choosing <code>max_depth</code> more fairly', 'A small difference may be only noise'],
    applied: 'Researchers report the average over several splits, so that others can trust the comparison.',
    realLife: 'One test on a bad day says little about a student. Five tests say much more.',
    funFact: 'You can go all the way: with 120 mangoes, hold 120 exams with one mango in each. That is called leave-one-out.',
    code: `import pandas as pd
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.tree import DecisionTreeClassifier

mangoes = pd.read_csv("mangoes.csv")
X = mangoes[["firmness", "smell"]]
y = mangoes["ripe"]

print("One split, shuffled five ways:")
for seed in range(5):
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=seed)
    tree = DecisionTreeClassifier(max_depth=2, random_state=0).fit(X_train, y_train)
    print("  shuffle", seed, "->", round(tree.score(X_test, y_test) * 100), "%")

def five_exams(depth):
    tree = DecisionTreeClassifier(max_depth=depth, random_state=0)
    return cross_val_score(tree, X, y, cv=5) * 100

print("Five exams for each depth:")
best_depth = 0
best_mean = 0
for depth in [1, 2, 3, 5, 10]:
    scores = five_exams(depth)
    print("  depth", depth, scores.round().astype(int), "mean", round(scores.mean(), 1), "spread", round(scores.std(), 1))
    if scores.mean() > best_mean:
        best_mean = scores.mean()
        best_depth = depth
print("Best depth:", best_depth)
`,
    files: { 'mangoes.csv': DATA_4B.mangoes },
    fileNotes: [['mangoes.csv', `120 mangoes: firmness, smell and whether it was ripe, ${INVENTED}`]],
    runs: [{ expect: [/shuffle 0 -> 83 %\n/, /shuffle 2 -> 69 %\n/, /depth 1 .* mean 75\.8 spread 8\.5\n/, /Best depth: 3\n$/] }],
    plan: [{ title: 'What to do', say: 'Ask for the spread, not only for the score.', steps: [
      'Run it. How far apart are the best and the worst shuffle?',
      'Draw the five exams: five rows of five boxes, one test box in each row.',
      'Compare the two best depths. Is their difference bigger than the spread? If not, which would you choose, and why?',
      'Try <code>cv=10</code>. What changes?',
    ] }],
    bug: {
      symptom: 'Depth 10 wins with 99 % in every exam, and there is no spread at all.',
      hints: ['Each pair in <code>cv</code> says: train on these rows, test on those rows. Which rows does the 🐞 version test on?'],
      answer: 'The 🐞 version trains on all 120 mangoes and tests on the same 120, five times over: homework marked as an exam. With <code>cv=5</code> the test part is always kept out of the training.',
      change: ['return cross_val_score(tree, X, y, cv=5) * 100', 'return cross_val_score(tree, X, y, cv=[(list(range(120)), list(range(120)))] * 5) * 100'],
      run: { expect: [/Best depth: 10\n$/] },
    },
    challenges: ['Use the five exams to choose k for a nearest-neighbours model.', 'Plot the mean score for depths 1 to 10.', 'Try 30 mangoes only (<code>mangoes[:30]</code>). What happens to the spread?'],
    words: [['cross-validation', 'several exams, each on a different part'], ['fold', 'one of the parts'], ['cv=5', 'five parts, five exams'], ['spread', 'how far the scores lie apart (std)']],
  },
  {
    slug: 'forest-vote', title: 'The Forest Votes: Random Forest',
    objective: 'I can train a random forest, compare it fairly with one tree, and see which features it uses.',
    about: 'One deep tree learns odd examples by heart. Now grow a hundred trees. Each sees a different handful of rows and features, so each makes <b>different</b> mistakes. Then let them vote. The odd mistakes are outvoted, and the pattern stays.',
    learn: ['<code>RandomForestClassifier(n_estimators=100)</code>', 'Many different weak opinions can make a strong one', 'Comparing two models with the same five exams', '<code>feature_importances_</code>: what the forest looks at', 'What you lose: rules you can read'],
    applied: 'Random forests are used for maps of crops and forests from satellite pictures, and for spotting faulty machines.',
    realLife: 'Ask one person to guess the number of sweets in a jar, and it may be far off. The average of a whole class is often surprisingly close.',
    funFact: 'In 1906 about 800 visitors at an English fair guessed the weight of an ox. Francis Galton found that their middle guess was within 1 % of the truth.',
    code: `import pandas as pd
import matplotlib.pyplot as plt
from sklearn.model_selection import cross_val_score
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier

farm = pd.read_csv("farm.csv")
features = ["rain_mm", "temp_c", "soil_ph", "compost_kg", "plot_number"]
X = farm[features]
y = farm["harvest"]
print("Baseline:", round(y.value_counts(normalize=True).max() * 100), "% say the most common answer")

tree = DecisionTreeClassifier(random_state=0)
forest = RandomForestClassifier(n_estimators=100, random_state=0)
for name, model in [("one tree", tree), ("forest", forest)]:
    scores = cross_val_score(model, X, y, cv=5) * 100
    print(name, "->", round(scores.mean(), 1), "%")

forest.fit(X, y)
importance = pd.Series(forest.feature_importances_, index=features).sort_values()
for name, share in importance.items():
    print("  ", name, round(share * 100), "%")

importance.plot.barh()
plt.title("What does the forest look at?")
plt.xlabel("importance (all bars add up to 1)")
plt.tight_layout()
plt.show()
`,
    files: { 'farm.csv': DATA_DEEPER.farm },
    fileNotes: [['farm.csv', `200 vegetable plots: rain, temperature, soil pH, compost, plot number and harvest, ${INVENTED}`]],
    runs: [{ expect: [/Baseline: 52 %/, /one tree -> 81\.5 %\nforest -> 88\.0 %\n/], charts: 1 }],
    plan: [{ title: 'What to do', say: 'Same data, same exams: only then is it a fair race.', steps: [
      'Run it. By how much does the forest beat the single tree? By how much does it beat the baseline?',
      'The plot number is only a painted sign. Why is its bar not zero?',
      'Remove <code>plot_number</code> from the features. Does the score suffer?',
      'Try 1, 5, 20 and 300 trees. When does adding more stop helping?',
    ] }],
    bug: {
      symptom: 'The "forest" does no better than one tree. It does worse!',
      hints: ['How many trees are in the 🐞 forest?'],
      answer: 'The 🐞 version sets <code>n_estimators=1</code>: a forest of one tree. With nobody to vote against it, every mistake counts.',
      change: ['n_estimators=100', 'n_estimators=1'],
      run: { expect: [/one tree -> 81\.5 %\nforest -> 77\.5 %/], charts: 1 },
    },
    challenges: ['Print the forest\'s votes for one plot with <code>predict_proba</code>. When is it unsure?', 'Add a column of pure random numbers. Where does it land in the importance chart?', 'Try a forest on the mangoes. With two features, does it still win?'],
    words: [['random forest', 'many different trees that vote'], ['ensemble', 'several models that decide together'], ['n_estimators', 'how many trees'], ['feature importance', 'how much a model uses each column']],
  },
  {
    slug: 'downhill', title: 'How a Machine Learns: Downhill in Small Steps',
    objective: 'I can write gradient descent myself and explain what the learning rate does.',
    about: 'What happens inside <code>fit</code>? For many models, this: start with a silly guess, measure how wrong it is, take a small step that makes it less wrong, and repeat. It is like walking down a foggy hill by feeling the slope under your feet. This is <b>gradient descent</b>, and it trains the biggest AI models too.',
    learn: ['Loss: one number for "how wrong"', 'The slope tells you which way is down', '<code>w = w - rate * slope</code>', 'The learning rate: too small is slow, too big jumps over the valley', 'Checking your result against <code>np.polyfit</code>'],
    applied: 'Chatbots, translators and image recognisers are trained with versions of this loop, with billions of numbers instead of two.',
    realLife: 'Turning the shower tap: too cold, a bit warmer, a bit too hot, a tiny bit back.',
    funFact: 'The French mathematician Cauchy described this method in 1847, about a hundred years before the first electronic computers.',
    code: `import numpy as np
import matplotlib.pyplot as plt

sun_hours = np.array([1, 2, 3, 4, 5, 6])
energy = np.array([1.4, 2.1, 3.3, 3.9, 5.2, 5.8])   # units made by a solar panel

w = 0.0      # the slope of the line: the machine must find it
b = 0.0      # the start of the line
rate = 0.02  # how big each step is
history = []

for step in range(1001):
    error = w * sun_hours + b - energy
    loss = (error ** 2).mean()
    history.append(loss)
    if step in [0, 1, 10, 100, 1000]:
        print("step", step, " w =", round(w, 2), " b =", round(b, 2), " loss =", round(loss, 3))
    w = w - rate * 2 * (error * sun_hours).mean()
    b = b - rate * 2 * error.mean()

print("Learned: energy =", round(w, 2), "* hours +", round(b, 2))
print("Best line from NumPy:", np.polyfit(sun_hours, energy, 1).round(2))

plt.plot(history[:30], marker="o")
plt.title("Learning: the loss goes down")
plt.xlabel("step")
plt.ylabel("loss (how wrong)")
plt.show()
`,
    runs: [{ expect: [/^step 0  w = 0\.0  b = 0\.0  loss = 15\.525$/m, /Learned: energy = 0\.91 \* hours \+ 0\.43\n/], charts: 1 }],
    plan: [{ title: 'What to do', say: 'Do the first step by hand. After that, let the computer walk.', steps: [
      'Run it. When does the loss fall fastest: at the start or at the end? Why?',
      'Try <code>rate = 0.001</code>, then <code>0.05</code>. Which one gets close to the best line soonest?',
      'Print <code>w</code> at every one of the first 10 steps. Is it always going the same way?',
      'Change one energy value to 20. What does the line do?',
    ] }],
    bug: {
      symptom: 'Instead of falling, the loss grows to a gigantic number, and so does w.',
      hints: ['How big is each step? What happens if you jump right across the valley, and land higher than before?'],
      answer: 'The 🐞 version uses <code>rate = 0.07</code>. Each step jumps over the bottom and lands higher on the other side, so the slope is steeper and the next jump is even bigger. The training <b>diverges</b>. Use a smaller learning rate.',
      change: ['rate = 0.02', 'rate = 0.07'],
      run: { expect: [/^step 1000 .* loss = .*e\+\d+$/m], charts: 1 },
    },
    challenges: ['Stop the loop by itself when the loss hardly changes any more.', 'Plot the data and the line after 1, 10 and 1000 steps.', 'Measure your own six pairs of numbers and let the loop find the line.'],
    words: [['loss', 'one number for how wrong the model is'], ['gradient', 'the slope: which way is uphill'], ['learning rate', 'the size of each step'], ['diverge', 'get worse and worse instead of better']],
  },
  {
    slug: 'one-neuron', title: 'One Neuron Learns',
    objective: 'I can write an artificial neuron that learns from its mistakes, and show a problem that one neuron cannot solve.',
    about: 'An artificial neuron multiplies each input by a <b>weight</b>, adds them up, and fires if the sum is above zero. It learns in the simplest way possible: when it is wrong, it nudges its weights towards the right answer. Teach it <b>and</b>, <b>or</b>, and then the puzzle that stopped it: <b>either one, but not both</b>.',
    learn: ['Weights, bias and firing', 'Learning only from mistakes', 'AND and OR can be learned by one neuron', 'XOR (one but not both) cannot', 'Why networks need layers'],
    applied: 'Every neural network, from face unlock to chatbots, is built from units like this one.',
    realLife: 'Shall we play outside? Dry weather counts a lot, homework counts against it, friends count a bit. You add up reasons with different weights.',
    funFact: 'Frank Rosenblatt\'s Perceptron, shown in the late 1950s, learned with a rule like this one. Its weights were turned by electric motors.',
    code: `def fires(a, b, w1, w2, bias):
    return 1 if w1 * a + w2 * b + bias > 0 else 0

def train(table):
    w1 = w2 = bias = 0
    for lesson in range(20):              # go through the table 20 times
        for a, b, answer in table:
            error = answer - fires(a, b, w1, w2, bias)   # 0, 1 or -1
            w1 = w1 + error * a
            w2 = w2 + error * b
            bias = bias + error
    return w1, w2, bias

tables = {
    "AND (both)":              [(0, 0, 0), (0, 1, 0), (1, 0, 0), (1, 1, 1)],
    "OR (at least one)":       [(0, 0, 0), (0, 1, 1), (1, 0, 1), (1, 1, 1)],
    "XOR (one, but not both)": [(0, 0, 0), (0, 1, 1), (1, 0, 1), (1, 1, 0)],
}

for name, table in tables.items():
    w1, w2, bias = train(table)
    right = 0
    for a, b, answer in table:
        if fires(a, b, w1, w2, bias) == answer:
            right = right + 1
    print(name, "-> weights", w1, w2, "bias", bias, "->", right, "of 4 right")
`,
    runs: [{ expect: [/^AND .*4 of 4 right$/m, /^OR .*4 of 4 right$/m, /^XOR .*[0-3] of 4 right$/m] }],
    plan: [{ title: 'What to do', say: 'Be the neuron: do one round on paper.', steps: [
      'Before running: start with weights 0, 0 and bias 0, and go through the OR table by hand.',
      'Run it. Put the learned AND weights into the sum for (1, 1) and (0, 1). Does it fire when it should?',
      'Draw the four XOR points on squared paper: ● for 1, ○ for 0. Can one straight line separate them?',
      'Change 20 rounds to 2000. Does XOR get better?',
    ] }],
    bug: {
      symptom: 'The neuron gets worse the more it practises. It cannot even learn AND.',
      hints: ['If the answer should be 1 and the neuron said 0, should the weight go up or down?'],
      answer: 'The 🐞 version subtracts the error for w1, so every correction pushes that weight the wrong way. When the neuron fires too little the weights must go <b>up</b>: <code>w1 + error * a</code>.',
      change: ['w1 = w1 + error * a', 'w1 = w1 - error * a'],
      run: { expect: [/^AND .*[0-3] of 4 right$/m] },
    },
    challenges: ['Teach it NAND (not both).', 'Build XOR from three neurons: OR, NAND, then AND of the two. That is a network with a hidden layer!', 'Give the neuron three inputs and teach it "at least two of three".'],
    words: [['weight', 'how much an input counts'], ['bias', 'a head start for the sum'], ['fire', 'the neuron\'s answer is 1'], ['x if test else y', 'an if in one line']],
  },
  {
    slug: 'digit-reader', title: 'Digit Reader: A Neural Network',
    objective: 'I can train a small neural network to read handwritten digits, and study the ones it gets wrong.',
    about: 'Put neurons in layers and they can learn what one neuron cannot. This network looks at real handwritten digits, 8 by 8 pixels each: 64 numbers in, 32 neurons in the middle, 10 answers out. It has more than 2,000 weights, all found by going downhill in small steps.',
    learn: ['Input layer, hidden layer, output layer', '<code>MLPClassifier(hidden_layer_sizes=(32,))</code>', 'Training on 1,200 digits, testing on 597', 'Looking at the mistakes, not only the score', 'How sure is it? <code>predict_proba</code>'],
    applied: 'Machines that sort letters and read forms and cheques have used neural networks for handwriting since the 1990s.',
    realLife: 'You read your friend\'s messy 7 because you have seen thousands of sevens, not because you know a rule for it.',
    funFact: 'These digits were written on paper forms by 43 people. They have been used to teach machine learning for more than twenty years.',
    code: `import matplotlib.pyplot as plt
from sklearn.datasets import load_digits
from sklearn.neural_network import MLPClassifier

digits = load_digits()              # real handwriting, 8 x 8 pixels
X = digits.data / 16                # every pixel from 0 (white) to 1 (black)
y = digits.target
print(len(X), "digits, each", X.shape[1], "numbers")

X_train, X_test = X[:1200], X[1200:]
y_train, y_test = y[:1200], y[1200:]

net = MLPClassifier(hidden_layer_sizes=(32,), max_iter=500, random_state=0)
net.fit(X_train, y_train)
guess = net.predict(X_test)
print("Right on digits it never saw:", round((guess == y_test).mean() * 100), "%")

wrong = [i for i in range(len(y_test)) if guess[i] != y_test[i]]
print("Wrong:", len(wrong), "of", len(y_test))

fig, boxes = plt.subplots(1, 6, figsize=(9, 2))
for box, i in zip(boxes, wrong[:6]):
    box.imshow(X_test[i].reshape(8, 8), cmap="gray_r")
    box.set_title(f"is {y_test[i]}, said {guess[i]}", fontsize=9)
    box.axis("off")
plt.show()
`,
    runs: [{ expect: [/^1797 digits, each 64 numbers$/m, /never saw: 9\d %/], charts: 1 }],
    plan: [{ title: 'What to do', say: 'The mistakes teach you more than the score.', steps: [
      'Run it. Look at the six wrong ones. Could <b>you</b> read them?',
      'Print <code>net.predict_proba(X_test[wrong[0]:wrong[0] + 1]).round(2)</code>. Was it sure, or was it torn between two digits?',
      'Try 4, 16 and 100 neurons in the middle. Write down the test score for each.',
      'Train on 100 digits only (<code>X[:100]</code>, <code>y[:100]</code>). What is lost?',
    ] }],
    bug: {
      symptom: 'The network trains without any error, but on new digits it is wrong most of the time.',
      hints: ['How many neurons are in the hidden layer of the 🐞 version? Everything the network knows must squeeze through them.'],
      answer: 'The 🐞 version has a hidden layer with a single neuron. The 64 pixels must squeeze through one number, and that cannot tell ten digits apart. Give it room: 16 neurons or more.',
      change: ['hidden_layer_sizes=(32,)', 'hidden_layer_sizes=(1,)'],
      run: { expect: [/never saw: [1-4]?\d %/], charts: 1 },
    },
    challenges: ['Draw your own digit as an 8 × 8 list of numbers from 0 to 16 and let the network read it. Does it work? Why might it fail?', 'Race the network against a random forest on the same split.', 'Make a confusion table: which two digits are mixed up most?'],
    words: [['layer', 'a row of neurons that work side by side'], ['hidden layer', 'the neurons between input and answer'], ['MLPClassifier', 'scikit-learn\'s neural network'], ['predict_proba', 'how sure the model is of each answer']],
  },
  {
    slug: 'next-word', title: 'The Next-Word Machine',
    objective: 'I can build a tiny language model that learns which word follows which, and explain what a chatbot does and does not know.',
    about: 'A chatbot writes one piece of a word at a time, each time asking: what usually comes next? You can build the smallest version of that idea in a few lines. Read a text, note for every word which words followed it, then let the machine write by picking from its notes. It makes sentences that nobody wrote, and it has no idea what a river is.',
    learn: ['Counting which word follows which', 'A dictionary of lists', 'Picking at random from what was seen: common words come up more', 'Generating text one word at a time', 'Fluent is not the same as true'],
    applied: 'The word suggestions above a phone keyboard come from the same question: what usually comes next?',
    realLife: 'Finish this: "Once upon a …". You did not think. You have seen it so often.',
    funFact: 'In 1913 the mathematician Andrey Markov counted by hand how vowels and consonants follow each other in 20,000 letters of a Russian poem. It was one of the first models of this kind.',
    code: `import random

random.seed(4)
text = open("river-tales.txt").read()
words = text.split()
print(len(words), "words and full stops,", len(set(words)), "different ones")

# Learn: for every word, a list of the words that came after it
followers = {}
for word, next_word in zip(words, words[1:]):
    if word not in followers:
        followers[word] = []
    followers[word].append(next_word)

# What usually comes after "the"?
after = followers["the"]
for word in sorted(sorted(set(after)), key=after.count, reverse=True)[:4]:
    print("the ->", word, round(after.count(word) / len(after) * 100), "%")

# Write: start a sentence, then keep asking "what comes next?"
for n in range(4):
    word = random.choice(["the", "a"])
    sentence = [word]
    while word != "." and len(sentence) < 15:
        word = random.choice(followers[word])
        sentence.append(word)
    line = " ".join(sentence)
    if line in " ".join(words):
        print("copied:", line)
    else:
        print("new:   ", line)
`,
    files: { 'river-tales.txt': TALES },
    fileNotes: [['river-tales.txt', 'fifteen short sentences, written for this lesson']],
    runs: [{ expect: [/^the -> \w+ \d+ %$/m, /^new:    (the|a) .* \.$/m] }],
    plan: [{ title: 'What to do', say: 'The machine has seen words, never a river.', steps: [
      'Run it. Which sentences are new? Are they good English? Are they <b>true</b>?',
      'Print <code>followers["boat"]</code>. Why are some words in the list several times?',
      'Replace the text with a longer one of your own (a story, or a page you wrote). What gets better?',
      'Look at two words instead of one: use the pair as the key. The sentences improve, but are they still new?',
    ] }],
    bug: {
      symptom: 'After "the" the machine always picks the same word, and it writes the same few sentences again and again.',
      hints: ['Print <code>followers["the"]</code>. How long is the list?', 'Does the 🐞 version add to the list, or start a new one?'],
      answer: 'The 🐞 version puts a new list with one word in the dictionary every time, so only the <b>last</b> follower is remembered. Use <code>.append</code> to keep them all.',
      change: ['followers[word].append(next_word)', 'followers[word] = [next_word]'],
      run: { expect: [/^the -> \w+ 100 %$/m] },
    },
    challenges: ['Train it on text in your own language.', 'Always take the <b>most common</b> next word instead of a random one. Why does it get boring?', 'Give each reply a "true or false?" check by a friend. How often is a fluent sentence false?'],
    words: [['language model', 'a model of which words come next'], ['followers', 'our notes: word → words seen after it'], ['zip(words, words[1:])', 'pairs of neighbours'], ['random.choice', 'pick one from a list'], ['generate', 'make new text piece by piece']],
  },
];
