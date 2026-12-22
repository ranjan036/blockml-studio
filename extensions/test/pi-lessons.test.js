// Stage 4A Raspberry Pi lessons, run in real CPython with pretend hardware (test/pi-run.mjs):
// every program does what its page says, and every fix-the-bug version shows its symptom.
// Needs Python with gpiozero, pyserial, flask, OpenCV, scikit-learn (pi/requirements-test.txt);
// set PI_PYTHON or make extensions/.venv-pi. Skipped (with a message) if that is missing.
import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ALL_PI_4A } from '../starters/pi-lessons-4a.mjs';
import { runPiProgram, PI_PYTHON, bugCode } from './pi-run.mjs';

const ready = spawnSync(PI_PYTHON, ['-c', 'import gpiozero, serial, flask, cv2, sklearn'], { encoding: 'utf8' }).status === 0;
if (!ready) console.warn(`Raspberry Pi lesson tests skipped: ${PI_PYTHON} lacks gpiozero / pyserial / flask / cv2 / sklearn (see pi/requirements-test.txt)`);

function check(result, run) {
  const text = `--- out ---\n${result.out}\n--- err ---\n${result.err}`;
  if (run.error) {
    expect(result.code, text).not.toBe(0);
    expect(result.err, text).toContain(run.error);
  } else {
    expect(result.code, text).toBe(0);
  }
  for (const re of run.expect || []) expect(result.out, `expected ${re}\n${text}`).toMatch(re);
  for (const re of run.notExpect || []) expect(result.out, `did not expect ${re}\n${text}`).not.toMatch(re);
  for (const re of run.errExpect || []) expect(result.err, `expected ${re} in the errors\n${text}`).toMatch(re);
  for (const [re, n] of run.counts || []) expect((result.out.match(re) || []).length, `${re} should appear ${n} times\n${text}`).toBe(n);
  for (const f of run.made || []) expect(fs.existsSync(path.join(result.dir, f)), `the program should make ${f}\n${text}`).toBe(true);
  if (run.check) run.check(result, text);
}

// run.files: data files put next to the program; run.made: files the program must make;
// run.counts: [[/re/g, n]] how often a line appears.
const runOf = (lesson, run) => ({ ...run, files: { ...(lesson.files || {}), ...(run.files || {}) }, photos: { ...(lesson.photos || {}), ...(run.photos || {}) } });

describe.skipIf(!ready).each(ALL_PI_4A.map((l) => [l.slug, l]))('%s', (slug, lesson) => {
  it('runs as its page says', async () => {
    for (const run of lesson.runs) check(await runPiProgram(lesson.code, runOf(lesson, run)), run);
    for (const p of lesson.extraPrograms || []) {
      for (const run of p.runs) check(await runPiProgram(p.code, runOf({ files: lesson.files }, run)), run); // not the lesson's photos
    }
  }, 180000);

  if (lesson.bug) {
    it('the fix-the-bug version shows its symptom', async () => {
      check(await runPiProgram(bugCode(lesson), runOf(lesson, lesson.bug.run)), lesson.bug.run);
    }, 120000);
  }
});
