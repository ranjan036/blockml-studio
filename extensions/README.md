# BlockML Studio AI extensions

MIT-licensed extensions for BlockML Studio. All AI runs in the student's
browser (TensorFlow.js for vision, Vosk for speech, plain JavaScript for
text); camera images, sound and typed text never leave the computer, and the
models are served by the studio site itself.

| Extension | Blocks |
|---|---|
| **Face** (`src/face.js`, id `blockmlFace`) | when a face appears · number of faces · [x/y/size/smile/mouth open/head tilt/left eye open/right eye open] of face (n) · face (n) is [smiling/mouth open/eyes closed/tilted left/tilted right]? · [x/y] of [nose tip/eyes/mouth/ears/forehead/chin] of face (n) · face AI is ready? |
| **Hand & Pose** (`src/hands.js`, id `blockmlHands`) | when a hand shows [gesture] · number of hands · [x/y] of [wrist/fingertips] of hand (n) · fingers up on hand (n) · hand (n) shows [open/fist/thumbs up/thumbs down/pointing/victory]? · gesture of hand (n) · which hand is hand (n) · add hand (n) as an example of sign [ ] · train hand signs · hand sign of hand (n) · confidence that hand (n) shows sign [ ] · number of examples of sign [ ] · forget all hand signs · [x/y] of [17 body points] of body · body is visible? · hand AI is ready? |
| **Image Model** (`src/image.js`, id `blockmlImage`) | open the trainer · when camera sees [class] with confidence > (80) · classify camera image · image label · confidence of [class] · label is [class]? · number of photos of [class] · image model is trained? · classify stage drawing · add [stage drawing/camera image] to class [ ] · train the image model |
| **Object Detection** (`src/objects.js`, id `blockmlObjects`) | when camera sees a [object] · detect objects · number of objects · [name/x/y/size/confidence] of object (n) · number of [object] seen · [object] detected? · set minimum confidence to (50) % · object AI is ready? — 80 COCO objects |
| **Voice** (`src/voice.js`, id `blockmlVoice`) | when I hear [word] · start / stop listening · listen only for words (up down …) · listen for any words · what I heard · I heard [word]? · confidence of what I heard · forget what I heard · voice AI is ready? · speak [text] (and wait) — offline speech-to-text (Vosk, `vosk.js` + `models/vosk-small-en/`, fetched with `npm run fetch-voice-models`) and the computer's own voices |
| **Text AI** (`src/text.js`, id `blockmlText`) | open the text trainer · label of text [ ] · confidence that [ ] is [class] · text [ ] is [class]? · number of examples of [class] · text model is trained? · add example [ ] to [class] · train the text model · unkind score of [ ] · [ ] seems unkind? · what the AI reads in [ ] · text AI is ready? — a trainable text classifier and a ready-made kindness check (`text-runtime.js` + `models/text-potion/`, 7.8 MB, no camera or microphone) |
| **Codes & Cards** (`src/scan.js`, id `blockmlScan`) | when camera sees card [card] · card seen · card [card] seen? · number of cards seen · [x/y/size/direction] of card [card] · number of tags seen · [number/x/y/size/direction] of tag (n) · tag number ( ) seen? · QR code text · camera sees a QR code? · [x/y/size/direction] of QR code — QR codes, AprilTags (36h11) and 30 printable recognition cards (`/lessons/printables/`); no model to download |
| **Lens** (`src/lens.js`, id `blockmlLens`) | recognise what the camera sees · what the camera sees · confidence of what the camera sees · [name/confidence] of guess (n) · read text in camera image · text read · number of words read · word (n) of text read · confidence of text read — "what is this?" (MobileNet's 1,000 ImageNet things, the Image Model's model) and printed English text (Tesseract.js, `ocr/` + `models/ocr-eng/`) |
| **Chat AI** (`src/chat.js`, id `blockmlChat`) | ask chat AI [ ] and wait · chat AI's answer · answer was blocked by the safety check? · set chat AI's role to [ ] · forget the conversation · start the chat AI · chat AI is ready? · chat AI download % · use the [small/big] chat model — a chatbot on the graphics chip (WebLLM + WebGPU; Qwen2.5 0.5B by default, 1.5B on request), with our safety check |
| **Weather** (`src/weather.js`, id `blockmlWeather`) | get the weather for [place] · weather place · [temperature/humidity/wind speed/cloud cover/rain] now · weather now · [measure] in (n) hours · weather in (n) hours · rain in the next (n) hours? · weather is ready? · weather problem — real forecasts (MET Norway via `/api/weather`), places from an offline city list |
| **Arduino** (`src/arduino.js`, id `blockmlArduino`) | buttons: Connect Arduino board · Show board · Show Arduino C++ · set up pin (8) as [LEDs/buzzer/vibration motor/pump-relay/output/button/flame/PIR/tilt/input/input pull-up/LDR/potentiometer/soil/thermistor/gas/water-level/line sensor] · digital write pin to [HIGH/LOW] · analog write (PWM) · servo on pin to (90) degrees · play tone (440) Hz on pin · stop tone · set up motor [A/B]: speed pin, direction pins · motor [A/B] [forward/backward/stop] at speed (200) · digital read · analog read · distance in cm: Trig Echo · soil is [dry/wet]? sensor D0 on pin · soil moisture % sensor A0 on pin · millis · map (v) from (0)–(1023) to (0)–(255) · Serial print · real board connected? — an Arduino Uno over USB (Web Serial, Chrome or Edge) running the CODE AI firmware, or a virtual board; see below |
| All vision | turn camera [on/off/on flipped] · set camera transparency to (n) % · show [points/boxes/nothing] on stage · set AI speed to [normal/fast/battery saver] |

