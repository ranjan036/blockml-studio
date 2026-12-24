// CODE AI board firmware (GPL-3.0, part of BlockML Studio).
// Lets the Arduino blocks in BlockML Studio drive an Arduino Uno live over USB, and run a
// program saved on the board (EEPROM) without the computer ("Save to board").
// Studio installs it with "Prepare board"; it can also be uploaded from the Arduino IDE.
//
// Protocol: 115200 baud, one line per command, one line per answer.
//   request  "<id> <cmd> <args...>\n"     answer "<id> <value>\n"
//   V                  -> "CODEAI 6"            (which firmware is this?)
//   P pin mode         -> "ok"   pinMode: 0 INPUT, 1 OUTPUT, 2 INPUT_PULLUP
//   D pin value        -> "ok"   digitalWrite (0 or 1)
//   W pin value        -> "ok"   analogWrite (0-255, PWM pins 3 5 6 9 10 11)
//   S pin angle        -> "ok"   servo to 0-180 degrees (attached on first use)
//   R pin              -> "0"/"1" digitalRead
//   A pin              -> 0-1023 analogRead (pin 14-19 = A0-A5)
//   U trig echo        -> cm     HC-SR04 distance, one decimal; 0 = no echo
//   H pin what         -> value  DHT11 (firmware 5): what 0 = temperature °C, 1 = humidity %;
//                                 0 if the sensor does not answer (check the wiring)
//   T pin hz           -> "ok"   tone() on a buzzer (31-20000 Hz); 0 = noTone() (one pin at a time)
//   C pin reset        -> count  pulses counted on the pin (firmware 6): a wheel encoder. The
//                                 first C starts counting; reset 1 = start again from 0 after
//                                 answering. Up to 4 pins, any pin 2-19 (pin-change interrupts)
//   L                  -> "a0 a1 a2 a3 a4 a5"   all six analog pins at once (firmware 6): a
//                                 line-sensor array in one message instead of five
//   Z                  -> "ok"   all outputs LOW (the project stopped)
// The saved program (version 3):
//   E addr hex         -> "ok"   write bytes (hex pairs, up to 40) to the EEPROM at addr
//   K                  -> "valid length crc"   what is saved (valid 1/0)
//   Q                  -> "ok"   run the saved program now ("err none": nothing saved)
//   X                  -> "ok"   forget the saved program
// Pins 0 and 1 carry the USB serial, so they are refused ("err pin").
// When it starts, the board says "CODEAI 6 ready", and then "CODEAI running saved program"
// if a program is saved. Any command from Studio stops that program (outputs off) first.
#include <Servo.h>
#include <EEPROM.h>

const int SERVO_SLOTS = 4;
Servo servos[SERVO_SLOTS];
int servoPin[SERVO_SLOTS] = {-1, -1, -1, -1};
bool isOutput[20];

char line[100];
int len = 0;

int servoFor(int pin) {
  for (int i = 0; i < SERVO_SLOTS; i++) if (servoPin[i] == pin) return i;
  for (int i = 0; i < SERVO_SLOTS; i++) {
    if (servoPin[i] < 0) {
      servoPin[i] = pin;
      servos[i].attach(pin);
      return i;
    }
  }
  return -1;
}

// The Servo library takes over Timer1, which also makes PWM on pins 9 and 10. When the
// last servo is gone, give Timer1 back its Arduino settings so analogWrite(9/10) works again.
void stopServo(int pin) {
  bool stopped = false;
  for (int i = 0; i < SERVO_SLOTS; i++) {
    if (servoPin[i] == pin) { servos[i].detach(); servoPin[i] = -1; stopped = true; }
  }
  if (!stopped) return;
  for (int i = 0; i < SERVO_SLOTS; i++) if (servoPin[i] >= 0) return;
  TIMSK1 &= ~_BV(OCIE1A);           // the Servo library leaves its interrupt on after detach()
  TCCR1A = _BV(WGM10);              // 8-bit phase-correct PWM, as init() sets it
  TCCR1B = _BV(CS11) | _BV(CS10);   // prescaler 64 (490 Hz)
  TCNT1 = 0;                        // the servo left it above 255: it would count to 65535 first
}

void makeOutput(int pin) {
  if (!isOutput[pin]) { stopServo(pin); pinMode(pin, OUTPUT); isOutput[pin] = true; }
}

