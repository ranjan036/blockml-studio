// The Stage 1A AI projects made for Level 1 (Explorer 1A, chapters 6, 8 and 9): AI Shop, Ticket
// Gate and Match Day Planner. They take the place of Object Detective, QR Treasure Hunt and
// Weather Wizard in the Level 1 course, because the Class 5 course already has an AI that names
// things, a QR reader and a weather app. (The old sessions stay at /lessons/ai/ as they are.)
// Used by build-stage1a.mjs.
import qrcode from 'qrcode-generator';
import { Project, op, bool, v } from './sb3.mjs';
import { printPage } from './lesson-pages.mjs';
import {
  flag, ifThen, ifElse, waitUntil, set, change, say, sayFor, costume, goTo, eq, lt, and, not, join2, repeatUntil, wait, whenKey, broadcastAndWait,
  whenReceive, startSound, sounds, addTo, itemNumberOf, listContains, glide,
} from './blocks.mjs';

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const joinAll = (...parts) => parts.reduceRight((acc, part) => (acc === null ? part : join2(part, acc)), null);
const listItem = (list, index) => op('data_itemoflist', { INDEX: index }, { LIST: list });
const clearList = (list) => ({ op: 'data_deletealloflist', fields: { LIST: list } });
const repeat = (times, ...body) => ({ op: 'control_repeat', inputs: { TIMES: times }, substack: body });
const ask = (q) => ({ op: 'sensing_askandwait', inputs: { QUESTION: q } });
const answer = () => op('sensing_answer');

const helper = (body, hat) => svg(90, 110, `${hat}<rect x="10" y="22" width="70" height="52" rx="16" fill="#14b8a6" stroke="#0f766e" stroke-width="3"/><rect x="18" y="30" width="54" height="36" rx="11" fill="#ecfeff"/>
<circle cx="35" cy="45" r="5" fill="#0f172a"/><circle cx="55" cy="45" r="5" fill="#0f172a"/><path d="M35 55 Q45 63 55 55" stroke="#0f172a" stroke-width="3" fill="none" stroke-linecap="round"/>
<rect x="20" y="78" width="50" height="29" rx="9" fill="${body}" stroke="#0f172a" stroke-width="2"/>`);

