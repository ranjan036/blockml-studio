// "Save to board": turns the "when green flag clicked" script into a small program the
// CODE AI firmware (version 3) keeps in the Uno's EEPROM and runs by itself whenever the
// board has power, without the computer. The firmware's interpreter is in
// firmware/codeai-board (vmStep); keep OP below in step with its enum.
//
// The program is a stack machine: values are numbers (floats), text only exists in
// "Serial print". Studio checks the blocks first and refuses, with the reasons, the ones a
// board alone cannot do (keys, sprites, AI…).
import { pinNumber, isInputPart, SOIL_DRY, SOIL_WET } from './cpp.js';

const EXT = 'blockmlArduino_';

export const OP = Object.fromEntries([
  'END', 'PUSHB', 'PUSHW', 'PUSHF', 'LOADV', 'STOREV', 'CHANGEV', 'ARG',
  'ADD', 'SUB', 'MUL', 'DIV', 'MOD', 'LT', 'GT', 'EQ', 'AND', 'OR', 'NOT',
  'ROUND', 'MATHOP', 'RANDOM', 'JMP', 'JZ', 'REPEAT', 'WAIT', 'CALL', 'RET',
  'STOPALL', 'POP', 'PINMODE', 'DWRITE', 'AWRITE', 'SERVO', 'TONE', 'DREAD',
  'AREAD', 'DIST', 'MILLIS', 'MAP', 'CONSTRAIN', 'PRINTN', 'PRINTS', 'PRINTNL',
  'LADD', 'LCLEAR', 'LDEL', 'LINS', 'LREP', 'LITEM', 'LLEN', 'LHAS', 'LFIND',
  'PRINTB', 'DHT',
].map((name, i) => [name, i]));

export const HEADER = 10;
export const EEPROM_SIZE = 1024;
export const MAX_CODE = EEPROM_SIZE - HEADER;
export const MAX_VARS = 40;
export const MAX_LISTS = 4;
export const LIST_SIZE = 20;

const MATHOPS = ['abs', 'floor', 'ceiling', 'sqrt', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'ln', 'log', 'e ^', '10 ^'];

// Blocks that only change the stage: the board skips them (a note, not a problem).
const STAGE_ONLY = /^(looks_|motion_|sound_|pen_|music_|videoSensing_|text2speech_)|^(data_showvariable|data_hidevariable|data_showlist|data_hidelist|event_broadcast|event_broadcastandwait|blockmlArduino_stopAll)$/;
const STAGE_WAITS = { looks_sayforsecs: 'SECS', looks_thinkforsecs: 'SECS', motion_glidesecstoxy: 'SECS', motion_glideto: 'SECS' };

const NAMES = {
  sensing_keypressed: 'key pressed?', sensing_askandwait: 'ask and wait', sensing_answer: 'answer',
  sensing_mousedown: 'mouse down?', sensing_mousex: 'mouse x', sensing_mousey: 'mouse y',
  sensing_touchingobject: 'touching?', sensing_touchingcolor: 'touching color?', sensing_coloristouchingcolor: 'color is touching?',
  sensing_distanceto: 'distance to', sensing_timer: 'timer', sensing_resettimer: 'reset timer', sensing_loudness: 'loudness',
  sensing_current: 'current year/month/…', sensing_dayssince2000: 'days since 2000', sensing_username: 'username', sensing_of: '… of sprite',
  motion_xposition: 'x position', motion_yposition: 'y position', motion_direction: 'direction',
  looks_size: 'size', looks_costumenumbername: 'costume number', looks_backdropnumbername: 'backdrop number', sound_volume: 'volume',
  operator_join: 'join', operator_letter_of: 'letter of', operator_length: 'length of', operator_contains: 'contains?',
  data_listcontents: 'a whole list as a value', control_create_clone_of: 'create clone', control_delete_this_clone: 'delete this clone',
  control_start_as_clone: 'when I start as a clone', blockmlArduino_logValue: 'log … as … (data logger)',
  blockmlArduino_clearLog: 'clear the data log', blockmlArduino_logRows: 'rows in data log', event_whenkeypressed: 'when key pressed', event_whenthisspriteclicked: 'when this sprite clicked',
};
export function blockLabel(opcode) {
  if (NAMES[opcode]) return NAMES[opcode];
  const m = /^([a-zA-Z0-9]+)_(.*)$/.exec(opcode);
  if (m && /^blockml/.test(m[1]) && m[1] !== 'blockmlArduino') return `${m[1].replace(/^blockml/, '')} blocks (they need the computer)`;
  return (m ? m[2] : opcode).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ');
}

