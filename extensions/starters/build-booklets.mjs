// Builds one printable STUDENT booklet (PDF) per course from the lesson pages:
//   Games (Sessions 2-17), AI sessions (18-37), Fundamental Robotics (42-51),
//   Intermediate Robotics (Bridge + Weeks 1-36).
// Teacher-only parts are left out: "Common misconceptions" tables, links to the
// teacher page, and the buttons/downloads that only work on screen.
//
// Run from extensions/:  node starters/build-booklets.mjs [outDir]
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
const SITE = 'studio.blockml.codeai.ltd';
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

  return [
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
      <p class="sb">Student booklet</p><p class="site">Projects and lessons online: <b>${SITE}/lessons</b></p></div>
      <p class="brand">CODE AI · BlockML Studio</p></div>`,
    `<div class="chunk"><main><section><h2>Contents</h2><ol class="toc">${toc}</ol></section>
      ${course.before || ''}
      <section><h2>How to use this booklet</h2><ul><li>Every lesson has its projects online: type the address shown in the lesson into Chrome, then open the project in BlockML Studio.</li>
      <li>Save your work with <b>File → Save to your computer</b>.</li><li>Try the challenges at the end of each lesson, and write down what you discovered.</li></ul></section></main></div>`,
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
pre { white-space: pre-wrap; font-size: 11.5px !important; break-inside: auto; }
a { color: inherit; text-decoration: none; }
details > summary { list-style: none; cursor: default; margin: 8px 0 4px; }
details > summary::-webkit-details-marker { display: none; }
.online { background: #e8f0fc; border-radius: 10px; padding: 8px 12px; margin: 6px 0 0; }
.intro { border: 2px solid var(--navy); border-radius: 12px; padding: 12px 16px; margin-bottom: 12px; }
.intro h2 { font-size: 21px; }
.cover { page: cover; height: 297mm; display: flex; flex-direction: column; justify-content: space-between;
  background: linear-gradient(150deg, #082c50, #0b3d6d 55%, #13528f); color: #fff; border-bottom: 14px solid var(--yellow); }
.cov { padding: 70mm 22mm 0; }
.cover h1 { font-size: 46px; margin: 10px 0 14px; }
.cover .kicker { font-size: 15px; }
.cover .objective { font-size: 17px; max-width: 140mm; }
.cover .sb { display: inline-block; margin-top: 28px; background: var(--yellow); color: var(--ink); font-weight: 800; padding: 6px 18px; border-radius: 999px; font-size: 16px; }
.cover .site { margin-top: 40px; color: rgba(255,255,255,.85); }
.cover .brand { padding: 0 22mm 14mm; font-weight: 800; letter-spacing: .05em; color: var(--yellow); }
.toc { list-style: none; padding: 0; margin: 0; }
.toc li { display: flex; align-items: baseline; gap: 8px; padding: 4px 0; border-bottom: 1px dotted var(--line); }
.toc .t { flex: 1; font-weight: 700; color: var(--ink); }
.toc .k { display: block; font-size: 11px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }
.toc .n { font-weight: 800; color: var(--navy); }
</style></head><body>${chunks.join('\n')}
<script>
const SITE = ${JSON.stringify(SITE)};
// Only one chunk (page counting pass)?
const only = new URLSearchParams(location.search).get('only');
if (only !== null) document.querySelectorAll('.chunk').forEach((c, i) => { if (String(i) !== only) c.remove(); });
document.querySelectorAll('.chunk.lesson').forEach((c) => {
  const url = SITE + '/lessons/' + c.dataset.rel + '/';
  // Teacher-only content.
  c.querySelectorAll('section').forEach((s) => { const h = s.querySelector('h2'); if (h && /^Common misconceptions/.test(h.textContent)) s.remove(); });
  c.querySelectorAll('p.small').forEach((p) => {
    if (p.querySelector('a[href*="/lessons/teacher"]') || /All lessons|All weeks|Robotics sessions/.test(p.textContent)) p.remove();
  });
  // On-screen-only bits: buttons, download links. Say where to find the projects instead.
  let first = null;
  c.querySelectorAll('.buttons').forEach((b) => { first = first || b.parentNode; b.remove(); });
  c.querySelectorAll('p.small').forEach((p) => {
    const nodes = [...p.childNodes]; const i = nodes.findIndex((n) => n.nodeType === 3 && /download:/i.test(n.textContent));
    if (i < 0) return;
    nodes[i].textContent = nodes[i].textContent.split(/\\s*(Or download:|Download:)/i)[0];
    nodes.slice(i + 1).forEach((n) => n.remove());
    if (!p.textContent.trim()) p.remove();
  });
  const online = document.createElement('p'); online.className = 'online';
  online.innerHTML = '🌐 Open this lesson and its projects online: <b>' + url + '</b>';
  if (first) first.querySelector('h2').after(online); else c.querySelector('main').prepend(online);
  c.querySelectorAll('details').forEach((d) => { d.open = true; });
  // "(button above)" points at a button that is not on paper.
  const walk = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) if (n.textContent.includes('(button above)')) n.textContent = n.textContent.replace(/\\(button above\\)/g, '(on the lesson page online)');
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
  for (const course of courses()) {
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