// ===== AI Shop: objects the camera sees → prices → a bill =====================================
export const GOODS = [['cup', 60], ['book', 120], ['bottle', 40], ['banana', 10], ['apple', 25], ['scissors', 50]];
const obj = (o, extra = {}) => ({ op: `blockmlObjects_${o}`, ...extra });
const objValue = (property, index) => op('blockmlObjects_objectValue', { INDEX: index }, { PROPERTY: property });
// freshTotal: false plants the bug: the next customer also pays for the last one.
function shop(base, { freshTotal = true } = {}) {
  const p = new Project();
  p.useExtension('blockmlObjects', base + 'objects.js');
  p.variable('total');
  p.addStage([p.costume('shop', svg(480, 360, '<rect width="480" height="360" fill="#fef9c3"/><g fill="#f43f5e"><rect width="60" height="26"/><rect x="120" width="60" height="26"/><rect x="240" width="60" height="26"/><rect x="360" width="60" height="26"/></g><rect y="300" width="480" height="60" fill="#b45309"/>'), [240, 180])]);
  p.addSprite('Shopkeeper', [p.costume('shopkeeper', helper('#f43f5e', '<path d="M12 22 H78 L70 8 H20 Z" fill="#fff" stroke="#f43f5e" stroke-width="3"/>'), [45, 55])], [
    [flag, clearList('goods'), clearList('prices'), clearList('bill'), set('total', 0),
      ...GOODS.flatMap(([name, price]) => [addTo('goods', name), addTo('prices', price)]),
      obj('setCamera', { fields: { STATE: 'on' } }), obj('setTransparency', { inputs: { VALUE: 20 } }), obj('setOverlay', { fields: { MODE: 'boxes' } }), obj('setMinConfidence', { inputs: { VALUE: 50 } }),
      say('Put your things in front of the camera and press space!')],
    [whenKey('space'), say('Let me see…'), obj('detect'), clearList('bill'), ...(freshTotal ? [set('total', 0)] : []), set('i', 1),
      repeat(op('blockmlObjects_numberOfObjects'),
        set('thing', objValue('name', v('i'))),
        ifThen(listContains('goods', v('thing')),
          set('price', listItem('prices', itemNumberOf('goods', v('thing')))),
          addTo('bill', joinAll(v('thing'), ' ₹', v('price'))),
          change('total', v('price'))),
        change('i', 1)),
      startSound('chime'), say(join2('That is ₹', v('total')))],
  ], { x: 150, y: -85, sounds: sounds(p, 'chime') });
  p.showList('bill', { x: 5, y: 5, width: 130, height: 170 });
  p.showVariable('total', { x: 5, y: 185 });
  return p;
}
const shopCard = {
  slug: 'ai-shop', kicker: 'Stage 1A · AI around us', title: 'What is AI? AI Shop', session: 'Build and test',
  objective: 'I can explain how an AI learns to see, and use its answers to look up prices and add a bill.',
  ai: ['object detection', 'training data', 'label', 'confidence'], coding: ['lists', 'two lists side by side', 'item number', 'contains', 'a running total', 'repeat'],
  materials: ['Laptop with a webcam', 'Things to sell: a cup, a book, a bottle, a banana, an apple, scissors'],
  say: 'Hook: can you write a rule for what a banana looks like? Yellow? Curved? What about a green one, or a bunch?',
  steps: ['Press the green flag, allow the camera, put a cup on the “counter” and press <b>space</b>.', 'Buy two things, then three. Is the total right?', 'Open the lists <b>goods</b> and <b>prices</b> (tick them). Item 3 of one belongs to item 3 of the other.', 'You stand in the picture too. Why is “person” not on the bill? Find the <b>contains</b> block.', 'Add something new to sell, such as a <b>teddy bear</b> for ₹200. Which two blocks do you need?'],
  failTests: ['Hide half of the cup behind the book.', 'Show a photo of a banana on a phone.', 'Put a sharpener on the counter: it is not one of the 80 things the AI knows.', 'Switch the lights off.'],
  misconceptions: [['The AI knows the prices.', 'The AI only gives a name. The prices are in our list.'], ['The AI knows every object.', 'It learnt 80 kinds of things. Anything else is missed, or guessed wrongly.'], ['90% sure means right.', 'It means the picture matches well. The AI can be sure and wrong.']],
  bug: { symptom: 'In <b>Fix the bug</b>, the first bill is right, but every later customer pays too much.', hints: ['Buy one cup twice. What are the two totals?', 'What must be cleared before each new bill? The list is. What else?'], answer: 'The total is never put back to 0 for a new bill. Add <b>set total to 0</b> under <b>when space key pressed</b>.' },
  challenges: ['A discount: over ₹150, take off ₹20.', 'Say how many things were bought.', 'If the confidence is below 70, ask a person to check.'],
  app: ['Save, then open blockml.codeai.ltd → <b>Export Scratch Games to App</b> and add the project.'],
  offline: ['After the first visit, the object AI needs no internet. Camera pictures never leave the laptop.'],
};

