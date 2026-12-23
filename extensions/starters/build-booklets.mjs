// Builds one printable STUDENT booklet (PDF) per course from the lesson pages:
//   Level 1 Stage 1A and Stage 1B (games + AI + robotics for one school year each), Level 2 Stage 2A and 2B,
//   Level 3 Stage 3A and 3B, Level 4 Stage 4A and 4B,
//   Games (Sessions 2-17), AI sessions (18-37), Fundamental Robotics (42-51),
//   Intermediate Robotics (Bridge + Weeks 1-36).
// Teacher-only parts are left out: "Common misconceptions" tables, links to the
// teacher page, and the buttons/downloads that only work on screen.
// No website addresses for the lessons are printed (decision 2026-12-13).
//
// Run from extensions/:  node starters/build-booklets.mjs [outDir]   (ONLY=Stage-1A builds just the matching file)
// Needs Google Chrome (CHROME env to override the path). Default outDir: ../booklets
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const LESSONS = path.resolve(here, '../../gui/static/lessons');
const FONT = path.resolve(here, '../../gui/static/fonts/nunito-latin.woff2');
const OUT = path.resolve(process.argv[2] || path.resolve(here, '../../booklets'));
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const read = (rel) => fs.readFileSync(path.join(LESSONS, rel), 'utf8');
const between = (html, a, b) => { const i = html.indexOf(a); const j = html.indexOf(b, i); return i < 0 || j < 0 ? '' : html.slice(i + a.length, j); };
const headerOf = (html) => between(html, '<header><div class="wrap">', '</div></header>');
const mainOf = (html) => between(html, '<main>', '</main>');
const listDirs = (rel, re) => fs.readdirSync(path.join(LESSONS, rel)).filter((d) => re.test(d)).sort();

function lesson(rel) {
  const html = read(`${rel}/index.html`);
  const title = (html.match(/<h1>([\s\S]*?)<\/h1>/) || [])[1] || rel;
  const kicker = (html.match(/<div class="kicker">([\s\S]*?)<\/div>/) || [])[1] || '';
  return { rel, title, kicker, header: headerOf(html), main: mainOf(html) };
}