float distanceCm(int trig, int echo) {
  pinMode(trig, OUTPUT);
  isOutput[trig] = true;
  pinMode(echo, INPUT);
  isOutput[echo] = false;
  digitalWrite(trig, LOW); delayMicroseconds(2);
  digitalWrite(trig, HIGH); delayMicroseconds(10);
  digitalWrite(trig, LOW);
  long t = pulseIn(echo, HIGH, 30000);
  return t * 0.034 / 2;
}

// DHT11 temperature and humidity sensor (firmware 5), read without a library. The board pulls
// the data pin LOW for 20 ms, then the sensor answers with 40 bits: each bit is a LOW of
// about 50 µs and then a HIGH of about 27 µs (0) or 70 µs (1). We count loop turns for each
// LOW and HIGH and compare them, so the timing does not depend on the clock speed. A DHT11
// gives a new reading at most once a second, so a reading is kept for 1 s (temperature and
// humidity then come from the same reading).
int dhtPin = -1;
unsigned long dhtAt = 0;
float dhtTemp = 0, dhtHum = 0;
bool dhtOk = false;

// Turns of the loop while the pin stays at `level`; 0 if it stays too long (no sensor).
uint16_t dhtPulse(uint8_t bit, volatile uint8_t *in, bool level) {
  uint16_t n = 0;
  while (((*in & bit) != 0) == level) { if (++n >= 2000) return 0; }
  return n;
}

bool dhtRead(int pin) {
  stopServo(pin);
  uint8_t bit = digitalPinToBitMask(pin);
  volatile uint8_t *in = portInputRegister(digitalPinToPort(pin));
  pinMode(pin, OUTPUT); digitalWrite(pin, LOW);
  delay(20);
  pinMode(pin, INPUT_PULLUP);
  isOutput[pin] = false;
  uint8_t data[5] = {0, 0, 0, 0, 0};
  uint16_t low[40], high[40];
  bool ok = true;
  noInterrupts();
  uint16_t wait = 0;                                // the sensor answers 20-40 µs after we let go
  while ((*in & bit) != 0) { if (++wait >= 2000) { ok = false; break; } }
  if (ok && (!dhtPulse(bit, in, false) || !dhtPulse(bit, in, true))) ok = false;   // its 80 µs LOW + 80 µs HIGH
  for (int i = 0; ok && i < 40; i++) {
    low[i] = dhtPulse(bit, in, false);
    high[i] = dhtPulse(bit, in, true);
    if (!low[i] || !high[i]) ok = false;
  }
  interrupts();
  if (!ok) return false;
  for (int i = 0; i < 40; i++) data[i / 8] = (data[i / 8] << 1) | (high[i] > low[i] ? 1 : 0);
  if (((data[0] + data[1] + data[2] + data[3]) & 0xFF) != data[4]) return false;
  dhtHum = data[0] + data[1] * 0.1;
  dhtTemp = (data[2] & 0x7F) + data[3] * 0.1;
  if (data[2] & 0x80) dhtTemp = -dhtTemp;
  return true;
}

float doDht(int pin, int what) {
  if (pin != dhtPin || !dhtOk || millis() - dhtAt >= 1000) {
    bool fresh = pin != dhtPin;
    dhtPin = pin;
    dhtAt = millis();
    bool got = dhtRead(pin);
    if (got) dhtOk = true;
    else if (fresh) { dhtOk = false; dhtTemp = 0; dhtHum = 0; }
  }
  if (!dhtOk) return 0;
  return what == 1 ? dhtHum : dhtTemp;
}

bool validPin(long p) { return p >= 2 && p <= 19; }
bool validPin(float p) { return p >= 2 && p <= 19; }

// The parts, shared by the live commands and the saved program.
void doPinMode(int pin, int mode) {
  stopServo(pin);
  pinMode(pin, mode == 1 ? OUTPUT : mode == 2 ? INPUT_PULLUP : INPUT);
  isOutput[pin] = (mode == 1);
}
void doTone(int pin, long hz) {
  makeOutput(pin);
  if (hz <= 0) noTone(pin);
  else tone(pin, (unsigned int)constrain(hz, 31, 20000));
}
bool doServo(int pin, long angle) {
  int i = servoFor(pin);
  if (i < 0) return false;
  isOutput[pin] = false;
  servos[i].write(constrain(angle, 0, 180));
  return true;
}
int doDigitalRead(int pin) {
  if (isOutput[pin]) { pinMode(pin, INPUT); isOutput[pin] = false; }
  return digitalRead(pin);
}
void allOff() {
  for (int p = 2; p < 20; p++) if (isOutput[p]) { noTone(p); digitalWrite(p, LOW); }
}