// ===== Ticket Gate: exact codes, a list of real tickets and a list of used ones ================
export const TICKETS = ['SHOW-MANGO-71', 'SHOW-TIGER-28', 'SHOW-RIVER-93', 'SHOW-KITE-46', 'SHOW-LOTUS-15'];
export const FAKE_TICKET = 'SHOW-MANGO-72';
const qrText = () => op('blockmlScan_qrText');
const qrSeen = () => bool('blockmlScan_isQrSeen');
// marksUsed: false plants the bug: one ticket lets everybody in.
function gate(base, { marksUsed = true } = {}) {
  const p = new Project();
  p.useExtension('blockmlScan', base + 'scan.js');
  p.addStage([p.costume('hall', svg(480, 360, '<rect width="480" height="360" fill="#312e81"/><rect y="290" width="480" height="70" fill="#6366f1"/><path d="M60 290 V90 Q160 20 260 90 V290 Z" fill="#111827" stroke="#facc15" stroke-width="8"/><text x="160" y="50" font-family="Arial, sans-serif" font-size="22" font-weight="bold" text-anchor="middle" fill="#facc15">MAGIC SHOW</text>'), [240, 180])]);
  const stop = [startSound('uhoh')];
  p.addSprite('Guard', [p.costume('guard', helper('#1d4ed8', '<path d="M14 22 H76 V14 Q45 0 14 14 Z" fill="#1e3a8a" stroke="#facc15" stroke-width="2"/>'), [45, 55])], [
    [flag, { op: 'blockmlScan_setCamera', fields: { STATE: 'on' } }, { op: 'blockmlScan_setTransparency', inputs: { VALUE: 50 } },
      clearList('real tickets'), ...TICKETS.map((t) => addTo('real tickets', t)), clearList('used'), set('people', 0),
      repeatUntil(eq(v('people'), TICKETS.length),
        say('Show your ticket, please!'), waitUntil(qrSeen()), set('ticket', qrText()),
        ifElse(listContains('real tickets', v('ticket')),
          [ifElse(listContains('used', v('ticket')),
            [...stop, sayFor('Stop! This ticket was used already.', 2)],
            [...(marksUsed ? [addTo('used', v('ticket'))] : []), change('people', 1), startSound('chime'), say('Welcome!'), broadcastAndWait('open the gate')])],
          [...stop, sayFor('Stop! This is not a real ticket.', 2)]),
        waitUntil(not(qrSeen()))),
      say('The hall is full. Enjoy the show!')],
  ], { x: 110, y: -65, sounds: sounds(p, 'chime', 'uhoh') });
  p.addSprite('Gate', [p.costume('gate', svg(170, 150, `<rect x="2" y="2" width="166" height="146" fill="#b45309" stroke="#facc15" stroke-width="4"/>${[30, 58, 86, 114, 142].map((x) => `<path d="M${x} 4 V146" stroke="#78350f" stroke-width="5"/>`).join('')}`), [85, 75])], [
    [flag, goTo(-80, -30)],
    [whenReceive('open the gate'), glide(0.5, -80, 110), wait(1), glide(0.5, -80, -30)],
  ], { x: -80, y: -30 });
  p.showVariable('people', { x: 370, y: 5 });
  p.showList('used', { x: 330, y: 35, width: 145, height: 130 });
  return p;
}
const qr = (t) => { const q = qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 6, margin: 12 }); };
const gateCard = {
  slug: 'ticket-gate', kicker: 'Stage 1A · AI around us', title: 'Ticket Gate', session: 'Build and test',
  objective: 'I can tell exact codes from AI guesses, and build a gate that spots used and fake tickets.',
  ai: ['QR codes: exact, not AI', 'error correction'], coding: ['lists', 'contains', 'if / else inside if / else', 'wait until', 'repeat until', 'counter'],
  materials: ['Laptop with a webcam', 'The printed tickets page (five real tickets and one fake)'],
  extraButtons: '<a class="btn light" href="tickets.html" target="_blank" rel="noopener">🖨️ Print the tickets</a>',
  say: 'Hook: if you photocopy a cinema ticket, can two people get in? How does the gate know?',
  steps: ['Print and cut out the tickets. One is a fake: do not tell the class which.', 'Press the green flag and show a ticket. The gate opens and <b>people</b> goes up.', 'Show the same ticket again. What does the guard say? Which list knows?', 'Find the fake one. Can you see the difference with your eyes? Can the gate?', 'Read the two <b>if / else</b> blocks, one inside the other. Which three answers can the guard give?'],
  failTests: ['Cover a quarter of a ticket, then half. Is it still read?', 'Fold or crumple a ticket.', 'Hold the ticket far away, or move it fast.'],
  misconceptions: [['The QR reader is an AI that guesses.', 'It follows exact rules: it reads the text perfectly, or not at all.'], ['The code itself knows it was used.', 'Paper cannot change. The <b>used</b> list in the program remembers.'], ['A QR code proves something is real.', 'Anybody can make a QR code. The gate checks it against the list of real tickets.']],
  bug: { symptom: 'In <b>Fix the bug</b>, one ticket lets the whole class in.', hints: ['Watch the <b>used</b> list while people come in.', 'When a good ticket is shown, what must the guard remember?'], answer: 'The ticket is never added to the list. Put <b>add ticket to used</b> before <b>change people by 1</b>.' },
  challenges: ['Count the fake tickets too, and show the number.', 'VIP tickets: a second list of tickets that say “Front row!”', 'Tell late people “The show has started” after 5 minutes.'],
  app: ['Save, then open blockml.codeai.ltd → <b>Export Scratch Games to App</b> and add the project. The phone becomes the ticket scanner.'],
  offline: ['Works without internet. Codes are read on the laptop.'],
};
const ticketsPage = printPage('Ticket Gate: the tickets', 'Print, cut out and mix them up. Five are real and one is a fake (T4).',
  `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px">${[TICKETS[0], TICKETS[1], TICKETS[2], FAKE_TICKET, TICKETS[3], TICKETS[4]].map((t, i) => `<div style="border:2px dashed #0b3d6d;border-radius:12px;padding:10px;text-align:center">${qr(t)}<div><b>Magic Show · T${i + 1}</b></div></div>`).join('')}</div>`);

