// Stage 3A pages (made by starters/build-stage3a.mjs): every lesson page offers its program to
// download and copy, the downloads are exactly the programs the lesson tests run (and the 🐞
// versions), links work, and the stage index adds up to its classes.
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { MODULES_3A, lessonsOf } from '../starters/level3-plan.mjs';
const ALL_PI_3A = lessonsOf(MODULES_3A);
import { bugCode } from './pi-run.mjs';

const OUT = path.resolve('..', 'gui', 'static', 'lessons', 'stage-3a');
const read = (...p) => fs.readFileSync(path.join(OUT, ...p), 'utf8');
const unescape = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

beforeAll(() => {
  const r = spawnSync('node', ['starters/build-stage3a.mjs'], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr || r.stdout);
}, 120000);

describe('Stage 3A pages', () => {
  it('the index lists every lesson in order, 20 classes in all', () => {
    const html = read('index.html');
    const hrefs = [...html.matchAll(/<h2><a href="([^"]+)\/"/g)].map((m) => m[1]);
    expect(hrefs).toEqual(ALL_PI_3A.map((l) => l.slug));
    expect(html).toMatch(/Stage 3A · Class 1 · Module 1: From blocks to Python on the Pi/);
    expect(html).toMatch(/Stage 3A · Classes 19–20 · Module 5: Capstone: your smart device/);
    expect(html).toContain('curl -sSL https://studio.blockml.codeai.ltd/pi/setup.sh | bash');
  });

  it.each(ALL_PI_3A.map((l) => [l.slug, l]))('%s: the page, its downloads and links', (slug, l) => {
    const html = read(slug, 'index.html');
    expect(html).not.toMatch(/undefined|\[object Object\]|NaN/);
    expect(html.split('<section').length).toBe(html.split('</section>').length);
    const [, file] = html.match(/<a class="btn ai" href="([^"]+\.py)" download="\1">/) || [];
    expect(file, 'a download button for the program').toBeTruthy();
    expect(read(slug, file)).toBe(l.code);
    expect(unescape(html.match(/<pre id="program"[^>]*>([\s\S]*?)<\/pre>/)[1])).toBe(l.code.trimEnd());
    expect(html).toContain('data-copy="program"');
    if (l.bug) {
      const [, bugFile] = html.match(/<a class="btn light" href="([^"]+_bug\.py)" download/) || [];
      expect(read(slug, bugFile)).toBe(bugCode(l));
      expect(html).toContain(`/lessons/teacher/#${slug}`);
      expect(html).not.toContain(l.bug.answer); // answers only on the teacher page
    }
    for (const p of l.extraPrograms || []) expect(read(slug, p.file)).toBe(p.code);
    for (const [, href] of html.matchAll(/href="([^"#]+)"/g)) {
      if (/^(https?:|\/)/.test(href)) continue;
      expect(fs.existsSync(path.join(OUT, slug, href)), `${slug}: link ${href}`).toBe(true);
    }
  });
});