// Pulse counting (firmware 6): wheel encoders. A slotted disc on the wheel turns an IR slot
// sensor on and off; every rising edge is one slot. The Uno's pin-change interrupts see every
// pin, so the count is right even while the board is busy (an HC-SR04 reading takes 25 ms).
const int COUNT_SLOTS = 4;
int countPin[COUNT_SLOTS] = {-1, -1, -1, -1};
volatile unsigned long counts[COUNT_SLOTS];
volatile uint8_t lastPort[3];

void countEdges(uint8_t port, uint8_t now) {
  uint8_t rose = now & ~lastPort[port];
  lastPort[port] = now;
  if (!rose) return;
  for (int i = 0; i < COUNT_SLOTS; i++) {
    int p = countPin[i];
    if (p < 0) continue;
    uint8_t which = p < 8 ? 2 : (p < 14 ? 0 : 1);
    uint8_t bit = p < 8 ? p : (p < 14 ? p - 8 : p - 14);
    if (which == port && (rose & _BV(bit))) counts[i]++;
  }
}
ISR(PCINT0_vect) { countEdges(0, PINB); }
ISR(PCINT1_vect) { countEdges(1, PINC); }
ISR(PCINT2_vect) { countEdges(2, PIND); }

long doCount(int pin, bool reset) {
  int i = 0;
  while (i < COUNT_SLOTS && countPin[i] != pin) i++;
  if (i == COUNT_SLOTS) {
    for (i = 0; i < COUNT_SLOTS && countPin[i] >= 0; i++) {}
    if (i == COUNT_SLOTS) return -1;
    stopServo(pin);
    pinMode(pin, INPUT);
    isOutput[pin] = false;
    noInterrupts();
    countPin[i] = pin;
    counts[i] = 0;
    lastPort[0] = PINB; lastPort[1] = PINC; lastPort[2] = PIND;
    *digitalPinToPCMSK(pin) |= _BV(digitalPinToPCMSKbit(pin));
    PCICR |= _BV(digitalPinToPCICRbit(pin));
    interrupts();
  }
  noInterrupts();
  unsigned long n = counts[i];
  if (reset) counts[i] = 0;
  interrupts();
  return (long)n;
}

// The guard (firmware 4): "G <ms>" asks the board to switch every output off if no message
// comes for that long, so a robot stops when the computer driving it hangs, crashes or its
// cable comes out. "G 0" turns the guard off. It trips once, then waits for the next message.
unsigned long guardMs = 0;
unsigned long lastMessage = 0;
bool guardTripped = false;

void checkGuard() {
  if (guardMs == 0 || guardTripped || millis() - lastMessage < guardMs) return;
  allOff();
  guardTripped = true;
  Serial.print(F("CODEAI guard: no message for "));
  Serial.print(guardMs);
  Serial.println(F(" ms, all outputs off"));
}

// ---------------------------------------------------------------------------------------
// The saved program: bytecode made by Studio (src/runtime/arduino/bytecode.js) from the
// "when green flag clicked" script. EEPROM: a 10-byte header, then the code.
//   0-1 "CB", 2 format (1), 3-4 code length, 5-6 CRC-16 of the code, 7 variables, 8 lists
// Studio writes the header last, so a half-saved program never runs.
// Keep the operation numbers in step with OP in bytecode.js.
enum {
  OP_END, OP_PUSHB, OP_PUSHW, OP_PUSHF, OP_LOADV, OP_STOREV, OP_CHANGEV, OP_ARG,
  OP_ADD, OP_SUB, OP_MUL, OP_DIV, OP_MOD, OP_LT, OP_GT, OP_EQ, OP_AND, OP_OR, OP_NOT,
  OP_ROUND, OP_MATHOP, OP_RANDOM, OP_JMP, OP_JZ, OP_REPEAT, OP_WAIT, OP_CALL, OP_RET,
  OP_STOPALL, OP_POP, OP_PINMODE, OP_DWRITE, OP_AWRITE, OP_SERVO, OP_TONE, OP_DREAD,
  OP_AREAD, OP_DIST, OP_MILLIS, OP_MAP, OP_CONSTRAIN, OP_PRINTN, OP_PRINTS, OP_PRINTNL,
  OP_LADD, OP_LCLEAR, OP_LDEL, OP_LINS, OP_LREP, OP_LITEM, OP_LLEN, OP_LHAS, OP_LFIND,
  OP_PRINTB, OP_DHT,
};

