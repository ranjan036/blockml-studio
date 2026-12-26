// The teacher answers: not on the lesson pages, only from /api/teacher with the password.
import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const handler = require('../../api/teacher.js');

const call = (method, body) => new Promise((resolve) => {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { resolve({ status: this.statusCode, headers: this.headers, body: JSON.parse(b) }); } };
  handler({ method, body }, res);
});

describe('teacher answers', () => {
  afterEach(() => { delete process.env.TEACHER_PASSWORD; delete process.env.TEACHER_DATA_KEY; });

  it('says so when no password is set up', async () => {
    expect((await call('POST', { password: 'x' })).status).toBe(503);
  });

  it('refuses a wrong password and GET', async () => {
    process.env.TEACHER_PASSWORD = 'right horse';
    const r = await call('POST', { password: 'wrong' });
    expect(r.status).toBe(401);
    expect(JSON.stringify(r.body)).not.toContain('answer');
    expect((await call('GET')).status).toBe(405);
  });

  it('gives every fix-the-bug answer for the right password, never cached', async () => {
    process.env.TEACHER_PASSWORD = 'right horse';
    const r = await call('POST', JSON.stringify({ password: 'right horse' }));
    expect(r.status).toBe(200);
    expect(r.headers['Cache-Control']).toBe('no-store');
    expect(r.body.groups.map((g) => g.items.length)).toEqual([48, 8, 8, 14, 12, 4, 4, 28, 28, 22, 20]);
    expect(r.body.notes.join(' ')).toMatch(/TEACHER_DATA_KEY is not set up/); // no key here: the reference code stays locked
    expect(r.body.groups[2].items[0]).toMatchObject({ slug: 'r1-led-blink', url: '/lessons/robotics/r1-led-blink/' });
  });

  it('the Intermediate Robotics reference code is encrypted: not readable in the repository', () => {
    const sealed = fs.readFileSync(new URL('../../api/_teacher/advanced.enc', import.meta.url), 'utf8');
    for (const word of ['void setup', 'digitalWrite', 'Teaching Tips', 'readDistanceCM', 'pinMode']) expect(sealed).not.toContain(word);
    expect(JSON.parse(sealed)).toMatchObject({ v: 1 });
  });

  it('a wrong data key does not unlock it', async () => {
    process.env.TEACHER_PASSWORD = 'right horse';
    process.env.TEACHER_DATA_KEY = Buffer.alloc(32, 7).toString('base64');
    const r = await call('POST', { password: 'right horse' });
    expect(r.status).toBe(200);
    expect(r.body.groups).toHaveLength(11);
    expect(r.body.notes.join(' ')).toMatch(/does not match/);
  });

  const localKey = new URL('../../.teacher-data-key', import.meta.url);
  it.runIf(fs.existsSync(localKey))('the right data key unlocks every project\'s notes and reference code', async () => {
    process.env.TEACHER_PASSWORD = 'right horse';
    process.env.TEACHER_DATA_KEY = fs.readFileSync(localKey, 'utf8').trim();
    const r = await call('POST', { password: 'right horse' });
    const adv = r.body.groups.find((g) => /Intermediate Robotics/.test(g.name));
    expect(adv.name).toMatch(/Intermediate Robotics/);
    expect(adv.items).toHaveLength(12); // Bridge Module + Projects 1-11
    expect(adv.items.flatMap((i) => i.code).length).toBe(12);
    expect(adv.items[0].code[0].code).toContain('void loop()');
    expect(r.body.notes).toEqual([]);
  });

  it('the copy in gui/api is the same', () => {
    const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(read('../../gui/api/teacher.js')).toBe(read('../../api/teacher.js'));
    for (const g of ['class-5.json', 'games.json', 'robotics.json', 'stage-1a.json', 'stage-1b.json', 'stage-2a.json', 'stage-2b.json', 'stage-3a.json', 'stage-3b.json', 'stage-4a.json', 'stage-4b.json', 'advanced.enc']) expect(read(`../../gui/api/_teacher/${g}`)).toBe(read(`../../api/_teacher/${g}`));
  });

  it('no published lesson page contains an answer', () => {
    const dir = new URL('../../gui/static/lessons/', import.meta.url);
    if (!fs.existsSync(dir)) return;
    const answers = ['class-5', 'games', 'robotics', 'stage-1a', 'stage-1b', 'stage-2a', 'stage-2b', 'stage-3a', 'stage-3b', 'stage-4a', 'stage-4b'].flatMap((g) => require(`../../api/_teacher/${g}.json`).items.map((i) => i.answer));
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []));
    const pages = walk(dir.pathname.replace(/^\/([A-Z]:)/, '$1'));
    expect(pages.length).toBeGreaterThan(20);
    for (const p of pages) {
      const html = fs.readFileSync(p, 'utf8');
      expect(html).not.toContain('Answer (for teachers)');
      for (const a of answers) expect(html.includes(a), `${p} shows an answer`).toBe(false);
    }
  });
});