// ---------- the four courses ----------
function courses() {
  const games = listDirs('.', /^game\d/).map(lesson);
  const ai = listDirs('ai', /^ai\d\d/).map((d) => lesson(`ai/${d}`));
  const robotics = listDirs('robotics', /^(r\d|s\d)/).map((d) => lesson(`robotics/${d}`));
  const roboticsIndex = read('robotics/index.html');
  const advIndex = read('advanced/index.html');
  const beforeYouStart = (html) => (mainOf(html).match(/<section><h2>Before you start<\/h2>[\s\S]*?<\/section>/) || [''])[0];

  // Intermediate: each project's intro goes on top of its first week.
  const adv = [];
  for (const m of advIndex.matchAll(/<section id="project-\d+">([\s\S]*?)<\/section>/g)) {
    const intro = m[1].replace(/<ul>[\s\S]*?<\/ul>/, '');
    const weeks = [...m[1].matchAll(/href="([a-z0-9-]+)\/"/g)].map((x) => x[1]);
    weeks.forEach((w, i) => {
      const l = lesson(`advanced/${w}`);
      if (i === 0) l.intro = intro;
      adv.push(l);
    });
  }
  const advDirs = new Set(listDirs('advanced', /^(week|bridge)-/));
  for (const l of adv) advDirs.delete(l.rel.split('/')[1]);
  if (advDirs.size) throw new Error('Weeks missing from the Intermediate index: ' + [...advDirs]);

  // Level 1 stages: games, AI and robotics in teaching order (the robotics strand as its stage index lists it).
  const strand = (stage) => [...read(`${stage}/index.html`).matchAll(/<h2><a href="([^"]+)"/g)]
    .map((m) => m[1].replace(/\/$/, '')).filter((h) => h !== 'thinking-like-a-robot').map((h) => lesson(h.startsWith('../') ? h.slice(3) : `${stage}/${h}`));
  const game = (n) => lesson(listDirs('.', new RegExp(`^game${n}-`))[0]);
  const aiSession = (n) => lesson(`ai/${listDirs('ai', new RegExp(`^ai${String(n).padStart(2, '0')}-`))[0]}`);
  const part = (title, text) => `<section><div class="kicker">${title.split(':')[0]}</div><h2>${title.split(': ').slice(1).join(': ')}</h2><p>${text}</p></section>`;
  // In a stage booklet the old course session numbers mean nothing: "Robotics 1 · Session 42" → "Robotics 1";
  // a lesson's own sessions count from 1 ("Session 45: …", "Session 46: …" → Session 1, Session 2), one session → "In class".
  const renumber = (l) => {
    const kicker = (k) => k.replace(/ · (Bonus · after |Bonus after )?Sessions? [\d–]+/i, '');
    const nums = [...new Set([...l.main.matchAll(/(?<!after )\bsession (\d+)/gi)].map((m) => m[1]))].sort((x, y) => x - y);
    let main = l.main.replace(/<h2>(Bonus · after )?(Sessions? )?\d+(–\d+)?<\/h2>/, '<h2>In class</h2>');
    if (nums.length > 1) main = main.replace(/(?<!after )\b(s)ession (\d+)/gi, (m, s, n) => `${s}ession ${nums.indexOf(n) + 1}`);
    return { ...l, kicker: kicker(l.kicker), header: l.header.replace(/(<div class="kicker">)([\s\S]*?)(<\/div>)/, (m, a, k, c) => a + kicker(k) + c), main };
  };
  const parts = (...groups) => groups.flatMap(([title, text, lessons]) => lessons.map(renumber).map((l, i) => (i === 0 ? { ...l, intro: part(title, text) } : l)));
  const stage1a = parts(
    ['Start: Thinking like a robot', 'Two sessions with no computer: become a robot, write exact steps, find bugs and draw your first flowchart.', [lesson('stage-1a/thinking-like-a-robot')]],
    ['Part 1: Games and coding', 'Make three games in BlockML Studio: a maze you steer with your voice, a balloon-pop game and a dino jump. You learn sequences, loops, events and simple if.', [game(1), game(3), game(4)]],
    ['Part 2: AI around us', 'Use AI that is already trained: it finds objects, reads writing, scans QR codes and fetches the weather. Then we talk about using AI responsibly.', [aiSession(1), aiSession(3), aiSession(5), aiSession(7), aiSession(20)]],
    ['Part 3: Robotics', 'Your first circuits on the Arduino Uno: lights, buttons, colours, music and knobs; then moving cardboard machines with servos; then AI from the games controlling real parts. Try every program on the virtual board first.', strand('stage-1a')]);
  const stage1b = parts(
    ['Part 1: Games and coding', 'Five bigger games with variables, clones and messages, including the apple sorter you train yourself.', [game(2), game(5), game(6), game(7), game(8)]],
    ['Part 2: Train your own AI', 'Teach the computer with your own examples: objects, hand signs and your voice. Then a game where AI decides who to save.', [aiSession(9), aiSession(11), aiSession(8), aiSession(21)]],
    ['Part 3: Robotics', 'Sensors that notice the world, then your own two-wheel robot car: squares, dances, remote control, line following and avoiding obstacles. Last, AI drives the car and sorts apples with a servo arm.', strand('stage-1b')]);
  // Levels 1 and 2 are blocks only: no list item about C++ in their booklets.
  const noCpp = (html) => html.replace(/<li>[\s\S]*?<\/li>/g, (li) => (/C\+\+/.test(li) ? '' : li));
  const roboticsStart = noCpp(beforeYouStart(roboticsIndex));
  // Stage 2A: modules as the stage page lists them ("Stage 2A · Session 5 · Module 2: Project 1: Blink & Beat").
  const stageFromPage = (stage) => {
    const html = read(`${stage}/index.html`);
    const groups = [];
    for (const m of html.matchAll(/<div class="kicker"[^>]*>([^<]*Module (\d+): ([^<]*))<\/div>\s*<h2><a href="([^"]+)"[^>]*>[\s\S]*?<\/a><\/h2><p class="small">([\s\S]*?)<\/p>/g)) {
      const [, , num, name, href, about] = m;
      if (!groups[num]) groups[num] = [`Module ${num}: ${name.replace(/&amp;/g, '&')}`, about, []];
      groups[num][2].push(lesson(href.replace(/\/$/, '').replace(/^\.\.\//, '').replace(/^(?!advanced\/|ai\/)/, `${stage}/`)));
    }
    return parts(...groups.filter(Boolean));
  };
  const stage2a = stageFromPage('stage-2a');
  const stage2b = stageFromPage('stage-2b');
  const stage3a = stageFromPage('stage-3a');
  const stage3b = stageFromPage('stage-3b');
  const stage4a = stageFromPage('stage-4a');
  const stage4b = stageFromPage('stage-4b');

  return [
    { file: 'CODE-AI-Level-1-Stage-1A-Student-Booklet.pdf', name: 'Level 1 · Stage 1A: My first circuits', kicker: 'CODE AI Level 1 (Explorer) · Stage 1A · Class 5',
      blurb: 'Games, AI and robotics for one school year: make games, use AI that is already trained, and build your first circuits and moving machines.', lessons: stage1a, before: roboticsStart },
    { file: 'CODE-AI-Level-1-Stage-1B-Student-Booklet.pdf', name: 'Level 1 · Stage 1B: Robots that sense and move', kicker: 'CODE AI Level 1 (Explorer) · Stage 1B · Class 6',
      blurb: 'Bigger games, AI you train yourself, sensors, and your own robot car that drives by itself and obeys your hand signs.', lessons: stage1b, before: roboticsStart },
    { file: 'CODE-AI-Level-2-Stage-2A-Student-Booklet.pdf', name: 'Level 2 · Stage 2A: Programs that solve problems', kicker: 'CODE AI Level 2 (Creator) · Stage 2A · Class 7',
      blurb: 'Bigger block programs, sensors for farms, health, homes and cars, chat and sentiment AI, and AI that controls real parts.', lessons: stage2a, before: noCpp(beforeYouStart(advIndex)) },
    { file: 'CODE-AI-Level-2-Stage-2B-Student-Booklet.pdf', name: 'Level 2 · Stage 2B: Robots that decide', kicker: 'CODE AI Level 2 (Creator) · Stage 2B · Class 8',
      blurb: 'State machines and timers, projects for safety, cities, health and rescue, the Mars Rover mission, AI that controls robots, and your own invention.', lessons: stage2b, before: noCpp(beforeYouStart(advIndex)) },
    { file: 'CODE-AI-Level-3-Stage-3A-Student-Booklet.pdf', name: 'Level 3 · Stage 3A: Python and data', kicker: 'CODE AI Level 3 (Python Innovator) · Stage 3A · Class 9',
      blurb: 'Real Python from the first program to files, pandas tables and honest charts, the AI project cycle, and Arduino sensor data that Python studies.', lessons: stage3a,
      howTo: '<li>Your teacher gives you each program: it opens in the <b>BlockML Python Lab</b>, with its data. Press <b>Run</b>.</li><li>Your changes stay on your computer; <b>Save .py</b> takes a copy home. The data logger lessons open in BlockML Studio.</li><li>Every lesson\'s program is printed in this booklet: try it, change it, then do the challenges.</li>' },
    { file: 'CODE-AI-Level-3-Stage-3B-Student-Booklet.pdf', name: 'Level 3 · Stage 3B: Machine learning, honestly', kicker: 'CODE AI Level 3 (Python Innovator) · Stage 3B · Class 10',
      blurb: 'Python libraries, machine learning with scikit-learn tested honestly, and a model trained on your own sensor data that runs on the Arduino.', lessons: stage3b,
      howTo: '<li>Your teacher gives you each program: it opens in the <b>BlockML Python Lab</b>, with its data. Press <b>Run</b>.</li><li>Your changes stay on your computer; <b>Save .py</b> takes a copy home. The Room Logger and Model on the Board open in BlockML Studio.</li><li>Every lesson\'s program is printed in this booklet: try it, change it, then do the challenges.</li>' },
    { file: 'CODE-AI-Level-4-Stage-4A-Student-Booklet.pdf', name: 'Level 4 · Stage 4A: The Raspberry Pi, and AI on the device', kicker: 'CODE AI Level 4 (Pioneer) · Stage 4A · Class 11',
      blurb: 'Python on a Raspberry Pi: its pins, the Uno as a helper, web pages for phones, and a camera with AI that runs on the device. Ends with your own smart device.', lessons: stage4a,
      before: (mainOf(read('stage-4a/index.html')).match(/<section><h2>Kit per pair<\/h2>[\s\S]*?<\/section>/) || [''])[0],
      howTo: '<li>Each Pi needs the CODE AI toolkit once (the Set Up lesson). Your teacher gives you each program: open it in <b>Thonny</b> on the Pi and press <b>Run</b>.</li><li>Save your programs in <code>codeai/projects</code> on the Pi. Wire with the Pi switched off, and check the safety box on every page.</li><li>Every lesson\'s program is printed in this booklet: try it, change it, then do the challenges.</li>' },
    { file: 'CODE-AI-Level-4-Stage-4B-Student-Booklet.pdf', name: 'Level 4 · Stage 4B: An autonomous robot, designed and tested', kicker: 'CODE AI Level 4 (Pioneer) · Stage 4B · Class 12',
      blurb: 'Systems design, a self-driving robot car with the Raspberry Pi and the Uno, safety layers, and safety testing. Ends with a competition or ATL-style entry.', lessons: stage4b,
      before: ['Before you start', 'The virtual car (in class and at home)', 'Kit per pair'].map((h) => (mainOf(read('stage-4b/index.html')).match(new RegExp(`<section><h2>${h.replace(/[()]/g, '\\$&')}</h2>[\\s\\S]*?</section>`)) || [''])[0]).join('\n'),
      howTo: '<li>Each Pi needs the CODE AI toolkit (Stage 4A) and each Uno firmware 4 or newer (Prepare board). Your teacher gives you each program: open it in <b>Thonny</b> on the Pi and press <b>Run</b>.</li><li>Every new program runs in the <b>virtual world</b> first, then with the wheels in the air, then on the floor with a safety officer.</li><li>Every lesson\'s program is printed in this booklet: try it, change it, then do the challenges.</li>' },
    { file: 'CODE-AI-Games-with-AI-Student-Booklet.pdf', name: 'Games with AI', kicker: 'CODE AI Core Curriculum · Sessions 2–17',
      blurb: 'Eight games. Each has a basic version, an AI version and a fix-the-bug version.', lessons: games },
    { file: 'CODE-AI-AI-Sessions-Student-Booklet.pdf', name: 'AI Sessions', kicker: 'CODE AI Core Curriculum · Sessions 18–37',
      blurb: 'Twenty AI sessions: one project each (AI 19 and 20 are discussions), plus bonus game AI 21.', lessons: ai },
    { file: 'CODE-AI-Fundamental-Robotics-Student-Booklet.pdf', name: 'Fundamental Robotics', kicker: 'CODE AI Core Curriculum · Sessions 42–51',
      blurb: 'Arduino Uno blocks, a virtual board for home practice, and the Arduino C++ behind every program.', lessons: robotics, before: beforeYouStart(roboticsIndex) },
    { file: 'CODE-AI-Intermediate-Robotics-Student-Booklet.pdf', name: 'Intermediate Robotics', kicker: 'CODE AI Robotics Curriculum · 9 months, 36 weekly sessions',
      blurb: 'Ten real-world robots and your own invention, on an Arduino Uno. Every week: build it, then code it, in blocks first, then real Arduino C++.', lessons: adv, before: beforeYouStart(advIndex) },
  ];
}

// ---------- the booklet page ----------
const pageStyle = between(read('game2-catch-the-apple/index.html'), '<style>', '</style>')
  .replace(/url\(\/fonts\/nunito-latin\.woff2\)/, `url(${pathToFileURL(FONT).href})`);

function bookletHtml(course, pages) {
  const toc = course.lessons.map((l, i) => `<li><span class="t"><span class="k">${l.kicker}</span>${l.title}</span><span class="n">${pages ? pages[i] : '00'}</span></li>`).join('');
  const chunks = [
    `<div class="chunk cover"><div class="cov"><div class="kicker">${course.kicker}</div><h1>${course.name}</h1><p class="objective">${course.blurb}</p>
      <p class="sb">Student booklet</p></div>
      <p class="brand">CODE AI · BlockML Studio</p></div>`,
    `<div class="chunk"><main><section><h2>Contents</h2><ol class="toc">${toc}</ol></section>
      ${course.before || ''}
      <section><h2>How to use this booklet</h2><ul>${course.howTo || `<li>Your teacher will give you the project for each lesson; open it in BlockML Studio.</li>
      <li>Save your work with <b>File → Save to your computer</b>.</li><li>Try the challenges at the end of each lesson, and write down what you discovered.</li>`}</ul></section></main></div>`,
    ...course.lessons.map((l) => `<div class="chunk lesson" data-rel="${l.rel}">
      ${l.intro ? `<div class="intro">${l.intro}</div>` : ''}
      <header><div class="wrap">${l.header}</div></header><main>${l.main}</main></div>`),
  ];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${course.name} — student booklet</title><style>${pageStyle}
@page { size: A4; margin: 14mm 13mm 16mm;
  @bottom-left { content: "${course.name} · CODE AI"; font: 9px Nunito, sans-serif; color: #5b6b82; }
  @bottom-right { content: counter(page); font: 700 10px Nunito, sans-serif; color: #0b3d6d; } }
@page cover { margin: 0; @bottom-left { content: none; } @bottom-right { content: none; } }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { background: #fff; font-size: 13.5px; }
.chunk { break-before: page; }
.chunk:first-child { break-before: auto; }
main { padding: 12px 0 0; gap: 10px; max-width: none; }
header { border-radius: 12px; padding: 16px 20px; }
header .wrap { max-width: none; }
h1 { font-size: 25px; }
section { box-shadow: none; padding: 10px 16px; break-inside: auto; }
section.grid2, table tr, .say, li { break-inside: avoid; }
h2, h3 { break-after: avoid; }
pre { white-space: pre-wrap !important; overflow-wrap: anywhere; font-size: 11.5px !important; break-inside: auto; }
a { color: inherit; text-decoration: none; }
details > summary { list-style: none; cursor: default; margin: 8px 0 4px; }
details > summary::-webkit-details-marker { display: none; }
.intro { border: 2px solid var(--navy); border-radius: 12px; padding: 12px 16px; margin-bottom: 12px; }
.intro h2 { font-size: 21px; }
.cover { page: cover; height: 297mm; display: flex; flex-direction: column; justify-content: space-between;
  background: linear-gradient(150deg, #082c50, #0b3d6d 55%, #13528f); color: #fff; border-bottom: 14px solid var(--yellow); }
.cov { padding: 70mm 22mm 0; }
.cover h1 { font-size: 46px; margin: 10px 0 14px; }
.cover .kicker { font-size: 15px; }
.cover .objective { font-size: 17px; max-width: 140mm; }
.cover .sb { display: inline-block; margin-top: 28px; background: var(--yellow); color: var(--ink); font-weight: 800; padding: 6px 18px; border-radius: 999px; font-size: 16px; }
.cover .brand { padding: 0 22mm 14mm; font-weight: 800; letter-spacing: .05em; color: var(--yellow); }
.toc { list-style: none; padding: 0; margin: 0; }
.toc li { display: flex; align-items: baseline; gap: 8px; padding: 4px 0; border-bottom: 1px dotted var(--line); }
.toc .t { flex: 1; font-weight: 700; color: var(--ink); }
.toc .k { display: block; font-size: 11px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }
.toc .n { font-weight: 800; color: var(--navy); }
</style></head><body>${chunks.join('\n')}
<script>
// Only one chunk (page counting pass)?
const only = new URLSearchParams(location.search).get('only');
if (only !== null) document.querySelectorAll('.chunk').forEach((c, i) => { if (String(i) !== only) c.remove(); });
document.querySelectorAll('.chunk.lesson').forEach((c) => {
  // Teacher-only content.
  c.querySelectorAll('section').forEach((s) => { const h = s.querySelector('h2'); if (h && /^Common misconceptions/.test(h.textContent)) s.remove(); });
  c.querySelectorAll('p.small').forEach((p) => {
    if (p.querySelector('a[href*="/lessons/teacher"]') || /All lessons|All weeks|Robotics sessions/.test(p.textContent)) p.remove();
  });
  // On-screen-only bits: buttons, download links.
  c.querySelectorAll('.buttons').forEach((b) => b.remove());
  c.querySelectorAll('[data-screen-only]').forEach((e) => e.remove());
  c.querySelectorAll('p.small').forEach((p) => {
    const nodes = [...p.childNodes]; const i = nodes.findIndex((n) => n.nodeType === 3 && /download:/i.test(n.textContent));
    if (i < 0) return;
    nodes[i].textContent = nodes[i].textContent.split(/\\s*(Or download:|Download:)/i)[0];
    nodes.slice(i + 1).forEach((n) => n.remove());
    if (!p.textContent.trim()) p.remove();
  });
  c.querySelectorAll('details').forEach((d) => { d.open = true; });
  // "(button above)" points at a button that is not on paper.
  const walk = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) if (n.textContent.includes('(button above)')) n.textContent = n.textContent.replace(/\\(button above\\)/g, '(from your teacher)');
});
</script></body></html>`;
}

// ---------- Chrome over the DevTools protocol ----------
async function startChrome() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'booklet-chrome-'));
  const port = 9400 + Math.floor(Math.random() * 400);
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 100 && !target; i++) {
    await new Promise((r) => setTimeout(r, 150));
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); } catch {}
  }
  if (!target) throw new Error('Chrome did not start');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const waiting = new Map(); const events = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && waiting.has(m.id)) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.j(new Error(m.error.message)) : w.r(m.result); }
    else if (m.method) events.push(m);
  };
  const send = (method, params = {}) => new Promise((r, j) => { const n = ++id; waiting.set(n, { r, j }); ws.send(JSON.stringify({ id: n, method, params })); });
  await send('Page.enable');
  return {
    async pdf(url) {
      events.length = 0;
      await send('Page.navigate', { url });
      for (let i = 0; i < 300 && !events.some((e) => e.method === 'Page.loadEventFired'); i++) await new Promise((r) => setTimeout(r, 50));
      await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => 1)', awaitPromise: true });
      const { data } = await send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true });
      return Buffer.from(data, 'base64');
    },
    close() { ws.close(); proc.kill(); try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} },
  };
}

const pageCount = (pdf) => (pdf.toString('latin1').match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length;

// ---------- build ----------
fs.mkdirSync(OUT, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'booklets-'));
const chrome = await startChrome();
try {
  for (const course of courses().filter((c) => !process.env.ONLY || c.file.includes(process.env.ONLY))) {
    const file = path.join(tmp, course.file.replace('.pdf', '.html'));
    fs.writeFileSync(file, bookletHtml(course, null));
    const url = pathToFileURL(file).href;
    // Pass 1: count the pages of each chunk (cover, contents, lessons) for the contents page.
    const counts = [];
    for (let i = 0; i < course.lessons.length + 2; i++) counts.push(pageCount(await chrome.pdf(`${url}?only=${i}`)));
    const pages = []; let p = counts[0] + counts[1] + 1;
    course.lessons.forEach((_, i) => { pages.push(p); p += counts[i + 2]; });
    // Pass 2: the whole booklet with page numbers.
    fs.writeFileSync(file, bookletHtml(course, pages));
    const pdf = await chrome.pdf(url);
    const total = pageCount(pdf);
    if (total !== p - 1) throw new Error(`${course.name}: ${total} pages, expected ${p - 1} (contents page numbers would be wrong)`);
    fs.writeFileSync(path.join(OUT, course.file), pdf);
    console.log(`${course.file}: ${course.lessons.length} lessons, ${total} pages, ${(pdf.length / 1024).toFixed(0)} KB`);
  }
} finally {
  chrome.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