const isNumberText = (s) => /^\s*-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?\s*$/i.test(String(s));
const BOOLEAN_OPS = new Set(['operator_lt', 'operator_gt', 'operator_equals', 'operator_and', 'operator_or', 'operator_not',
  'data_listcontainsitem', EXT + 'connected', EXT + 'soilIs']);

/** CRC-16/CCITT (0xFFFF start), as crc16() in the firmware. */
export function crc16(bytes) {
  let crc = 0xffff;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let b = 0; b < 8; b++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc;
}

/**
 * Compiles a sprite's blocks (the VM's shape, like cpp.js generate()).
 * `variables`: id → {name, type, value} (the stage's and the sprite's).
 * Returns {ok, image (header + code), size, problems: [text], notes: [text]}.
 */
export function compile(blocks, { variables = {} } = {}) {
  const get = (id) => (id ? blocks[id] : null);
  const problems = [];
  const notes = [];
  let firmware = 3; // the firmware the program needs (5 for the DHT11)
  const problem = (text) => { if (!problems.includes(text)) problems.push(text); };
  const note = (text) => { if (!notes.includes(text)) notes.push(text); };

  const usesArduino = (b, seen = new Set()) => {
    for (; b && !seen.has(b); b = get(b.next)) {
      seen.add(b);
      if (b.opcode.startsWith(EXT)) return true;
      for (const input of Object.values(b.inputs || {})) if (input.block && usesArduino(get(input.block), seen)) return true;
    }
    return false;
  };
  const tops = Object.values(blocks).filter((b) => b.topLevel && !b.shadow);
  const flags = tops.filter((b) => b.opcode === 'event_whenflagclicked');
  const mains = flags.filter((t) => usesArduino(t));
  if (!mains.length) problem('Start your program with "when green flag clicked" and put Arduino blocks under it.');
  if (mains.length > 1) problem(`There are ${mains.length} "when green flag clicked" scripts with Arduino blocks. An Arduino runs one program: put them together in one script.`);
  for (const t of tops) {
    if (t.opcode === 'event_whenflagclicked' || t.opcode === 'procedures_definition') continue;
    if (usesArduino(t)) note(`The "${blockLabel(t.opcode)}" script stays in Studio: on the board only the green flag script runs.`);
  }
  const main = mains[0];

  // My Blocks, by the text of the block.
  const definitions = new Map();
  for (const b of tops) {
    if (b.opcode !== 'procedures_definition') continue;
    const proto = get(b.inputs?.custom_block?.block);
    if (proto && proto.mutation) definitions.set(proto.mutation.proccode, { def: b, proto });
  }
  const parseList = (v) => (Array.isArray(v) ? v : (() => { try { return JSON.parse(v || '[]'); } catch { return []; } })());

  const code = [];
  const emit = (...bytes) => { for (const x of bytes) code.push(x & 0xff); };
  const emit16 = (v) => emit(v & 0xff, (v >> 8) & 0xff);
  const here = () => code.length;
  const patch16 = (at, v) => { code[at] = v & 0xff; code[at + 1] = (v >> 8) & 0xff; };
  const jump = (op) => { emit(op); const at = here(); emit16(0); return at; };

  function pushNumber(n) {
    if (!Number.isFinite(n)) n = 0;
    if (Number.isInteger(n) && n >= -128 && n <= 127) emit(OP.PUSHB, n);
    else if (Number.isInteger(n) && n >= -32768 && n <= 32767) { emit(OP.PUSHW); emit16(n); }
    else {
      const f = new Uint8Array(new Float32Array([n]).buffer);
      emit(OP.PUSHF, ...f);
    }
  }

  // Variables and lists get numbers on the board.
  const varIndex = new Map();
  const listIndex = new Map();
  const varSlot = (field) => {
    const id = field.id || field.value;
    if (!varIndex.has(id)) {
      if (varIndex.size >= MAX_VARS) problem(`Too many variables: the board has room for ${MAX_VARS}.`);
      varIndex.set(id, varIndex.size);
    }
    return varIndex.get(id) % MAX_VARS;
  };
  const listSlot = (field) => {
    const id = field.id || field.value;
    if (!listIndex.has(id)) {
      if (listIndex.size >= MAX_LISTS) problem(`Too many lists: the board has room for ${MAX_LISTS} lists (of up to ${LIST_SIZE} numbers each).`);
      listIndex.set(id, listIndex.size);
    }
    return listIndex.get(id) % MAX_LISTS;
  };

  let params = null; // inside a My Block: argument name → position

  /** A constant input (a menu or a typed value), or null when a reporter is in it. */
  function constant(b, name) {
    const inp = b.inputs?.[name];
    const blk = inp ? get(inp.block) : null;
    if (!blk) return '';
    if (blk.shadow || /^(math_|text$)/.test(blk.opcode) || blk.opcode.includes('_menu_')) {
      const f = blk.fields && Object.values(blk.fields)[0];
      return f ? String(f.value) : '';
    }
    return null;
  }

  function value(b, name) { expr(get(b.inputs?.[name]?.block)); }

  function expr(b) {
    if (!b) { pushNumber(0); return; }
    const f = (n) => b.fields?.[n]?.value;
    const lit = (v) => {
      const s = String(v ?? '');
      if (s.trim() === '') pushNumber(0);
      else if (isNumberText(s)) pushNumber(Number(s));
      else if (/^(HIGH|ON|true)$/i.test(s.trim())) pushNumber(1);
      else if (/^(LOW|OFF|false)$/i.test(s.trim())) pushNumber(0);
      else { problem(`The text "${s}" can only be used in "Serial print": on the board, values are numbers.`); pushNumber(0); }
    };
    const two = (x, y, op) => { value(b, x); value(b, y); emit(op); };
    switch (b.opcode) {
      case 'math_number': case 'math_whole_number': case 'math_positive_number':
      case 'math_integer': case 'math_angle':
        return lit(f('NUM'));
      case 'text': return lit(f('TEXT'));
      case 'data_variable': emit(OP.LOADV, varSlot(b.fields.VARIABLE)); return;
      case 'argument_reporter_string_number': case 'argument_reporter_boolean': {
        const i = params ? params.get(f('VALUE')) : undefined;
        if (i === undefined) { problem(`"${f('VALUE')}" is used outside its My Block.`); pushNumber(0); return; }
        emit(OP.ARG, i);
        return;
      }
      case 'operator_add': return two('NUM1', 'NUM2', OP.ADD);
      case 'operator_subtract': return two('NUM1', 'NUM2', OP.SUB);
      case 'operator_multiply': return two('NUM1', 'NUM2', OP.MUL);
      case 'operator_divide': return two('NUM1', 'NUM2', OP.DIV);
      case 'operator_mod': return two('NUM1', 'NUM2', OP.MOD);
      case 'operator_lt': return two('OPERAND1', 'OPERAND2', OP.LT);
      case 'operator_gt': return two('OPERAND1', 'OPERAND2', OP.GT);
      case 'operator_equals': return two('OPERAND1', 'OPERAND2', OP.EQ);
      case 'operator_and': return two('OPERAND1', 'OPERAND2', OP.AND);
      case 'operator_or': return two('OPERAND1', 'OPERAND2', OP.OR);
      case 'operator_not': value(b, 'OPERAND'); emit(OP.NOT); return;
      case 'operator_round': value(b, 'NUM'); emit(OP.ROUND); return;
      case 'operator_random': return two('FROM', 'TO', OP.RANDOM);
      case 'operator_mathop': {
        const k = MATHOPS.indexOf(f('OPERATOR'));
        value(b, 'NUM');
        if (k < 0) { problem(`"${f('OPERATOR')} of" is not on the board.`); return; }
        emit(OP.MATHOP, k);
        return;
      }
      case 'data_itemoflist': { const l = listSlot(b.fields.LIST); listPosition(b, l); emit(OP.LITEM, l); return; }
      case 'data_lengthoflist': emit(OP.LLEN, listSlot(b.fields.LIST)); return;
      case 'data_listcontainsitem': { const l = listSlot(b.fields.LIST); value(b, 'ITEM'); emit(OP.LHAS, l); return; }
      case 'data_itemnumoflist': { const l = listSlot(b.fields.LIST); value(b, 'ITEM'); emit(OP.LFIND, l); return; }
      case EXT + 'digitalRead': pin(b, 'PIN'); emit(OP.DREAD); return;
      case EXT + 'analogRead': pin(b, 'PIN'); emit(OP.AREAD); return;
      case EXT + 'distance': pin(b, 'TRIG'); pin(b, 'ECHO'); emit(OP.DIST); return;
      case EXT + 'dht': pin(b, 'PIN'); pushNumber(/^h/i.test(b.fields?.WHAT?.value || '') ? 1 : 0); emit(OP.DHT); firmware = Math.max(firmware, 5); return;
      case EXT + 'soilIs': pin(b, 'PIN'); emit(OP.DREAD); if (b.fields?.STATE?.value === 'wet') emit(OP.NOT); return;
      case EXT + 'soilPercent':
        pin(b, 'PIN'); emit(OP.AREAD);
        for (const n of [SOIL_DRY, SOIL_WET, 0, 100]) pushNumber(n);
        emit(OP.MAP); pushNumber(0); pushNumber(100); emit(OP.CONSTRAIN);
        return;
      case EXT + 'millis': emit(OP.MILLIS); return;
      case EXT + 'map': for (const k of ['VALUE', 'FROMLOW', 'FROMHIGH', 'TOLOW', 'TOHIGH']) value(b, k); emit(OP.MAP); return;
      case EXT + 'constrain': value(b, 'VALUE'); value(b, 'LOW'); value(b, 'HIGH'); emit(OP.CONSTRAIN); return;
      case EXT + 'connected': pushNumber(1); return; // the program runs on the real board
      default:
        if (b.opcode.includes('_menu_') && b.fields) return lit(Object.values(b.fields)[0].value);
        problem(`"${blockLabel(b.opcode)}" needs the computer, so it can't be saved to the board.`);
        pushNumber(0);
    }
  }

  // A list position: a number, or "last" / "random".
  function listPosition(b, l) {
    const c = constant(b, 'INDEX');
    if (c !== null && /^last$/i.test(c.trim())) { emit(OP.LLEN, l); return; }
    if (c !== null && /^(random|any)$/i.test(c.trim())) { pushNumber(1); emit(OP.LLEN, l); emit(OP.RANDOM); return; }
    value(b, 'INDEX');
  }

  function pin(b, name) {
    const c = constant(b, name);
    if (c === null) { value(b, name); return; }
    const n = pinNumber(c);
    if (Number.isNaN(n)) { problem(`"${c}" is not a pin.`); pushNumber(0); return; }
    pushNumber(n);
  }

  // "Serial print": text, numbers, and "join" of them.
  function printParts(b) {
    if (!b) return;
    if (b.opcode === 'operator_join') {
      printParts(get(b.inputs?.STRING1?.block));
      printParts(get(b.inputs?.STRING2?.block));
      return;
    }
    if (b.shadow || b.opcode === 'text' || b.opcode.startsWith('math_') || b.opcode.includes('_menu_')) {
      const f = b.fields && Object.values(b.fields)[0];
      const bytes = [...new TextEncoder().encode(String(f ? f.value : ''))];
      for (let i = 0; i < bytes.length; i += 255) {
        const part = bytes.slice(i, i + 255);
        emit(OP.PRINTS, part.length, ...part);
      }
      return;
    }
    expr(b);
    emit(BOOLEAN_OPS.has(b.opcode) ? OP.PRINTB : OP.PRINTN);
  }

  // Motors: the pins come from "set up motor".
  const motors = new Map();
  for (const b of Object.values(blocks)) {
    if (b.opcode !== EXT + 'setupMotor') continue;
    const m = b.fields?.MOTOR?.value || constant(b, 'MOTOR') || 'A';
    const nums = ['EN', 'IN1', 'IN2'].map((k) => pinNumber(constant(b, k) ?? ''));
    if (!motors.has(m) && nums.every((n) => !Number.isNaN(n))) motors.set(m, nums);
  }

  const calls = []; // {at, proccode}
  const inProc = () => params !== null;

  function stack(first) {
    for (let b = first; b; b = get(b.next)) statement(b);
  }
  const sub = (b, name) => stack(get(b.inputs?.[name]?.block));

  function statement(b) {
    switch (b.opcode) {
      case 'control_wait': value(b, 'DURATION'); emit(OP.WAIT); return;
      case 'control_repeat': {
        value(b, 'TIMES');
        emit(OP.ROUND);
        const top = here();
        const out = jump(OP.REPEAT);
        sub(b, 'SUBSTACK');
        emit(OP.JMP); emit16(top);
        patch16(out, here());
        return;
      }
      case 'control_forever': {
        const top = here();
        sub(b, 'SUBSTACK');
        emit(OP.JMP); emit16(top);
        return;
      }
      case 'control_if': {
        value(b, 'CONDITION');
        const skip = jump(OP.JZ);
        sub(b, 'SUBSTACK');
        patch16(skip, here());
        return;
      }
      case 'control_if_else': {
        value(b, 'CONDITION');
        const other = jump(OP.JZ);
        sub(b, 'SUBSTACK');
        const end = jump(OP.JMP);
        patch16(other, here());
        sub(b, 'SUBSTACK2');
        patch16(end, here());
        return;
      }
      case 'control_repeat_until': case 'control_while': {
        const top = here();
        value(b, 'CONDITION');
        if (b.opcode === 'control_repeat_until') emit(OP.NOT);
        const out = jump(OP.JZ);
        sub(b, 'SUBSTACK');
        emit(OP.JMP); emit16(top);
        patch16(out, here());
        return;
      }
      case 'control_wait_until': {
        const top = here();
        value(b, 'CONDITION');
        emit(OP.JZ); emit16(top);
        return;
      }
      case 'control_stop': {
        const what = b.fields?.STOP_OPTION?.value || 'all';
        if (what === 'all') emit(OP.STOPALL);
        else if (what === 'this script') emit(inProc() ? OP.RET : OP.END);
        return; // "other scripts": the board runs one script
      }
      case 'procedures_call': {
        const proccode = b.mutation?.proccode;
        const d = definitions.get(proccode);
        if (!d) { problem(`The My Block "${proccode}" has no definition.`); return; }
        const ids = parseList(b.mutation.argumentids);
        for (const id of ids) value(b, id);
        emit(OP.CALL);
        calls.push({ at: here(), proccode });
        emit16(0);
        emit(ids.length);
        return;
      }
      case 'data_setvariableto': {
        const c = constant(b, 'VALUE');
        if (c !== null && c.trim() !== '' && !isNumberText(c)) {
          problem(`The variable "${b.fields.VARIABLE.value}" is set to the text "${c}": on the board, variables hold numbers.`);
          return;
        }
        value(b, 'VALUE');
        emit(OP.STOREV, varSlot(b.fields.VARIABLE));
        return;
      }
      case 'data_changevariableby': value(b, 'VALUE'); emit(OP.CHANGEV, varSlot(b.fields.VARIABLE)); return;
      case 'data_addtolist': { const l = listSlot(b.fields.LIST); value(b, 'ITEM'); emit(OP.LADD, l); return; }
      case 'data_deletealloflist': emit(OP.LCLEAR, listSlot(b.fields.LIST)); return;
      case 'data_deleteoflist': {
        const l = listSlot(b.fields.LIST);
        const c = constant(b, 'INDEX');
        if (c !== null && /^all$/i.test(c.trim())) { emit(OP.LCLEAR, l); return; }
        listPosition(b, l);
        emit(OP.LDEL, l);
        return;
      }
      case 'data_insertatlist': { const l = listSlot(b.fields.LIST); listPosition(b, l); value(b, 'ITEM'); emit(OP.LINS, l); return; }
      case 'data_replaceitemoflist': { const l = listSlot(b.fields.LIST); listPosition(b, l); value(b, 'ITEM'); emit(OP.LREP, l); return; }
      case EXT + 'setupPin': {
        const part = constant(b, 'PART');
        if (part === null) { problem('"set up pin … as …" needs a part from its menu.'); return; }
        pin(b, 'PIN');
        pushNumber(part === 'input pull-up' ? 2 : isInputPart(part) ? 0 : 1);
        emit(OP.PINMODE);
        return;
      }
      case EXT + 'digitalWrite': {
        pin(b, 'PIN');
        value(b, 'LEVEL');
        emit(OP.DWRITE);
        return;
      }
      case EXT + 'analogWrite': pin(b, 'PIN'); value(b, 'VALUE'); emit(OP.AWRITE); return;
      case EXT + 'servo': pin(b, 'PIN'); value(b, 'ANGLE'); emit(OP.SERVO); return;
      case EXT + 'playTone': pin(b, 'PIN'); value(b, 'HZ'); emit(OP.TONE); return;
      case EXT + 'stopTone': pin(b, 'PIN'); pushNumber(0); emit(OP.TONE); return;
      case EXT + 'setupMotor': {
        const m = b.fields?.MOTOR?.value || constant(b, 'MOTOR') || 'A';
        const pins = motors.get(m);
        if (!pins) { problem(`"set up motor ${m}" needs pin numbers from the menus.`); return; }
        for (const p of pins) { pushNumber(p); pushNumber(1); emit(OP.PINMODE); }
        return;
      }
      case EXT + 'runMotor': {
        const m = b.fields?.MOTOR?.value || constant(b, 'MOTOR') || 'A';
        const pins = motors.get(m);
        if (!pins) { problem(`Motor ${m} is used but not set up ("set up motor ${m}").`); return; }
        const dirText = constant(b, 'DIR');
        if (dirText === null) { problem('"motor … at speed" needs forward, backward or stop from its menu.'); return; }
        const dir = dirText.toLowerCase();
        const d = dir.startsWith('f') ? 1 : dir.startsWith('b') ? -1 : 0;
        const [en, in1, in2] = pins;
        pushNumber(in1); pushNumber(d > 0 ? 1 : 0); emit(OP.DWRITE);
        pushNumber(in2); pushNumber(d < 0 ? 1 : 0); emit(OP.DWRITE);
        pushNumber(en);
        if (d) value(b, 'SPEED'); else pushNumber(0);
        emit(OP.AWRITE);
        return;
      }
      case EXT + 'print':
        printParts(get(b.inputs?.TEXT?.block));
        emit(OP.PRINTNL);
        return;
      default:
        if (STAGE_WAITS[b.opcode]) {
          note(`"${blockLabel(b.opcode)}" only changes the stage: the board just waits.`);
          value(b, STAGE_WAITS[b.opcode]);
          emit(OP.WAIT);
          return;
        }
        if (STAGE_ONLY.test(b.opcode)) {
          if (b.opcode !== EXT + 'stopAll') note('Blocks that change the stage (say, move, costumes, sounds…) are skipped on the board.');
          return;
        }
        problem(`"${blockLabel(b.opcode)}" needs the computer, so it can't be saved to the board.`);
    }
  }

  // The variables' and lists' values now are the program's starting values (Studio keeps
  // them between runs too); text values start as 0. They are set at the end of the code,
  // once the program knows which variables it uses: it jumps there first, then back.
  if (main) {
    const toInit = jump(OP.JMP);
    const start = here();
    stack(get(main.next));
    emit(OP.END);
    // The My Blocks it uses (and those they use).
    const placed = new Map();
    for (let i = 0; i < calls.length; i++) {
      const { proccode } = calls[i];
      if (placed.has(proccode)) continue;
      placed.set(proccode, here());
      const { def, proto } = definitions.get(proccode);
      params = new Map(parseList(proto.mutation.argumentnames).map((n, k) => [n, k]));
      stack(get(def.next));
      emit(OP.RET);
      params = null;
    }
    for (const { at, proccode } of calls) patch16(at, placed.get(proccode));
    patch16(toInit, here());
    for (const [id, slot] of varIndex) {
      const v = variables[id];
      const n = v && isNumberText(v.value) ? Number(v.value) : 0;
      if (n) { pushNumber(n); emit(OP.STOREV, slot); }
    }
    for (const [id, slot] of listIndex) {
      const v = variables[id];
      const items = v && Array.isArray(v.value) ? v.value.slice(0, LIST_SIZE) : [];
      for (const item of items) { pushNumber(isNumberText(item) ? Number(item) : 0); emit(OP.LADD, slot); }
    }
    emit(OP.JMP); emit16(start);
  }

  const size = code.length;
  if (size > MAX_CODE) problem(`The program is too big for the board: ${size} bytes, and the board has room for ${MAX_CODE}. Use My Blocks for parts that repeat.`);
  const crc = crc16(code);
  const header = [0x43, 0x42, 1, size & 0xff, size >> 8, crc & 0xff, crc >> 8, Math.min(varIndex.size, MAX_VARS), Math.min(listIndex.size, MAX_LISTS), 0];
  return { ok: problems.length === 0, image: Uint8Array.from([...header, ...code]), size, problems, notes, firmware };
}