const int HEADER = 10;
const int MAX_VARS = 40;
const int MAX_LISTS = 4;
const int LIST_SIZE = 20;
const int STACK = 24;
const int FRAMES = 8;

float vars[MAX_VARS];
float lists[MAX_LISTS][LIST_SIZE];
uint8_t listLen[MAX_LISTS];
float st[STACK];
uint8_t sp = 0;
struct Frame { uint16_t ret; uint8_t fp; };
Frame frames[FRAMES];
uint8_t depth = 0;
uint8_t fp = 0;
uint16_t pc = 0;
uint16_t codeLen = 0;
bool running = false;
unsigned long waitEnd = 0;
bool waiting = false;
unsigned long startMs = 0;

uint16_t crc16(int from, int n) {
  uint16_t crc = 0xFFFF;
  for (int i = 0; i < n; i++) {
    crc ^= (uint16_t)EEPROM.read(from + i) << 8;
    for (int b = 0; b < 8; b++) crc = (crc & 0x8000) ? (crc << 1) ^ 0x1021 : crc << 1;
  }
  return crc;
}
uint16_t savedLen() { return EEPROM.read(3) | (EEPROM.read(4) << 8); }
bool programValid() {
  if (EEPROM.read(0) != 'C' || EEPROM.read(1) != 'B' || EEPROM.read(2) != 1) return false;
  uint16_t n = savedLen();
  if (n == 0 || n > EEPROM.length() - HEADER) return false;
  if (EEPROM.read(7) > MAX_VARS || EEPROM.read(8) > MAX_LISTS) return false;
  return crc16(HEADER, n) == (uint16_t)(EEPROM.read(5) | (EEPROM.read(6) << 8));
}

void vmStart() {
  codeLen = savedLen();
  for (int i = 0; i < MAX_VARS; i++) vars[i] = 0;
  for (int i = 0; i < MAX_LISTS; i++) listLen[i] = 0;
  sp = 0; depth = 0; fp = 0; pc = 0; waiting = false;
  randomSeed(analogRead(A5) ^ micros());
  startMs = millis();
  running = true;
}

void vmStop(bool outputsOff) {
  running = false;
  waiting = false;
  if (outputsOff) allOff();
}

void vmError(const __FlashStringHelper *what) {
  Serial.print(F("CODEAI program error: "));
  Serial.println(what);
  vmStop(true);
}

uint8_t fetch() { return pc < codeLen ? EEPROM.read(HEADER + pc++) : OP_END; }
uint16_t fetch16() { uint16_t lo = fetch(); return lo | ((uint16_t)fetch() << 8); }

void push(float v) {
  if (sp >= STACK) { vmError(F("too deep")); return; }
  st[sp++] = v;
}
float pop() { return sp > fp ? st[--sp] : 0; }

void printNumber(float x) {
  if (isnan(x)) { Serial.print(F("NaN")); return; }
  if (isinf(x)) { Serial.print(x > 0 ? F("Infinity") : F("-Infinity")); return; }
  if (fabs(x) < 2e9 && x == (float)(long)x) { Serial.print((long)x); return; }
  char buf[20];
  dtostrf(x, 0, 4, buf);
  int n = strlen(buf);
  while (n > 0 && buf[n - 1] == '0') buf[--n] = 0;
  if (n > 0 && buf[n - 1] == '.') buf[--n] = 0;
  Serial.print(buf);
}

// Scratch list positions start at 1; anything else is "no such item".
int listIndex(int l, float i, int extra) {
  long n = (long)floor(i);
  return (n >= 1 && n <= listLen[l] + extra) ? (int)n - 1 : -1;
}

