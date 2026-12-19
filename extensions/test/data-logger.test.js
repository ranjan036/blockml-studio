// Data logger: "log (value) as [name]" makes a table (CSV) for the Python Lab.
import { describe, it, expect } from 'vitest';
import zlib from 'node:zlib';
import { BoardModel, labLink } from '../src/runtime/arduino/board.js';
import { generate } from '../src/runtime/arduino/cpp.js';
import { compile } from '../src/runtime/arduino/bytecode.js';
import { program } from './sim/blocks.mjs';

describe('the data log', () => {
  it('one row per moment: a name seen again starts a new row, time_s first', () => {
    const m = new BoardModel();
    m.logValue('light', 600, 1000);
    m.logValue('temp', 450, 1005);
    m.logValue('light', 580, 2010);
    m.logValue('temp', 452, 2012);
    m.logValue('light', 20, 3000);
    expect(m.log.columns).toEqual(['light', 'temp']);
    expect(m.logCsv()).toBe('time_s,light,temp\n0,600,450\n1.01,580,452\n2,20,\n');
  });

  it('text values are quoted when they need it; odd names are cleaned', () => {
    const m = new BoardModel();
    m.logValue('note, 1', 'dark, "very"', 0);
    m.logValue('time_s', 5, 0);
    expect(m.logCsv()).toBe('time_s,note  1,time\n0,"dark, ""very""",5\n');
  });

  it('clear starts again (and the clock)', () => {
    const m = new BoardModel();
    m.logValue('light', 1, 500);
    m.clearLog();
    m.logValue('light', 2, 9000);
    expect(m.logCsv()).toBe('time_s,light\n0,2\n');
  });

  it('a Python Lab link carries the CSV and a program that draws every column', async () => {
    const m = new BoardModel();
    m.logValue('light', 600, 0);
    m.logValue('soil', 300, 0);
    const url = await labLink(m.logCsv(), m.log.columns, 'http://lab.test/python.html');
    expect(url.startsWith('http://lab.test/python.html#lab=')).toBe(true);
    const lab = JSON.parse(zlib.inflateRawSync(Buffer.from(url.split('#lab=')[1], 'base64url')).toString());
    expect(lab.files['sensor-log.csv']).toBe('time_s,light,soil\n0,600,300\n');
    expect(lab.code).toContain('pd.read_csv("sensor-log.csv")');
    expect(lab.code).toContain('y=["light", "soil"]');
  });
});

describe('data logger blocks on the board', () => {
  const blocks = () => program((b) => [b.setup('A0', 'light sensor (LDR)'), b.clearLog(), b.forever([b.log(b.aread('A0'), 'light'), b.wait(1)])]);

  it('C++: the value goes to the Serial Monitor (the table is kept by the computer)', () => {
    const { code, unsupported } = generate(blocks());
    expect(code).toContain('Serial.print("light="); Serial.println(analogRead(LDR));');
    expect(code).toContain('Serial.begin(9600);');
    expect(unsupported).toEqual([]);
  });

  it('Save to board says the log needs the computer', () => {
    const r = compile(blocks());
    expect(r.ok).toBe(false);
    expect(r.problems.join(' ')).toMatch(/log … as … \(data logger\)" needs the computer/);
  });
});