const hex = (bytes) => [...bytes].map((x) => x.toString(16).padStart(2, '0')).join('');

/**
 * Writes a compiled program to the board and starts it. `send(command)` resolves with
 * the board's answer (BoardClient.send). The header goes last, so an unplugged cable
 * half-way leaves no program rather than a broken one.
 */
export async function saveToBoard(send, image, onProgress = () => {}) {
  const expect = async (command, want = 'ok', ms = 2000) => {
    const answer = await send(command, ms);
    if (answer !== want) throw new Error(`The board answered "${answer}" (to ${command.split(' ')[0]}).`);
  };
  await expect('X');
  const code = image.subarray(HEADER);
  const CHUNK = 32;
  for (let i = 0; i < code.length; i += CHUNK) {
    await expect(`E ${HEADER + i} ${hex(code.subarray(i, i + CHUNK))}`);
    onProgress(Math.min(1, (i + CHUNK) / code.length) * 0.9);
  }
  await expect(`E 0 ${hex(image.subarray(0, HEADER))}`);
  const size = code.length;
  await expect('K', `1 ${size} ${crc16(code)}`);
  onProgress(1);
  await expect('Q');
}

/** Forgets the saved program (the board then waits for Studio, like before). */
export async function clearBoard(send) {
  const answer = await send('X', 2000);
  if (answer !== 'ok') throw new Error(`The board answered "${answer}".`);
}