void listStep(uint8_t op) {
  uint8_t l = fetch();
  if (l >= MAX_LISTS) { vmError(F("list")); return; }
  float a;
  switch (op) {
    case OP_LADD: a = pop(); if (listLen[l] < LIST_SIZE) lists[l][listLen[l]++] = a; return;
    case OP_LCLEAR: listLen[l] = 0; return;
    case OP_LDEL: {
      int i = listIndex(l, pop(), 0);
      if (i < 0) return;
      for (int j = i; j < listLen[l] - 1; j++) lists[l][j] = lists[l][j + 1];
      listLen[l]--;
      return;
    }
    case OP_LINS: {
      a = pop();
      int i = listIndex(l, pop(), 1);
      if (i < 0 || listLen[l] >= LIST_SIZE) return;
      for (int j = listLen[l]; j > i; j--) lists[l][j] = lists[l][j - 1];
      lists[l][i] = a;
      listLen[l]++;
      return;
    }
    case OP_LREP: { a = pop(); int i = listIndex(l, pop(), 0); if (i >= 0) lists[l][i] = a; return; }
    case OP_LITEM: { int i = listIndex(l, pop(), 0); push(i >= 0 ? lists[l][i] : 0); return; }
    case OP_LLEN: push(listLen[l]); return;
    default: { // OP_LHAS, OP_LFIND
      a = pop();
      int at = 0;
      for (int j = 0; j < listLen[l]; j++) if (lists[l][j] == a) { at = j + 1; break; }
      push(op == OP_LHAS ? (at > 0) : at);
      return;
    }
  }
}