// ===== Match Day Planner: search the forecast for the best hour ================================
const later = (measure) => op('blockmlWeather_later', { HOURS: v('hour') }, { MEASURE: measure });
// startBest: 100 is right (every real temperature beats it); the bug starts at 0.
function planner(base, { startBest = 100 } = {}) {
  const p = new Project();
  p.useExtension('blockmlWeather', base + 'weather.js');
  p.addStage([p.costume('ground', svg(480, 360, '<rect width="480" height="360" fill="#bae6fd"/><circle cx="420" cy="55" r="30" fill="#fde047"/><ellipse cx="240" cy="340" rx="330" ry="120" fill="#4ade80"/><rect x="215" y="255" width="50" height="95" fill="#fcd34d"/><path d="M232 262 V240 M240 262 V240 M248 262 V240" stroke="#78350f" stroke-width="3"/>'), [240, 180])]);
  p.addSprite('Coach', [p.costume('coach', helper('#ea580c', '<path d="M14 22 Q45 -8 76 22 L88 24 H14 Z" fill="#ea580c" stroke="#7c2d12" stroke-width="2"/>'), [45, 55])], [
    [flag, clearList('forecast'), ask('Which city is the match in?'), say('Asking the weather service…'),
      { op: 'blockmlWeather_getWeather', inputs: { PLACE: answer() } },
      ifElse(bool('blockmlWeather_hasWeather'), [
        ask('How many hours can you wait?'),
        set('best temperature', startBest), set('best hour', 0), set('hour', 1),
        repeat(answer(),
          set('temperature', later('temperature (°C)')), set('rain', later('rain (mm)')),
          addTo('forecast', joinAll('in ', v('hour'), ' h: ', v('temperature'), '°C, rain ', v('rain'))),
          ifThen(and(eq(v('rain'), 0), lt(v('temperature'), v('best temperature'))),
            set('best temperature', v('temperature')), set('best hour', v('hour'))),
          change('hour', 1)),
        ifElse(eq(v('best hour'), 0), [say('No dry hour. Play indoors!')],
          [startSound('win'), say(joinAll('Play in ', v('best hour'), ' hours! It will be ', v('best temperature'), '°C and dry.'))]),
      ], [say(op('blockmlWeather_problem'))])],
  ], { x: 160, y: -60, sounds: sounds(p, 'win') });
  p.showList('forecast', { x: 5, y: 5, width: 165, height: 230 });
  return p;
}
const plannerCard = {
  slug: 'match-day-planner', kicker: 'Stage 1A · AI around us', title: 'Match Day Planner', session: 'Build and test',
  objective: 'I can search live forecast data hour by hour and find the best time to play.',
  ai: ['live data', 'forecast = prediction'], coding: ['ask and answer', 'repeat with a counter', 'lists', 'comparisons', 'finding the smallest', 'if / else'],
  materials: ['Laptop with internet'],
  say: 'Hook: we want to play cricket today. It is hot, and it may rain. When should we start?',
  steps: ['Press the green flag. Type your city, then 8.', 'Read the list. Which hour would <b>you</b> choose? Did the coach choose the same?', 'Find <b>best temperature</b>. Why does it start at 100?', 'Try Shimla, Chennai and London with the same number of hours.', 'Try 24 hours. Is the “best hour” in the middle of the night? What should a person check?'],
  failTests: ['Spell the city wrongly.', 'Switch the Wi-Fi off.', 'Ask again tomorrow: did the forecast come true?'],
  misconceptions: [['The computer knows the future.', 'A forecast is a prediction from data. It can be wrong.'], ['The computer sees the whole list at once.', 'It looks at one hour at a time and remembers only the best so far.']],
  bug: { symptom: 'In <b>Fix the bug</b>, the coach always says “No dry hour”, even on a sunny day.', hints: ['What is <b>best temperature</b> before the loop starts?', 'Can 28 be smaller than that number?'], answer: '<b>best temperature</b> starts at 0, and no hour is colder than 0. Start it at 100, so the first dry hour always beats it.' },
  challenges: ['Say the worst hour too: the hottest one.', 'Kite day: find the windiest dry hour instead.', 'Do not choose an hour above 35 °C, even if it is the best.'],
  app: ['Save, then open blockml.codeai.ltd → <b>Export Scratch Games to App</b> and add the project. It needs internet.'],
  offline: ['No internet: the coach says what went wrong. Use a newspaper forecast and be the computer on paper.'],
};

/** [{ card, files }] in teaching order; card.projects lists the buttons. */
export const stage1aAI = (base) => [
  { card: shopCard, files: { 'project.sb3': shop(base), 'fix-the-bug.sb3': shop(base, { freshTotal: false }) } },
  { card: gateCard, files: { 'project.sb3': gate(base), 'fix-the-bug.sb3': gate(base, { marksUsed: false }), 'tickets.html': ticketsPage } },
  { card: plannerCard, files: { 'project.sb3': planner(base), 'fix-the-bug.sb3': planner(base, { startBest: 0 }) } },
].map(({ card, files }) => ({ card: { ...card, projects: [{ file: 'project.sb3', label: '🤖 Open the project' }, { file: 'fix-the-bug.sb3', label: '🐞 Fix the bug' }] }, files }));
