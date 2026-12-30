// Stage 4A and 3B Python lessons, run in real Python (Pyodide): every program does what its page
// says, the output printed on the page is the real output, and every fix-the-bug version
// shows the symptom its page describes.
import { describe, it, expect, beforeAll } from 'vitest';
import { ALL_PYTHON } from '../starters/python-lessons.mjs';
import { ALL_PYTHON_4B } from '../starters/python-lessons-4b.mjs';
import { DEEPER_4A, DEEPER_4B } from '../starters/python-lessons-deeper.mjs';
import { python, runLesson } from './python-run.mjs';

export const bugCode = (lesson) => {
  const [right, wrong] = lesson.bug.change;
  if (lesson.code.split(right).length !== 2) throw new Error(`${lesson.slug}: the bug's "right" text must appear exactly once`);
  return lesson.code.replace(right, wrong);
};

function checkRun(result, run) {
  const text = result.out + (result.error ? `${result.error.type}: ${result.error.message}` : '');
  if (run.error) expect(result.error?.type, text).toBe(run.error);
  else expect(result.error, text).toBeNull();
  for (const re of run.expect || []) expect(result.out, `expected ${re}`).toMatch(re);
  for (const re of run.notExpect || []) expect(result.out, `did not expect ${re}`).not.toMatch(re);
  if (run.charts !== undefined) expect(result.charts).toBe(run.charts);
}

beforeAll(async () => { await python(); }, 240000);

describe.each([...ALL_PYTHON, ...ALL_PYTHON_4B, ...DEEPER_4A, ...DEEPER_4B].map((l) => [l.slug, l]))('%s', (slug, lesson) => {
  it('runs as its page says', async () => {
    for (const [i, run] of lesson.runs.entries()) {
      const result = await runLesson(lesson.code, { ...run, files: run.fresh === false ? {} : lesson.files });
      checkRun(result, run);
      if (lesson.output && i === (lesson.outputRun || 0)) expect(result.out).toBe(lesson.output);
    }
  }, 60000);

  if (lesson.bug) {
    it('the fix-the-bug version shows its symptom', async () => {
      const result = await runLesson(bugCode(lesson), { ...lesson.bug.run, files: lesson.files });
      checkRun(result, lesson.bug.run);
    }, 60000);
  }
});
