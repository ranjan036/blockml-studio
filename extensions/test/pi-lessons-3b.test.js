// Stage 3B Raspberry Pi lessons (the autonomous car), run in real CPython: most drive the virtual
// car (pi/codeai/sim.py) with the real toolkit; people-first uses the simulated Uno and photos.
// Every program does what its page says, and every fix-the-bug version shows its symptom.
import { describe, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { ALL_PI_3B } from '../starters/pi-lessons-3b.mjs';
import { ALL_ROBOTICS_3B } from '../starters/pi-lessons-3b-robotics.mjs';
import { runPiProgram, PI_PYTHON, bugCode } from './pi-run.mjs';
import { check, runOf } from './pi-check.mjs';

const ready = spawnSync(PI_PYTHON, ['-c', 'import gpiozero, serial, flask, cv2, sklearn'], { encoding: 'utf8' }).status === 0;
const run4b = (lesson, run) => ({ timeout: 170000, ...runOf(lesson, run) });

describe.skipIf(!ready).each([...ALL_PI_3B, ...ALL_ROBOTICS_3B].map((l) => [l.slug, l]))('%s', (slug, lesson) => {
  it('runs as its page says', async () => {
    for (const run of lesson.runs) check(await runPiProgram(lesson.code, run4b(lesson, run)), run);
    for (const p of lesson.extraPrograms || []) {
      for (const run of p.runs) check(await runPiProgram(p.code, run4b({ files: lesson.files }, run)), run);
    }
  }, 700000);

  if (lesson.bug) {
    it('the fix-the-bug version shows its symptom', async () => {
      check(await runPiProgram(bugCode(lesson), run4b(lesson, lesson.bug.run)), lesson.bug.run);
    }, 200000);
  }
});
