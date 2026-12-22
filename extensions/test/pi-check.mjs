// Checks shared by the Raspberry Pi lesson tests (Stages 4A and 4B).
import { expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

export function check(result, run) {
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
export const runOf = (lesson, run) => ({ ...run, files: { ...(lesson.files || {}), ...(run.files || {}) }, photos: { ...(lesson.photos || {}), ...(run.photos || {}) } });