Design rule: the AI blocks are the **senses** (numbers, names, yes/no); the
**decisions** are Scratch's own if/else, comparisons, loops and variables.
Faces and hands are numbered from the left of the stage. Left/right always
mean the person's own left/right (the camera is mirrored by default).

### Image Model

**open the trainer** opens a window where students name classes, hold a record
button to take webcam photos, press **Train model** (40 epochs, drawn live as
loss and accuracy), and test the model live. The block waits until the window
is closed. MobileNet v2 turns each photo into 1,280 numbers; a softmax
classifier (`src/features/classifier.js`) learns from them in well under a
second. Only those numbers are saved in the project (TurboWarp's
`extensionStorage`, 1 byte per number), never the photos; opening a project
retrains the model from them. Thumbnails exist only while the window is open.

### Teaching with blocks: drawings and hand signs

The Image Model can learn from the **stage** (pen drawings, sprites, backdrop:
the renderer's snapshot on white) as well as the camera, with `add [stage
drawing/camera image] to class [ ]`, `train the image model` and `classify
stage drawing`. Hand & Pose learns **hand signs** from the 21 hand points
(`handSignFeatures` in `src/features/hand.js`: relative to the wrist, scaled,
left hands mirrored, so a sign taught with one hand works with the other and
anywhere on the stage); the signs' numbers are saved in the project and the
model is trained again when it opens. Starters: `digit-drawer.sb3`,
`hand-signs.sb3`.

### Text AI

Sentences become numbers in plain JavaScript (`src/features/text.js`): words
are cut into the word pieces of the BERT vocabulary, each piece has a ready-made
vector of 256 numbers (Model2Vec **potion-base-8M**, MIT; stored as one byte
per number), and a sentence is the average of its pieces. No TensorFlow.js and
no GPU, so it is instant and works in any browser or WebView. Our tokenizer
gives exactly the same pieces as the original library (checked on 3,000 real
comments).

**open the text trainer** opens a window where students name classes, type (or
paste) example sentences, press **Train model** (60 epochs of the same softmax
classifier as the Image Model) and test sentences live; "The AI reads: …"
shows the word pieces, which is all the AI sees. The example sentences are
saved in the project (`extensionStorage`; TurboWarp only keeps this when the
project uses a Text AI block) and the model is trained again when the project
opens. `add example [ ] to [class]` and `train the text model` do the same from
code, e.g. from a list. About 8 examples per class work well for moods and
topics. Limits worth teaching: word order is ignored, so "I am not happy" is
"happy"; and nonsense is still cut into pieces and gets some label.

The **kindness check** (`unkind score of [ ]`, 0–100; `seems unkind?` is
score ≥ 50) is a small model on the same vectors plus one learned weight per
word piece (`models/text-potion/kindness.bin`, 116 KB), trained by
`scripts/train-kindness.mjs` on Civil Comments (CC0, ~900,000 public comments
rated by people) plus the hand-written sentences in
`scripts/kindness-phrases.mjs`: how children are unkind (leaving someone out,
put-downs), and that saying who someone is (a religion, a colour, a
disability) is not unkind. Models trained on online comments alone flag words
like "Muslim" or "gay" by themselves; ours is trained and then adjusted so that
none of those words is flagged on its own, and the script reports it on
sentences it never trained on. It still makes mistakes in both directions
(sarcasm and spelling tricks are missed; "I hate Mondays" is a false alarm):
that is the lesson of Game 8, and the reason the block gives a number and the
student's code decides.

### Codes & Cards

QR codes (jsQR) and AprilTags of the 36h11 family (js-aruco2's `cv.js` and
`aruco.js` plus its AprilTag code list; the LGPL `posit*.js` files are not
used) are read in plain JavaScript inside the vision runtime, about 7 times a
second (one pass takes ~50 ms on a laptop). The camera picture is read
unmirrored at 640×480, because a mirrored code can't be read; places and
directions are then given as the stage shows them (`src/features/scan.js`,
unit-tested). A tag is accepted with at most 3 of its 36 squares misread: 0
false tags in 120 test images full of random black-and-white squares. Tags read
from about 25 camera pixels wide (with normal camera blur).

The **recognition cards** are tags 0–29 with a name (`go`, `stop`, `left`,
`right`, `forward`, `back`, `turn around`, `jump`, `0`–`9`, and 12
pictures). `starters/build-printables.mjs` draws the printable cards, tags
100–111 and six QR codes with the same libraries (QR codes with
qrcode-generator). `vite.config.js` wraps js-aruco2's script files, which put
their objects on `this`, so they can be bundled.

### Lens

**recognise what the camera sees** asks MobileNet v2 (already served for the
Image Model) for its top 5 of the 1,000 ImageNet things; names keep the first
synonym ("tabby, tabby cat" → "tabby"). About 20 ms once loaded.

**read text in camera image** runs Tesseract.js 7 (Apache-2.0) in a Web Worker
on the unmirrored 640×480 camera picture, with the fast English model from
tessdata_fast (Apache-2.0, 2 MB gzipped; `npm run fetch-ocr-model`). The engine
with SIMD is used where the browser has it, else the plain one (both served,
3.9 MB each). The first read loads ~6 MB; later reads take ~0.1–0.5 s. The
GUI build copies `ocr/` without minifying it (see `gui/webpack.config.js`).

### Chat AI

`chat-runtime.js` (small) loads `chat-engine.js` (WebLLM 0.2.85, Apache-2.0,
~6 MB) on first use; the engine runs in the page because in a Web Worker it was
about three times slower in our tests. The model weights come from the mlc-ai
repositories on Hugging Face and the compiled model code from MLC's
binary-mlc-llm-libs on GitHub (we don't host them: up to 111 MB per file); the
browser keeps them. Default model: Qwen2.5 0.5B (276 MB; 1–2 s per answer on
the test laptop), `use the big chat model` switches to Qwen2.5 1.5B (840 MB;
better and safer on its own, but 6–28 s per answer once the laptop was warm).
Without WebGPU the blocks answer with a message saying so.

Safety (`src/features/chat-safety.js`, unit-tested): questions about weapons,
violence, self-harm, drugs and alcohol, adult content and crime, and questions
with personal details (phone numbers, addresses, passwords, emails), never
reach the model; self-harm gets a caring reply with India's Tele-MANAS helpline
(14416). Answers are checked for the same topics and with the Text AI kindness
check. The model also gets safety rules before the student's role. Blocked
exchanges are not kept in the conversation.

### Weather

A place name ("Guwahati", "Aurangabad, Bihar", "Bombay", "Paris, France" or
"26.2, 91.7") is found in `models/weather-cities/cities.json` (5,727 places:
every Indian town over 15,000 people, every city over 300,000 and every capital,
from GeoNames, CC BY 4.0; `npm run build-cities`). The forecast comes from MET
Norway's Locationforecast (free, CC BY 4.0) through our proxy `api/weather.js`
(a Vercel function, copied in `gui/api/` — whichever folder the Vercel project
uses): MET asks browsers and apps not to call it directly, so the proxy names
itself, rounds places to ~1 km and lets the CDN cache answers for 30 minutes,
and returns 48 hours of hourly data. Only the place is sent.

## How it works

- `src/face.js`, `src/hands.js` — the extensions (TurboWarp "unsandboxed"
  format). BlockML Studio trusts its own `/extensions/` folder.
- `src/runtime/index.js` → `vision-runtime.js` — shared by both extensions:
  TensorFlow.js (WebGPU, else WebGL), the camera settings, and one background
  loop per model on the latest camera frame. Blocks read cached results and
  never wait. A model runs only while its blocks were used in the last 3 s.
- `src/features/` — the geometry that turns keypoints into block values
  (smile, eyes, fingers up, gestures). Unit-tested in `test/`. **Tuning
  constants** (e.g. what counts as a full smile) are at the top of
  `src/features/face.js`.
- `models/` — the TF.js models, downloaded once by `npm run fetch-models`
  (Apache-2.0; see `models/NOTICE.txt`). `npm run fetch-text-model` repacks the
  text model and `npm run train-kindness` trains the kindness check on it
  (downloads ~235 MB of comments into `.cache/`, about 10 minutes); both
  results are committed.
- `src/text.js`, `src/runtime/text.js` → `text-runtime.js` (bundled by
  esbuild in `scripts/assemble.mjs`), `src/features/text.js` — Text AI.
- `starters/` — builds the starter projects (`/starters/*.sb3` on the site).

## Build and test

```
npm ci
npm test          # unit tests (geometry, classifier, text)
npm run build     # -> dist/, copied into ../gui/static/extensions and ../gui/static/starters
```

`STARTER_BASE=http://localhost:3111/extensions/ node starters/build-starters.mjs`
builds starters that load the extensions from a local server.

### Arduino (Fundamental Robotics, sessions 42–51)

Blocks are named like the Arduino C++ they stand for, and **Show Arduino C++** turns the
sprite's "when green flag clicked" script into a sketch for the Arduino IDE
(`src/runtime/arduino/cpp.js`): blocks before `forever` become `setup()`, the inside of
`forever` becomes `loop()`, `set up pin` becomes a named `const int` plus `pinMode`,
servos get `#include <Servo.h>` and `attach`, the distance block a `readDistanceCm`
helper. Every lesson program is compiled with arduino-cli in the tests.

- **Real board**: Web Serial at 115200 baud talks to the **CODE AI firmware**
  (`firmware/codeai-board/codeai-board.ino`, a one-line-per-command protocol; the built
  `firmware/codeai-board.hex` is committed, rebuild with `npm run build-firmware`, which needs
  arduino-cli). **Prepare board** installs it from the browser over the Uno's bootloader
  (STK500, `src/runtime/arduino/stk500.js`; 115200 then 57600 baud; CH340 clones answer
  slowly, so each sync waits 600 ms). Opening the port restarts the Uno; Studio waits for
  "CODEAI 1 ready". Stopping the project turns every output LOW.
- **Virtual board** (no board, or a phone): the Arduino panel draws LEDs, the buzzer
  (with sound), servos, and gives switches and sliders for the flame sensor, buttons,
  analog pins and the HC-SR04 ("nothing in front" = no echo = 0).
- **Tests**: `test/firmware.test.js` runs the real firmware in a simulated Uno (avr8js,
  `test/sim/uno.mjs`) with software parts; `test/arduino-cpp.test.js` checks (and with
  `ARDUINO_CLI` set, compiles) the C++; `test/browser/arduino-e2e.mjs` drives the real
  editor in headless Chrome with a fake Web Serial port whose board is the simulated Uno
  plus a JS bootloader (`test/sim/fake-serial.mjs`); `scripts/board-test.mjs COM5`
  installs and checks the firmware on a real Uno with nothing wired.
- Phone apps can't use USB, so the app exporter refuses Arduino projects with that reason.
- C++ also covers My Blocks (→ `void` functions with `int`/`bool` parameters), `millis()`
  (variables that hold it become `unsigned long`), `map()`, `tone()`/`noTone()`, motor
  drivers (named `MOTOR_A_EN/IN1/IN2` pins, three lines per direction), `randomSeed()` on a
  free analog pin when "pick random" is used, and "stop this script" → `return;`.
- **Virtual car** (`src/runtime/arduino/car.js`, button **Add virtual car**): a sprite named
  "Car" driven by motor A (left wheel) and motor B (right wheel) — differential steering,
  120 cm/s at speed 255, gear motors stall below PWM 60, 1 stage pixel = 1 cm. In virtual mode
  the distance block measures from the car's nose to the nearest "Wall…"/"Obstacle…" sprite or
  the stage edge (no echo beyond 4 m); driving into one is a crash (it stops, the Serial
  Monitor says so). The car also mirrors the motors when a real board is connected.
- **Line sensors on the car**: pins set up as "line sensor (IR)" (five, A0–A4) sit in a row on
  the car's nose, A0 on the right … A4 on the left, and read the stage under them through the
  renderer (`extractColor`): a dark line ≈ 950, the light floor ≈ 50-90 — draw any track as a
  backdrop. The car is drawn at 50% (32 × 24 cm) and its geometry scales with its size;
  collisions use Scratch's own pixel-accurate "touching".
- C++ lists: a Scratch list is an `int`/`float` array of 20 with a `…Length` counter (add,
  delete all, replace, item, length; items count from 1 in Scratch, from 0 in C++);
  "floor of (a / b)" with whole numbers is integer division, `mod` of decimals is `fmod`;
  `constrain` block; repeat counters never reuse a student's variable name.
- Firmware 2 adds `T pin hz` (tone; 0 = noTone); Studio asks to update older boards. After the
  last servo is detached it gives Timer1 back to `analogWrite` (pins 9/10), switching off the
  Servo library's leftover interrupt and resetting the counter.
