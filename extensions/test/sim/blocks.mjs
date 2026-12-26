// A tiny block builder for the Arduino tests.
// A tiny block builder in the VM's shape: {id: {opcode, inputs, fields, next, topLevel, shadow}}.
export function program(build, { extra } = {}) {
  const blocks = {};
  let n = 0;
  const id = () => `b${++n}`;
  const add = (b) => { const i = id(); blocks[i] = { inputs: {}, fields: {}, next: null, topLevel: false, shadow: false, ...b, id: i }; return i; };
  const num = (v) => add({ opcode: 'math_number', shadow: true, fields: { NUM: { value: String(v) } } });
  const txt = (v) => add({ opcode: 'text', shadow: true, fields: { TEXT: { value: String(v) } } });
  const menu = (name, v) => add({ opcode: `blockmlArduino_menu_${name}`, shadow: true, fields: { [name]: { value: String(v) } } });
  const inp = (blockId) => ({ block: blockId, shadow: blockId });
  const seq = (ids) => { for (let i = 0; i < ids.length - 1; i++) blocks[ids[i]].next = ids[i + 1]; return ids[0] || null; };
  const h = {
    setup: (pin, part) => add({ opcode: 'blockmlArduino_setupPin', inputs: { PIN: inp(menu('pins', pin)), PART: inp(menu('parts', part)) } }),
    write: (pin, level) => add({ opcode: 'blockmlArduino_digitalWrite', inputs: { PIN: inp(menu('pins', pin)), LEVEL: inp(menu('levels', level)) } }),
    pwm: (pin, value) => add({ opcode: 'blockmlArduino_analogWrite', inputs: { PIN: inp(menu('pwmPins', pin)), VALUE: inp(typeof value === 'string' ? value : num(value)) } }),
    servo: (pin, angle) => add({ opcode: 'blockmlArduino_servo', inputs: { PIN: inp(menu('pins', pin)), ANGLE: inp(typeof angle === 'string' ? angle : num(angle)) } }),
    dread: (pin) => add({ opcode: 'blockmlArduino_digitalRead', inputs: { PIN: inp(menu('pins', pin)) } }),
    aread: (pin) => add({ opcode: 'blockmlArduino_analogRead', inputs: { PIN: inp(menu('analogPins', pin)) } }),
    dist: (t, e) => add({ opcode: 'blockmlArduino_distance', inputs: { TRIG: inp(menu('pins', t)), ECHO: inp(menu('pins', e)) } }),
    dht: (p, what = 'temperature °C') => add({ opcode: 'blockmlArduino_dht', inputs: { PIN: inp(menu('pins', p)) }, fields: { WHAT: { name: 'WHAT', value: what } } }),
    soilIs: (state, p) => add({ opcode: 'blockmlArduino_soilIs', inputs: { PIN: inp(menu('pins', p)) }, fields: { STATE: { name: 'STATE', value: state } } }),
    soilPercent: (p) => add({ opcode: 'blockmlArduino_soilPercent', inputs: { PIN: inp(menu('analogPins', p)) } }),
    print: (v) => add({ opcode: 'blockmlArduino_print', inputs: { TEXT: inp(typeof v === 'string' && v.startsWith('b') ? v : txt(v)) } }),
    wait: (s) => add({ opcode: 'control_wait', inputs: { DURATION: inp(num(s)) } }),
    forever: (body) => add({ opcode: 'control_forever', inputs: { SUBSTACK: { block: seq(body) } } }),
    repeat: (times, body) => add({ opcode: 'control_repeat', inputs: { TIMES: inp(num(times)), SUBSTACK: { block: seq(body) } } }),
    ifElse: (cond, a, b) => add({ opcode: 'control_if_else', inputs: { CONDITION: { block: cond }, SUBSTACK: { block: seq(a) }, SUBSTACK2: { block: seq(b) } } }),
    if: (cond, a) => add({ opcode: 'control_if', inputs: { CONDITION: { block: cond }, SUBSTACK: { block: seq(a) } } }),
    op: (opcode, a, b) => add({ opcode, inputs: { OPERAND1: { block: a, shadow: a }, OPERAND2: { block: b, shadow: b } } }),
    and: (a, b) => add({ opcode: 'operator_and', inputs: { OPERAND1: { block: a }, OPERAND2: { block: b } } }),
    num, txt,
    variable: (name) => add({ opcode: 'data_variable', fields: { VARIABLE: { id: 'v_' + name, value: name } } }),
    set: (name, v) => add({ opcode: 'data_setvariableto', fields: { VARIABLE: { id: 'v_' + name, value: name } }, inputs: { VALUE: { block: v, shadow: v } } }),
    change: (name, v) => add({ opcode: 'data_changevariableby', fields: { VARIABLE: { id: 'v_' + name, value: name } }, inputs: { VALUE: inp(num(v)) } }),
    move: () => add({ opcode: 'motion_movesteps', inputs: { STEPS: inp(num(10)) } }),
    tone: (pin, hz) => add({ opcode: 'blockmlArduino_playTone', inputs: { PIN: inp(menu('pins', pin)), HZ: inp(num(hz)) } }),
    noTone: (pin) => add({ opcode: 'blockmlArduino_stopTone', inputs: { PIN: inp(menu('pins', pin)) } }),
    motorSetup: (m, en, a, c) => add({ opcode: 'blockmlArduino_setupMotor', fields: { MOTOR: { value: m } }, inputs: { EN: inp(menu('pwmPins', en)), IN1: inp(menu('pins', a)), IN2: inp(menu('pins', c)) } }),
    motor: (m, dir, speed) => add({ opcode: 'blockmlArduino_runMotor', fields: { MOTOR: { value: m } }, inputs: { DIR: inp(menu('directions', dir)), SPEED: inp(typeof speed === 'string' ? speed : num(speed)) } }),
    millis: () => add({ opcode: 'blockmlArduino_millis' }),
    map: (v, a, b2, c, d) => add({ opcode: 'blockmlArduino_map', inputs: { VALUE: { block: v, shadow: v }, FROMLOW: inp(num(a)), FROMHIGH: inp(num(b2)), TOLOW: inp(num(c)), TOHIGH: inp(num(d)) } }),
    random: (a, b2) => add({ opcode: 'operator_random', inputs: { FROM: inp(num(a)), TO: inp(num(b2)) } }),
    sub: (a, b2) => add({ opcode: 'operator_subtract', inputs: { NUM1: { block: a, shadow: a }, NUM2: { block: b2, shadow: b2 } } }),
    stop: (option) => add({ opcode: 'control_stop', fields: { STOP_OPTION: { value: option } } }),
    repeatUntil: (cond, body) => add({ opcode: 'control_repeat_until', inputs: { CONDITION: { block: cond }, SUBSTACK: { block: seq(body) } } }),
    // My Blocks: define(proccode, [names], body) adds a definition; call(proccode, [names], [values]).
    define: (proccode, names, body) => {
      const proto = add({ opcode: 'procedures_prototype', shadow: true, mutation: { proccode, argumentnames: JSON.stringify(names), argumentids: JSON.stringify(names.map((n) => 'arg_' + n)) } });
      const def = add({ opcode: 'procedures_definition', topLevel: true, inputs: { custom_block: { block: proto, shadow: proto } } });
      blocks[def].next = seq(body);
      return def;
    },
    arg: (name) => add({ opcode: 'argument_reporter_string_number', fields: { VALUE: { value: name } } }),
    print2: (a, b2) => add({ opcode: 'blockmlArduino_print', inputs: { TEXT: { block: add({ opcode: 'operator_join', inputs: { STRING1: inp(typeof a === 'string' && a.startsWith('b') ? a : txt(a)), STRING2: { block: b2, shadow: b2 } } }) } } }),
    calc: (opcode, a, b2) => add({ opcode, inputs: { NUM1: { block: a, shadow: a }, NUM2: { block: b2, shadow: b2 } } }),
    mathop: (op, a) => add({ opcode: 'operator_mathop', fields: { OPERATOR: { value: op } }, inputs: { NUM: { block: a, shadow: a } } }),
    round: (a) => add({ opcode: 'operator_round', inputs: { NUM: { block: a, shadow: a } } }),
    listAdd: (name, v) => add({ opcode: 'data_addtolist', fields: { LIST: { id: 'l_' + name, value: name } }, inputs: { ITEM: { block: v, shadow: v } } }),
    listClear: (name) => add({ opcode: 'data_deletealloflist', fields: { LIST: { id: 'l_' + name, value: name } } }),
    listItem: (name, i) => add({ opcode: 'data_itemoflist', fields: { LIST: { id: 'l_' + name, value: name } }, inputs: { INDEX: inp(typeof i === 'string' && i.startsWith('b') ? i : txt(i)) } }),
    listLength: (name) => add({ opcode: 'data_lengthoflist', fields: { LIST: { id: 'l_' + name, value: name } } }),
    log: (v, name) => add({ opcode: 'blockmlArduino_logValue', inputs: { VALUE: typeof v === 'string' && v.startsWith('b') ? { block: v, shadow: v } : inp(num(v)), NAME: inp(txt(name)) } }),
    clearLog: () => add({ opcode: 'blockmlArduino_clearLog' }),
    keyPressed: () => add({ opcode: 'sensing_keypressed', inputs: {} }),
    say: (v) => add({ opcode: 'looks_say', inputs: { MESSAGE: inp(txt(v)) } }),
    repeatBy: (times, body) => add({ opcode: 'control_repeat', inputs: { TIMES: { block: times, shadow: times }, SUBSTACK: { block: seq(body) } } }),
    hat: (opcode, body) => { const t = add({ opcode, topLevel: true }); blocks[t].next = seq(body); return t; },
    call: (proccode, names, values) => add({ opcode: 'procedures_call', mutation: { proccode, argumentids: JSON.stringify(names.map((n) => 'arg_' + n)) },
      inputs: Object.fromEntries(names.map((n, i) => [`arg_${n}`, typeof values[i] === 'string' && values[i].startsWith('b') ? { block: values[i], shadow: values[i] } : inp(num(values[i]))])) }),
  };
  const body = build(h);
  if (extra) extra(h);
  const flag = add({ opcode: 'event_whenflagclicked', topLevel: true });
  blocks[flag].next = seq(body);
  return blocks;
}