// One step of the saved program. Returns quickly: loop() checks the USB serial between steps.
void vmStep() {
  if (waiting) {
    if ((long)(millis() - waitEnd) < 0) return;
    waiting = false;
  }
  uint8_t op = fetch();
  float a, b, c;
  switch (op) {
    case OP_END: vmStop(false); return;              // the script ended: outputs stay as they are
    case OP_PUSHB: push((int8_t)fetch()); return;
    case OP_PUSHW: push((int16_t)fetch16()); return;
    case OP_PUSHF: {
      uint8_t raw[4];
      for (int i = 0; i < 4; i++) raw[i] = fetch();
      float f;
      memcpy(&f, raw, 4);
      push(f);
      return;
    }
    case OP_LOADV: { uint8_t i = fetch(); push(i < MAX_VARS ? vars[i] : 0); return; }
    case OP_STOREV: { uint8_t i = fetch(); a = pop(); if (i < MAX_VARS) vars[i] = a; return; }
    case OP_CHANGEV: { uint8_t i = fetch(); a = pop(); if (i < MAX_VARS) vars[i] += a; return; }
    case OP_ARG: { uint8_t i = fetch(); push(fp + i < sp ? st[fp + i] : 0); return; }
    case OP_ADD: b = pop(); a = pop(); push(a + b); return;
    case OP_SUB: b = pop(); a = pop(); push(a - b); return;
    case OP_MUL: b = pop(); a = pop(); push(a * b); return;
    case OP_DIV: b = pop(); a = pop(); push(a / b); return;
    case OP_MOD: {
      b = pop(); a = pop();
      float r = fmod(a, b);
      if (r != 0 && (r < 0) != (b < 0)) r += b;    // Scratch: the answer has the divisor's sign
      push(r);
      return;
    }
    case OP_LT: b = pop(); a = pop(); push(a < b); return;
    case OP_GT: b = pop(); a = pop(); push(a > b); return;
    case OP_EQ: b = pop(); a = pop(); push(a == b); return;
    case OP_AND: b = pop(); a = pop(); push(a != 0 && b != 0); return;
    case OP_OR: b = pop(); a = pop(); push(a != 0 || b != 0); return;
    case OP_NOT: push(pop() == 0); return;
    case OP_ROUND: push(floor(pop() + 0.5)); return;
    case OP_MATHOP: {
      uint8_t k = fetch();
      a = pop();
      const float R = PI / 180;
      switch (k) {
        case 0: a = fabs(a); break;
        case 1: a = floor(a); break;
        case 2: a = ceil(a); break;
        case 3: a = sqrt(a); break;
        case 4: a = sin(a * R); break;
        case 5: a = cos(a * R); break;
        case 6: a = tan(a * R); break;
        case 7: a = asin(a) / R; break;
        case 8: a = acos(a) / R; break;
        case 9: a = atan(a) / R; break;
        case 10: a = log(a); break;
        case 11: a = log10(a); break;
        case 12: a = exp(a); break;
        case 13: a = pow(10, a); break;
      }
      push(a);
      return;
    }
    case OP_RANDOM: {
      b = pop(); a = pop();
      if (a > b) { float t = a; a = b; b = t; }
      if (a == floor(a) && b == floor(b)) push(random((long)a, (long)b + 1));
      else push(a + (b - a) * (random(0, 1000001) / 1000000.0));
      return;
    }
    case OP_JMP: pc = fetch16(); return;
    case OP_JZ: { uint16_t to = fetch16(); if (pop() == 0) pc = to; return; }
    case OP_REPEAT: {                                // the counter is on the stack
      uint16_t to = fetch16();
      if (sp <= fp) { pc = to; return; }
      if (st[sp - 1] < 1) { sp--; pc = to; return; }
      st[sp - 1] -= 1;
      return;
    }
    case OP_WAIT: {
      a = pop();
      waitEnd = millis() + (a > 0 ? (unsigned long)(a * 1000 + 0.5) : 0);
      waiting = true;
      return;
    }
    case OP_CALL: {
      uint16_t to = fetch16();
      uint8_t n = fetch();
      if (depth >= FRAMES) { vmError(F("too many My Blocks inside each other")); return; }
      frames[depth].ret = pc;
      frames[depth].fp = fp;
      depth++;
      fp = sp >= n ? sp - n : 0;
      pc = to;
      return;
    }
    case OP_RET:
      if (depth == 0) { vmStop(false); return; }
      sp = fp;
      depth--;
      pc = frames[depth].ret;
      fp = frames[depth].fp;
      return;
    case OP_STOPALL: vmStop(true); return;
    case OP_POP: pop(); return;
    case OP_PINMODE: b = pop(); a = pop(); if (validPin(a)) doPinMode((int)a, (int)b); return;
    case OP_DWRITE:
      b = pop(); a = pop();
      if (validPin(a)) { makeOutput((int)a); digitalWrite((int)a, b != 0 ? HIGH : LOW); }
      return;
    case OP_AWRITE:
      b = pop(); a = pop();
      if (validPin(a)) { makeOutput((int)a); analogWrite((int)a, constrain((int)floor(b + 0.5), 0, 255)); }
      return;
    case OP_SERVO: b = pop(); a = pop(); if (validPin(a)) doServo((int)a, (long)floor(b + 0.5)); return;
    case OP_TONE: b = pop(); a = pop(); if (validPin(a)) doTone((int)a, (long)floor(b + 0.5)); return;
    case OP_DREAD: a = pop(); push(validPin(a) ? doDigitalRead((int)a) : 0); return;
    case OP_AREAD: {
      int p = (int)pop();
      if (p >= 0 && p <= 5) p += 14;                 // "analog read pin 0" = A0, as in C++
      push(p >= 14 && p <= 19 ? analogRead(p - 14) : 0);
      return;
    }
    case OP_DIST: b = pop(); a = pop(); push(validPin(a) && validPin(b) ? distanceCm((int)a, (int)b) : 0); return;
    case OP_DHT: b = pop(); a = pop(); push(validPin(a) ? doDht((int)a, (int)b) : 0); return;
    case OP_MILLIS: push((float)(millis() - startMs)); return;
    case OP_MAP: {
      long hi2 = (long)pop(), lo2 = (long)pop(), hi1 = (long)pop(), lo1 = (long)pop(), x = (long)pop();
      push(hi1 == lo1 ? lo2 : (x - lo1) * (hi2 - lo2) / (hi1 - lo1) + lo2);
      return;
    }
    case OP_CONSTRAIN: c = pop(); b = pop(); a = pop(); push(min(c, max(b, a))); return;
    case OP_PRINTN: printNumber(pop()); return;
    case OP_PRINTB: Serial.print(pop() != 0 ? F("true") : F("false")); return;
    case OP_PRINTS: { uint8_t n = fetch(); for (int i = 0; i < n; i++) Serial.write(fetch()); return; }
    case OP_PRINTNL: Serial.println(); return;
  }
  if (op >= OP_LADD && op <= OP_LFIND) { listStep(op); return; }
  vmError(F("unknown step (save the program again)"));
}

int hexDigit(char c) {
  if (c >= '0' && c <= '9') return c - '0';
  if (c >= 'a' && c <= 'f') return c - 'a' + 10;
  if (c >= 'A' && c <= 'F') return c - 'A' + 10;
  return -1;
}

