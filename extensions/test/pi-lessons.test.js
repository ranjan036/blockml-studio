// Stage 3A Raspberry Pi lessons, run in real CPython with pretend hardware (test/pi-run.mjs)
// (Stage 3B: pi-lessons-3b.test.js):
// every program does what its page says, and every fix-the-bug version shows its symptom.
// Needs Python with gpiozero, pyserial, flask, OpenCV, scikit-learn (pi/requirements-test.txt);
// set PI_PYTHON or make extensions/.venv-pi. Skipped (with a message) if that is missing.
import { describe, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { ALL_PI_3A } from '../starters/pi-lessons-3a.mjs';
import { runPiProgram, PI_PYTHON, bugCode } from './pi-run.mjs';
import { check, runOf } from './pi-check.mjs';

const ready = spawnSync(PI_PYTHON, ['-c', 'import gpiozero, serial, flask, cv2, sklearn'], { encoding: 'utf8' }).status === 0;
if (!ready) console.warn(`Raspberry Pi lesson tests skipped: ${PI_PYTHON} lacks gpiozero / pyserial / flask / cv2 / sklearn (see pi/requirements-test.txt)`);

describe.skipIf(!ready).each(ALL_PI_3A.map((l) => [l.slug, l]))('%s', (slug, lesson) => {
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