// ---------------------------------------------------------------------------------------
void handle(char *s) {
  char *rest;
  long id = strtol(s, &rest, 10);
  while (*rest == ' ') rest++;
  char cmd = *rest;
  if (cmd) rest++;
  long a = strtol(rest, &rest, 10);
  Serial.print(id);
  Serial.print(' ');
  switch (cmd) {
    case 'V':
      Serial.println(F("CODEAI 6"));
      return;
    case 'G':
      guardMs = a > 0 ? (unsigned long)a : 0;
      Serial.println(F("ok"));
      return;
    case 'Z':
      allOff();
      Serial.println(F("ok"));
      return;
    case 'E': {
      while (*rest == ' ') rest++;
      int n = 0;
      for (;;) {
        int hi = hexDigit(rest[0]);
        if (hi < 0) break;
        int lo = hexDigit(rest[1]);
        if (lo < 0) break;
        if (a + n < 0 || a + n >= (long)EEPROM.length()) { Serial.println(F("err address")); return; }
        EEPROM.update(a + n, (hi << 4) | lo);
        n++;
        rest += 2;
      }
      Serial.println(F("ok"));
      return;
    }
    case 'K': {
      uint16_t n = savedLen();
      if (n > EEPROM.length() - HEADER) n = 0;
      Serial.print(programValid() ? 1 : 0);
      Serial.print(' ');
      Serial.print(n);
      Serial.print(' ');
      Serial.println(crc16(HEADER, n));
      return;
    }
    case 'Q':
      if (!programValid()) { Serial.println(F("err none")); return; }
      Serial.println(F("ok"));
      vmStart();
      return;
    case 'L':
      for (int i = 0; i < 6; i++) {
        if (i) Serial.print(' ');
        Serial.print(analogRead(i));
      }
      Serial.println();
      return;
    case 'X':
      EEPROM.update(0, 0xFF);
      EEPROM.update(1, 0xFF);
      Serial.println(F("ok"));
      return;
  }
  long b = strtol(rest, &rest, 10);
  if (!validPin(a)) { Serial.println(F("err pin")); return; }
  int pin = (int)a;
  switch (cmd) {
    case 'P':
      doPinMode(pin, (int)b);
      Serial.println(F("ok"));
      break;
    case 'D':
      makeOutput(pin);
      digitalWrite(pin, b ? HIGH : LOW);
      Serial.println(F("ok"));
      break;
    case 'W':
      makeOutput(pin);
      analogWrite(pin, constrain(b, 0, 255));
      Serial.println(F("ok"));
      break;
    case 'S':
      if (!doServo(pin, b)) { Serial.println(F("err servos")); break; }
      Serial.println(F("ok"));
      break;
    case 'R':
      Serial.println(doDigitalRead(pin));
      break;
    case 'A':
      if (pin < 14) { Serial.println(F("err pin")); break; }
      Serial.println(analogRead(pin - 14));
      break;
    case 'T':
      doTone(pin, b);
      Serial.println(F("ok"));
      break;
    case 'U':
      if (!validPin(b)) { Serial.println(F("err pin")); break; }
      Serial.println(distanceCm(pin, (int)b), 1);
      break;
    case 'H':
      Serial.println(doDht(pin, (int)b), 1);
      break;
    case 'C': {
      long n = doCount(pin, b == 1);
      if (n < 0) { Serial.println(F("err counters")); break; }
      Serial.println(n);
      break;
    }
    default:
      Serial.println(F("err command"));
  }
}

void setup() {
  Serial.begin(115200);
  Serial.println(F("CODEAI 6 ready"));
  if (programValid()) {
    Serial.println(F("CODEAI running saved program"));
    vmStart();
  }
}

void loop() {
  if (Serial.available()) {
    if (running) vmStop(true); // Studio takes over: the saved program stops, outputs off
    while (Serial.available()) {
      char c = Serial.read();
      if (c == '\n' || c == '\r') {
        if (len > 0) { line[len] = 0; lastMessage = millis(); guardTripped = false; handle(line); len = 0; }
      } else if (len < (int)sizeof(line) - 1) {
        line[len++] = c;
      }
    }
  } else if (running) {
    vmStep();
  }
  checkGuard();
}
