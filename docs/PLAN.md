# BlockML Studio — Scratch editor with AI blocks (Vision first) — Plan

*Status: S0, S1 complete; S2 (Face, Hand & Pose, §11), S3 (Image Model, §12) and S4 (Object Detection, §13) built and tested with test cameras, awaiting a real-camera classroom check. Live at https://studio.blockml.codeai.ltd.*

## 1. Goal

A free, open-source, PictoBlox-style editor for CODE AI students: **every
standard Scratch block**, plus **AI block categories** whose models run
entirely on the student's laptop. That means no per-use cost and no camera
images leaving the device. The AI blocks are designed so that using them
**requires real coding**: decisions, comparisons, loops, variables and lists.

Decisions already made:

| Decision | Choice |
|---|---|
| Base | TurboWarp editor (fork), all Scratch blocks kept |
| License | Open source; the editor is **GPL-3.0** (inherited from TurboWarp's GUI) |
| Where | A **separate site**, `studio.blockml.codeai.ltd`, linked from BlockML |
| First AI area | **Vision AI**. Voice AI and the rest get their own plan later |
| Hardware | CODE AI laptops: Intel Core i5, 8 GB RAM, 512 GB SSD, Chrome |
| Cost to students | Free; no accounts; projects saved as `.sb3` files on the laptop |

## 2. What students see

The Scratch editor they know (stage, sprites, costumes, sounds), branded
**BlockML Studio**, with all standard categories: Motion, Looks, Sound,
Events, **Control**, Sensing, **Operators**, **Variables, Lists**, My Blocks.
The standard extensions (Pen, Music, Video Sensing, Text to Speech, Translate)
also stay. Existing Scratch 3 projects open unchanged.

Added under **Extensions** (the "+" button), each with its own colour and
category like any Scratch extension:

| Extension | What it does |
|---|---|
| **Image Model** | Students train their own image classifier from webcam photos |
| **Object Detection** | Finds 80 everyday objects (person, cup, phone, book…) |
| **Face** | Finds faces, where they are, smile, mouth open, head tilt |
| **Hand & Pose** | Hand keypoints, fingers up, simple gestures; body keypoints |

Header extras: **Export to Android app** (reuses the existing exporter, see
milestone S6), links to starter projects, and a link back to BlockML (the
data-science ML tool).

## 3. Design rule for AI blocks: the AI is the senses, the student writes the brain

Most AI blocks are **reporters** (a number or a name) or **booleans**
(yes/no). Nothing happens until the student combines them with Scratch's own
Control, Operators, Variables and Lists blocks. Each extension also has **one
or two beginner hat blocks** (`when camera sees …`), so a first lesson works
in minutes. Later lessons deliberately replace them with `forever` + `if`.

Scratch block shapes below: **hat** (starts a script), **command** (does
something), **reporter** (round, a value), **boolean** (hexagon, yes/no).

### 3.1 Image Model (train your own)

| Block | Shape | Teaches |
|---|---|---|
| `open the trainer` | command | Opens the training window (below) |
| `classify camera image` | command | That a model must be *run*: an explicit step |
| `(image label)` | reporter | The result as a value, stored in variables |
| `(confidence of [class ▼])` | reporter, 0–100 | **Thresholds**: `if confidence > 80` |
| `<label is [class ▼]?>` | boolean | **if / else** |
| `when camera sees [class ▼] with confidence > (80)` | hat (beginner) | Events |
| `(number of photos of [class ▼])` | reporter | Training data size |

**Trainer window.** The student adds classes ("Apple", "Banana", "Nothing"),
then holds a button to capture webcam photos for each. **Train** shows
*epochs*, *loss* and *accuracy* live, so students see the model learning. They
can then test live before closing the window. This connects directly to
BlockML's ML lessons: training data, epochs, overfitting, the "nothing" class.

How it works: a frozen MobileNet turns each photo into a feature vector (an
*embedding*), and we train a small softmax classifier on those vectors in
plain JavaScript (a few hundred parameters per class, trains in seconds).
**The trained model and the embeddings, not the photos, are saved inside the
`.sb3`**, so a project carries its model and can be retrained after adding
photos. Photos are kept only while the trainer is open.

### 3.2 Object Detection

| Block | Shape | Teaches |
|---|---|---|
| `detect objects` | command | Running a model |
| `(number of objects)` | reporter | **Loops**: `repeat (number of objects)` |
| `(name of object (i))`, `(x of object (i))`, `(y of object (i))`, `(size of object (i))` | reporters | Indexing with a counter variable |
| `(confidence of object (i))` | reporter | Thresholds, filtering |
| `(number of [person ▼] seen)` | reporter | Counting |
| `<[cup ▼] detected?>` | boolean | Decisions |
| `when camera sees a [person ▼]` | hat (beginner) | Events |

Object positions are in stage coordinates (−240…240, −180…180), so sprites can
`go to x: (x of object 1) y: (y of object 1)`.

### 3.3 Face

| Block | Shape | Teaches |
|---|---|---|
| `(number of faces)` | reporter | Loops over faces |
| `(x / y / size of face (i))` | reporters | Coordinates |
| `(smile amount of face (i))`, `(mouth open amount …)`, `(head tilt …)` | reporters, 0–100 or degrees | Comparisons, thresholds, **variables** ("smile timer") |
| `<face (i) is smiling?>` | boolean | Decisions |
| `(x / y of [nose tip ▼] of face (i))` | reporter | Face filters: sprite glasses on the eyes |
| `when a face appears` | hat (beginner) | Events |

Smile/mouth values are computed from face keypoints with simple geometry
(documented, so advanced students can see how the "AI feature" is made from
numbers).

### 3.4 Hand & Pose

| Block | Shape | Teaches |
|---|---|---|
| `(number of hands)` | reporter | Loops |
| `(x / y of [index fingertip ▼] of hand (i))` | reporter | Coordinates, Pen drawing |
| `(fingers up on hand (i))` | reporter, 0–5 | Numbers → decisions (rock/paper/scissors) |
| `<hand (i) is [open ▼ / fist / thumbs up / pointing / victory]?>` | boolean | if / else-if chains |
| `(x / y of [left wrist ▼] of body)` | reporter | Movement games |
| `when hand shows [thumbs up ▼]` | hat (beginner) | Events |

### 3.5 Shared blocks (in each vision extension)

- `turn camera [on ▼ / off / on flipped]`, `set camera transparency to (50)`:
  the same camera and stage video layer as Scratch's Video Sensing.
- `show [boxes ▼ / keypoints / nothing] on stage`: optional overlay, for
  seeing what the model sees.
- `set detection speed to [normal ▼ / fast / battery saver]`.

### 3.6 Starter projects and lesson cards (teacher pack)

Each comes as a ready `.sb3` plus a one-page lesson card (goal, blocks,
concept, challenge). Several have a **"fix the bug"** version with a wrong
threshold or a loop that miscounts.

| # | Project | AI | Coding concepts |
|---|---|---|---|
| 1 | Smile meter | Face | if/else, comparisons |
| 2 | Face filter (glasses follow your eyes) | Face | coordinates, forever loop |
| 3 | Fruit sorter | Image Model | training data, if/else-if chains, confidence thresholds |
| 4 | Rock–paper–scissors vs computer | Hand | random numbers, variables, a My Block for the winner |
| 5 | Air drawing | Hand | Pen, coordinates, state (pen up/down by gesture) |
| 6 | Object counter | Object Detection | repeat loop with counter, lists |
| 7 | Classroom helper ("Is anyone at the desk?") | Object Detection | events vs polling, timers |
| 8 | Exercise counter (squats) | Pose | state machine with variables |

## 4. Architecture

```
 studio.blockml.codeai.ltd  (static site on Vercel, GPL-3.0 repo)
 ┌──────────────────────────────────────────────────────────────┐
 │ BlockML Studio = fork of TurboWarp scratch-gui (rebranded)    │
 │   + TurboWarp scratch-vm (unmodified npm dependency)          │
 │   + our AI extensions (separate package, MIT)                 │
 │        ├─ vision runtime: shared camera frame, one inference  │
 │        │   loop per enabled model, results cached per frame   │
 │        ├─ TensorFlow.js models (lazy-loaded, cached)          │
 │        └─ trainer window (Image Model)                        │
 │   + Export to Android app (from BlockML's src/export/apk, MIT)│
 └──────────────────────────────────────────────────────────────┘
      model files: served from the studio site itself (no third-party hosts)
```

- **Fork only the GUI.** TurboWarp's `scratch-gui` (GPL-3.0) is forked for
  branding, the extension library entries, the trainer window and the
  Android export button. `scratch-vm` (MPL-2.0) stays an unmodified
  dependency. Our extensions are loaded as trusted extensions through the
  GUI's security manager, which our fork controls.
- **Extensions are a separate MIT package** so they could also be used in
  plain TurboWarp. Projects store the extension's URL, as TurboWarp does for
  custom extensions.
- **Blocks never wait for AI.** A background loop runs each *enabled* model
  on the latest camera frame (e.g. 15–30 times a second, only while a script
  uses it) and caches the results; reporters read the cache instantly. This
  keeps Scratch at 30 fps and makes values consistent within a frame.
- **Lazy loading.** A model is downloaded only when its extension is added
  and first used, then cached by the browser (HTTP cache + service worker),
  so the second class period starts instantly and works offline.
- **Keep up with TurboWarp**: rebase the fork on TurboWarp's `develop`
  branch periodically (a documented, scripted process).
- **Branding.** Remove TurboWarp's name and logo from the UI; credit TurboWarp
  and the Scratch Foundation (not endorsed) in About. The GPL source link is
  in the About page and footer.

### 4.1 Models

| Extension | Model (all TensorFlow.js, Apache-2.0) | Approx. download |
|---|---|---|
| Image Model | MobileNet (feature vectors) + our softmax head | ~5–15 MB (variant chosen in S0) |
| Object Detection | COCO-SSD (80 classes) | ~5–25 MB (lite vs. full, chosen in S0) |
| Face | Face Landmarks Detection (face mesh, TF.js runtime) | ~3–10 MB |
| Hand & Pose | Hand Pose Detection (TF.js runtime); MoveNet for pose | ~5–15 MB |

**Why not MediaPipe Tasks?** It's excellent and Apache-2.0, but its privacy
notice says the Tasks APIs "send metrics about the performance and
utilization of the APIs … to Google" (not the images), with no documented
opt-out, and the app must get users' informed consent. For a children's
platform that promises nothing leaves the laptop, we use TensorFlow.js
runtimes. **S0 verifies this by recording all network traffic** while every
model runs. The exact sizes and variants above are chosen in S0 by
measurement.

### 4.2 Privacy (children)

- Camera frames are processed in the page and never sent anywhere; no
  analytics or tracking on the studio site.
- Trained models are saved as numbers (embeddings and weights), not photos.
- Projects live only as files on the laptop (no accounts, no cloud storage).
- The studio's privacy note says this in plain words for parents and teachers.

## 5. Milestones

| # | Milestone | Exit criterion |
|---|---|---|
| S0 | **Benchmark + decisions** | A test page opened once on a CODE AI laptop measures load time, frames/second and memory for each candidate model (alone, and two together while a Scratch project runs), and records all network requests. Chooses model variants. DNS for the subdomain arranged. |
| S1 | **Studio editor live** | TurboWarp GUI fork rebranded as BlockML Studio, deployed at the studio subdomain from a public GPL-3.0 repo; opens/saves existing `.sb3` projects; all standard blocks and extensions work; linked from BlockML. |
| S2 | **Vision runtime + Face + Hand & Pose** | Shared camera, per-frame result cache, the blocks in §3.3–3.4 and §3.5, overlay; starter projects 1, 2, 4, 5 work on a CODE AI laptop at target speed. |
| S3 | **Image Model + trainer** | Trainer window (classes, capture, train with live epochs/loss/accuracy, live test); blocks in §3.1; model saved inside the `.sb3` and restored on open; starter project 3. |
| S4 | **Object Detection** | Blocks in §3.2; starter projects 6, 7. |
| S5 | **Teacher pack** | All 8 starter projects + lesson cards + "fix the bug" versions; teacher guide for the studio; privacy note. |
| S6 | **Android export for AI projects** | "Export to Android app" in the studio; the app shell gains camera permission (asked when a game first uses the camera) and bundles the AI extension code + models the project uses; tested on a phone. (The current exporter rejects custom extensions; this milestone adds an allow-list for our own.) |

Targets for S2–S4, to confirm in S0: each vision model at **≥ 15 inferences
per second** on the CODE AI laptop while a Scratch project runs at 30 fps,
and total page memory comfortably inside 8 GB with two vision extensions in
use.

After S6: a separate plan for **Voice AI** (train your own sounds, offline
speech-to-text in English and Hindi, text-to-speech), then face recognition,
text AI, and BlockML's data-science ML as blocks.

## 6. Risks

| Risk | Mitigation |
|---|---|
| Laptop graphics drivers make TF.js's WebGL backend slow | S0 measures WebGL vs WASM backends; pick per model; "battery saver" speed setting |
| TurboWarp GUI fork drifts from upstream | Keep changes small and isolated; scripted rebase; pin versions |
| Model accuracy disappoints (lighting, Indian classroom settings) | Choose variants in S0 with real classroom tests; lessons teach *why* AI fails (a good lesson in itself) |
| Big downloads on school Wi-Fi | Lazy loading + service-worker cache; a teacher "pre-load all models" button |
| Webcam permission confusion | Clear first-use prompt and help text; camera shared across extensions |
| Students' faces in projects | Only numbers are stored; no photos in `.sb3`; guidance in lesson cards |

## 7. Decisions (2026-09-25)

1. Subdomain `studio.blockml.codeai.ltd`: approved. Still needed before S1
   goes live: a CNAME record to Vercel from whoever manages codeai.ltd's DNS.
2. Code lives in a new public GitHub repo, `blockml-studio`.
3. Lesson cards: English only.
4. S0 benchmark: a CODE AI laptop opens the benchmark link and sends back
   the results file.

## 8. S0 results — first laptop run (2026-09-25)

**Laptop:** CODE AI laptop, Chrome 153, 8 CPU threads, Intel Iris Xe
graphics; WebGL, WASM and **WebGPU** all available. Full test (30 runs per
model), results file received 2026-09-25.

| Model | Best engine | Speed | Download |
|---|---|---|---|
| MobileNet v2 1.0 (Image Model features) | WebGPU | 60/s | 13 MB |
| MobileNet v2 0.5 | WebGPU | 64/s | 8 MB |
| COCO-SSD lite (Object Detection) | WebGL | 27/s (WebGPU 16/s) | 18 MB |
| COCO-SSD full | WebGL | 17/s | 65 MB |
| Hands lite | WebGPU | 30/s (WebGL only 9/s) | 2 MB |
| Hands full | WebGPU | 20/s | 3.5 MB |
| MoveNet Lightning (pose) | WebGL / WebGPU | 58–60/s | 0.6 MB |
| Face mesh | — | **invalid, see below** | 1.6 MB |

- Face + Hand together next to a simulated 30 fps project: 10.5 AI frames/s
  on WebGPU with the project steady at 30 ticks/s (worst pause 44 ms); WASM
  starves the project (9 ticks/s), so WASM is fallback only.
- Image Model: 90 webcam photos → features in 3.0 s; 50 epochs of the
  softmax head in **0.21 s**.
- Memory: under 300 MB in every test.
- **Network:** only the benchmark's own site and `storage.googleapis.com`
  (model file downloads) — no telemetry. From S1 the models are self-hosted,
  so the studio will contact only its own site.
- **Bug found:** the face model found no face in any run. Cause: the face
  and hand models read the input size from the `<video>` element's
  `width`/`height` attributes, which are 0 unless set. Reproduced with a
  photo fed as the camera and fixed (the benchmark now sets them). **The
  studio must set them too** on the camera video it passes to models. Face
  timings (and possibly hand timings on WASM/WebGPU) must be re-measured.

**Provisional choices** (confirmed after the re-run): WebGPU as the default
engine with WebGL fallback; MobileNet v2 1.0; COCO-SSD lite; Hands lite;
MoveNet Lightning. When two vision extensions run at once, each gets about
10 updates/second (acceptable for games); a single extension runs at 20–60/s.

## 9. S0 results — re-run with the fix, and decisions (2026-09-25)

Same CODE AI laptop (Iris Xe), full test, every model now finds its target
in every run (face 30/30, hands 30/30 on all engines).

| Model | WebGL | WASM | **WebGPU** | Choice |
|---|---|---|---|---|
| MobileNet v2 1.0 (Image Model) | 47/s | 18/s | **57/s** | ✅ |
| MobileNet v2 0.5 | 40/s | 36/s | 63/s | — (1.0 is fast enough and more accurate) |
| COCO-SSD lite (Object Detection) | 28/s | 7/s | **17/s** | ✅ |
| COCO-SSD full | 18/s | 3/s | 12/s | — (too slow, 65 MB) |
| Face mesh | 25/s | 25/s | **22/s** | ✅ |
| Hands lite | 12/s | 12/s | **31/s** | ✅ |
| Hands full | 9/s | 6/s | 14/s | — |
| MoveNet Lightning (pose) | 42/s | 15/s | **44/s** | ✅ |

- Face + Hand together, both finding their target, next to a 30 fps project:
  **8.6 AI frames/s on WebGPU**, project steady (30.3 ticks/s, worst pause
  56 ms). WebGL 6.4/s. WASM starves the project (4 ticks/s, 0.9 s pauses).
- Image Model training: 90 photos → features in 3.0 s, 50 epochs in 0.38 s.
- Network: unchanged — only the page's own site and model downloads.
- Run-to-run variation is noticeable (WASM was ~2× slower than in the first
  run; WebGPU stayed consistent), another reason to prefer WebGPU.

**Decisions**

1. **Engine: WebGPU**, falling back to WebGL, then WASM (with an on-screen
   "this computer is slow for AI" note). One engine for all models: WebGPU
   wins decisively for Hands (31/s vs 12/s) and Image Model, and is
   acceptable for Object Detection (17/s).
2. **Models:** MobileNet v2 1.0, COCO-SSD lite, Face mesh (no iris
   refinement), Hands lite, MoveNet SinglePose Lightning. Total download if a
   student uses all of them: about 36 MB, cached after the first time.
3. **Speed targets revised:** one vision extension ≥ 15 updates/s (met by all
   five on WebGPU); **two at once ≈ 8–9 updates/s each** today. In S2 we try
   running the two models concurrently instead of one after the other, and a
   smaller camera input, to raise that; lesson projects use one vision
   extension at a time.
4. **Camera video:** set the `<video>` element's `width`/`height` attributes
   to the stream's size before passing it to any model (§8 bug).

**S0 status:** complete, except DNS for `studio.blockml.codeai.ltd`, which is
needed only when S1 goes live.

## 10. S1 progress (2026-09-25)

TurboWarp `scratch-gui` imported into `gui/` with `git subtree` (TurboWarp
commit `25c11c6`), rebranded, and stripped of TurboWarp's online services.
Every change is listed in `gui/BLOCKML.md` and marked `blockml:` in the code.

Checked in headless Chrome against the production build:
- Loads the default project; opens a real `.sb3` via `?project_url=`; runs it.
- Extension library: all standard Scratch extensions + TurboWarp's Custom
  Reporters and its own blocks; no gallery, no Face Sensing, no Custom Extension.
- Network: loading the editor contacts only our own site; the sprite library
  loads pictures from `cdn.assets.scratch.mit.edu` (as every Scratch-based
  editor does). Privacy page updated to say exactly this.
- Bug found and fixed while testing: disabling project-by-ID loading also
  blocked the built-in default project (ID `0`); ID `0` is now loaded
  directly from memory.

**To go live:** import the repo into Vercel with Root Directory `gui`
(`gui/vercel.json` has the build settings), add the domain
`studio.blockml.codeai.ltd`, and add the DNS record Vercel shows.

**Deployed (2026-09-25):** Vercel project `blockml-studio` (team
`ranjan036s-projects`), auto-deploys `main`. Live at
https://blockml-studio.vercel.app — `/` redirects to `/editor` (clean URLs: `.html` is hidden, old `.html` links redirect).
Checked live: default project loads, all block categories, service worker
registers, and the editor contacts only its own site.

Deployment notes:
- The project was imported with the repo root as Root Directory, so a root
  `vercel.json` builds `gui/` (`gui/vercel.json` is the same config for a
  project whose Root Directory is `gui`).
- `/` must be a **redirect**, not a rewrite: Vercel serves existing files
  before rewrites, and `build/index.html` (TurboWarp's player homepage) exists.
- A second, duplicate Vercel project (`blockml-studio-q46o`) was also created
  on import; its builds fail. To be deleted in the Vercel dashboard.

**Live on the real domain (2026-09-26):** `studio.blockml.codeai.ltd` added
to the Vercel project; GoDaddy CNAME `studio.blockml` →
`4bac9b909927b934.vercel-dns-017.com`; certificate issued by Vercel within
minutes. The duplicate project `blockml-studio-q46o` was deleted.

Still open from the S1 exit criterion: a link to the studio from BlockML
(blockml.codeai.ltd) — a small change in the BlockML repo.

## 11. S2 — Face and Hand & Pose (2026-09-26)

**Built** (`extensions/`, MIT; see `extensions/README.md`):
- Shared vision runtime (`vision-runtime.js`, 2.5 MB / 435 KB gzip):
  TF.js core + converter + WebGL + WebGPU (WASM dropped: S0 showed it starves
  the project, and every target browser has WebGL). One background loop per
  model on Scratch's own camera frame (480×360, same mirroring as the stage),
  so AI coordinates are stage coordinates. A model runs only while its blocks
  were used in the last 3 s; blocks read cached results and never wait.
  Camera turns on automatically the first time an AI block needs it.
- Models self-hosted at `/extensions/models/` (Apache-2.0, 9.8 MB total,
  loaded only when used): face detector + face mesh, hand detector + landmarks
  (lite), MoveNet Lightning.
- **Face** and **Hand & Pose** extensions; blocks as in §3.3–3.5 with these
  changes: face properties and points are dropdowns on one reporter each
  (`[smile ▼] of face (1)`, `[x ▼] of [nose tip ▼] of face (1)`); added
  `gesture of hand (n)`, `which hand is hand (n)`, `thumbs down`, and
  `face/hand AI is ready?`. Body pose lives in Hand & Pose.
- Library: both at the top with an **AI** filter; the studio trusts only its
  own `/extensions/` (TurboWarp's extension site now asks first).
- Starter projects (generated by `extensions/starters/`, served at
  `/starters/`): smile-meter, face-filter, rock-paper-scissors, air-drawing.

**Left/right:** always the person's own. MediaPipe hand labels already assume
a mirrored image; face-mesh and MoveNet labels follow a normal photo, so the
runtime swaps them when the camera is mirrored (unit-tested).

**Tested** in headless Chrome with a public-domain portrait as the camera:
extensions load from the library without a prompt; models ready in ~3 s from
our own site (no other hosts); face found with smile 63 → "smiling", level
head, eyes open; body pose shoulders on the correct sides. Starters:
smile-meter says "Great smile! 63%"; face-filter puts the sunglasses on the
eyes at the right size/angle; rock-paper-scissors and air-drawing run.
Bug found and fixed: with no hand in view, "fingers up" is 0, so
rock-paper-scissors read "rock" — the project now checks the number of hands
first (a useful lesson in itself). 9 geometry unit tests.

**Not yet verified:** hands (no test image with a hand; logic unit-tested,
model loads and runs), speed on the CODE AI laptop with a real webcam, and the
smile/eye/gesture thresholds with real students — the constants are at the top
of `extensions/src/features/face.js` and `hand.js`.

## 12. S3 — Image Model (2026-09-26)

**Built** (`extensions/src/image.js`, `src/features/classifier.js`):
- Blocks as planned in §3.1, plus `image model is trained?` and the camera
  blocks. The class menu lists the student's own class names (and accepts
  variables).
- **Trainer window**: live camera; one row per class (name, photo count, last
  8 thumbnails, *Hold to record* — about 8 photos/second — or Enter/Space for
  one photo, Clear, Delete); *+ Add a class*; *Train model* runs 40 epochs, one
  per frame, with a live loss/accuracy chart; then live confidence bars.
  `open the trainer` waits until the window is closed.
- **Model**: MobileNet v2 (1.0, 224; self-hosted, Apache-2.0, 13.3 MB, loaded
  only when the Image Model is used) → 1,280 features → softmax classifier in
  plain JS. Saved in the project via TurboWarp's `extensionStorage`: class
  names + features at 1 byte each (~1.7 KB of text per photo), **never
  photos**. Opening a project retrains from the saved features.
- Starter **fruit-sorter.sb3**: comes with empty Apple/Banana/Nothing classes;
  if untrained it asks for photos and opens the trainer, then sorts with an
  if/else-if chain on `confidence of … > 80`.

**Tested** in headless Chrome with a fake camera alternating a portrait and a
blue/yellow scene every 1.5 s: the starter's classes appear in the trainer;
70 photos recorded (36/34); trained to 100% on them; live test bars match the
camera 12/12; classify matches the camera 29/29 at 100% confidence; after
save + reopen the model comes back and classifies again; only our own site is
contacted. 12 unit tests (classifier learns, loss falls, saved features still
train a working model).

**Bugs found and fixed:** the trainer's text boxes inherited the editor's dark
theme (now always light); the thumbnail was captured a moment after the photo
the model learned from, so it could show the wrong scene — one snapshot is now
both learned and shown.

**Not yet verified:** real objects on a real webcam (how many photos students
need, lighting), and *Hold to record* with a real mouse (the keyboard path was
tested).

## 13. S4 — Object Detection (2026-09-26)

**Built** (`extensions/src/objects.js`): COCO-SSD lite (self-hosted,
Apache-2.0, 17.2 MB, loaded only when used), 80 object kinds ("person" first,
the rest A–Z in menus; menus accept reporters). Blocks as in §3.2, with the
object's properties as one dropdown reporter (`[name ▼] of object (1)`,
including confidence), plus **`set minimum confidence to (50) %`** — objects
count, and are drawn, only at or above it (the runtime keeps guesses down to
20%), so students can see the threshold trade-off themselves. `detect objects`
runs the model once; the `when camera sees a [object]` hat detects in the
background. Overlay: labelled boxes.

Starters: **object-counter.sb3** (a `repeat (number of objects)` loop with a
counter fills a list shown on the stage) and **classroom-helper.sb3** (an
event script — *when camera sees a person* → hello — next to a polling loop
that uses the timer to count how long the desk has been empty).

**Tested** with a NASA public-domain photo of an astronaut holding a laptop
as the camera: person found at 77%; object-counter lists "person – 77%" and
says "Objects I can see: 1. People: 1"; with the minimum lowered to 15% it
also lists a (wrong) "cell phone – 20%" — a ready-made lesson on thresholds.
The laptops were not recognised at any confidence (rugged laptops held like
tablets are an unusual view for this small model); classroom desks with
ordinary laptops, cups and books are what it was trained on.

**Not yet verified:** real classroom objects on a real webcam; the
classroom-helper's "desk empty" path (needs a camera where the person leaves).

## 14. S6 — AI games as Android apps (2026-09-27)

BlockML's "Make an app" exporter takes AI projects: it adds the vision runtime,
the extension files and only the models the project uses, and uses a template
app that may ask for the camera. File → "Make an Android app…" hands the
current project to blockml.codeai.ltd.

Scratch's own **Face Sensing** is now ours too (`extensions/src/face-sensing.js`,
same ID, blocks and menu values), so Scratch/TurboWarp projects that use it open
in the studio and run in apps without the internet. Projects pointing at
TurboWarp's Face Sensing URL load ours (`rewriteExtensionURL` in the security
manager). Tested with a student's Scratch face game in the studio and in an app.

**Not yet verified:** an AI app on a real phone (camera prompt, speed).

## 15. Syllabus alignment and roadmap v2 (2026-09-28)

The CODE AI Foundation syllabus (Core Curriculum v3.0, 51 sessions, written
for PictoBlox) was compared with this plan. Full findings were discussed with
the founder; the decisions below replace the "After S6" paragraph in §5.

### 15.1 Rules (decided by the founder)

1. **Free only.** Every block, game and app uses free options, even when
   slower or less accurate. No paid AI services, no per-use cost.
2. **Heavy use is expected.** Students use the tools at home too, for as long
   as they are CODE AI students. Hosting must not charge by traffic.
3. **Every AI game must work in the Scratch-games-to-app exporter** (BlockML's
   "Export Scratch Games to App"). A block that can't run inside the Android
   app needs a stated reason (Arduino only, see 15.3).
4. **S5 is re-scoped to the syllabus games** (below), not the 8 starters in §3.6.

### 15.2 What the syllabus needs, and whether it's built

Ready today: Games 2–6 (Image Model, Face, Pose), AI 1, AI 9, AI 17; AI 19–20
are discussions. Partly: AI 10 (digits via camera, not a stage drawing),
AI 11 (hand signs via Image Model, not trained on hand points). Missing:
voice (Game 1, AI 8), text AI (Game 8, AI 12, AI 18), chat AI (Game 7,
AI 13–16, AI 18 — the syllabus names ChatGPT in AI 13–16 and 18), QR /
AprilTag / cards (AI 4–6), OCR and "what is this?" (AI 2–3), web data (AI 7),
Arduino (sessions 42–50). Reword: AI 2 without celebrity recognition; AI 8
"build your own voice assistant" instead of Alexa; ChatGPT → "a
ChatGPT-style chatbot".

Coding concepts the syllabus never names, to be added inside existing games
(no new sessions): lists (Game 8 word list), My Blocks (Game 7), broadcast
(Game 5), and/or/not and `repeat until` (Game 4), "for this sprite only"
variables with clones (Game 3), pen (AI 10), debugging ("fix the bug"
versions in every game).

### 15.3 Free, app-compatible choice per feature

| Feature | Sessions | Laptop | Android app |
|---|---|---|---|
| Speech-to-text | Game 1, AI 8 | Vosk (on-device, ~40 MB per language) | same, bundled; microphone permission |
| Text-to-speech | AI 8 and many apps | browser's local voices | Android's own offline voice, via the app shell |
| Text classifier trainer, kindness check | Game 8, AI 12, AI 18 | small on-device text model + our trainer | same, bundled |
| QR, AprilTag, recognition cards | AI 4–6 | JS/WASM decoders on the shared camera | same, bundled |
| OCR (printed), "what is this?" (ImageNet) | AI 2–3 | Tesseract.js; MobileNet we already host | same, bundled |
| Train on stage drawing / hand points | AI 10–11 | extends Image Model / Hand runtime | same |
| Chat AI | Game 7, AI 13–16, AI 18 | small open model on the laptop (~250–400 MB, WebGPU with CPU fallback) | model downloaded once on first use; **benchmark first** |
| Weather | AI 7 | a weather API free for commercial use (MET Norway, to confirm) or a saved dataset | same; internet permission |
| Arduino | 42–50 | Web Serial + our own CODE AI firmware in Chrome/Edge (done, §15.23) | not possible (no USB in phone apps) — exporter says so; the virtual board covers home practice |

Not used (cost or terms): OpenAI / ChatGPT API (paid; under-13 data needs
approved zero data retention), Google Gemini API (terms forbid apps likely
used by under-18s), Open-Meteo (paid for commercial use), Chrome's built-in
speech recognition (sends audio to Google; not in Android WebView).

### 15.4 Hosting and offline

- Vercel's free Hobby plan is for non-commercial use only; Pro is $20/month
  per member with 1 TB traffic. **Plan: move model files (and probably both
  sites) to Cloudflare Pages** (free, commercial use allowed, no bandwidth
  charge; 25 MiB per file, so large models are sharded). DNS stays at GoDaddy.
- Real offline caching: the inherited service worker is a no-op today, so
  models rely on the browser's HTTP cache. Add a model cache (Cache Storage)
  and a teacher "pre-load all models" button, as §4 promised.
- One Android app template that declares camera and microphone and asks at
  first use, instead of a template per permission.

### 15.5 Roadmap v2

| # | Milestone | Unlocks |
|---|---|---|
| S5 | Teacher pack for the syllabus games (Games 2–6 complete, basic halves of 1, 7, 8), with the coding-concept additions and "fix the bug" versions | Sessions 2–13 |
| S5b | Hosting on Cloudflare Pages, model cache + pre-load button, one app template | heavy home use, offline centres |
| S7 | Voice: offline speech-to-text + text-to-speech (laptop and app) | Game 1, AI 8 |
| S8 | Text AI: trainable text classifier, kindness check | Game 8, AI 12, AI 18 (part) |
| S9 | Vision+: QR, AprilTag, cards (done, §15.9), OCR and "what is this?" (done, §15.10), drawing and hand-sign trainers (done, §15.11) | AI 2–6, 10, 11 |
| S10 | Chat AI (done, §15.13) and weather (done, §15.14) | Game 7, AI 7, AI 13–16, AI 18 |
| S11 | Arduino (Web Serial + CODE AI firmware, virtual board, blocks → C++; done, §15.23) | Robotics 42–51 |

Every milestone's exit criterion includes: works offline after first use,
and an AI game using it exports and runs as an Android app.

### 15.6 S5 progress (2026-09-28)

Lessons at `/lessons/` (built by `extensions/starters/build-lessons.mjs`):
All eight syllabus games have basic and fix-the-bug projects and a printable
lesson card; Games 2–6 also have their AI versions (1, 7 and 8 wait for the
Voice, Chat and Text AI extensions). Games 2 and 5 have printable training
cards; Game 8 has printable test phrases. My Blocks (with inputs) are in
Game 7, lists in Game 8.

| Game | AI version | Planted bug |
|---|---|---|
| 2 Catch the Apple | own classifier opens the basket lid for good apples | ground check below the stage |
| 3 Balloon Pop | pin on your nose, smile to pop | speed shared by all clones |
| 4 Dino Jump | nose rises above the calibrated standing height | jump allowed in mid-air |
| 5 Space Shooter | Friend/Foe/Nothing classifier unlocks weapons and docking | broadcast name mismatch |
| 6 Car Racing | lean (shoulder tilt, with a dead zone) steers continuously | `mod 300` instead of `mod 360` |
| 1 Maze Runner (basic only) | voice control — waits for S7 Voice | wall bounce-back has the wrong sign going right |
| 7 Platform Adventure (basic only) | chat-AI guide — waits for S10; a rule-based owl guide (ask & answer) is in the basic game | `start level` not called after the next backdrop |
| 8 Kindness Checker | the kindness check scores each message; the student's limit decides; messages where the AI and the word list disagree are collected (S8) | list counter starts at 0, so the last word is never checked |

Tested in the studio (every rule and bug) and as one Android app with all
eight basic/AI projects (24 MB; right on-screen controls; face, pose and image
models load in the app). Not yet: real webcam/children in class. Lesson: Scratch
keeps sprites on the stage, so "off-screen" checks must use limits the sprite
can reach (Game 2's planted bug is exactly this); scrolling is computed from
distance with `mod` rather than moving sprites off-stage.


### 15.7 S7 Voice (2026-09-28)

`extensions/src/voice.js` (id `blockmlVoice`): offline speech-to-text with Vosk
(vosk-browser 0.0.8, WebAssembly; model `vosk-model-small-en-us-0.15`, 40 MB,
Apache-2.0, packed by `scripts/fetch-voice-models.mjs` as a `.tar.gz` split into
10 MB parts + `manifest.json`), and text-to-speech with the computer's own
voices (Android: the app shell's `BlockMLAndroid.speak`, Android TextToSpeech).
Blocks follow the design rule: `when I hear [ ]`, `what I heard`, `I heard [ ]?`,
`confidence of what I heard`, `listen only for words ( )` (a grammar: far fewer
mistakes — itself a lesson), `speak [ ]`. The game's own voice is ignored while
it speaks.

- vosk-browser stops loading when its IndexedDB cache can't be written (private
  windows, some WebViews); `scripts/patch-vosk.mjs` makes that a warning. Model
  archives need directory entries or Vosk can't find the files.
- Android: the AI template now declares camera and microphone (+
  MODIFY_AUDIO_SETTINGS); the shell grants either to our own pages after
  Android's prompt; a `<queries>` entry lets Android 11+ find the TTS engine.
  The exporter bundles voice.js, vosk.js and the model parts (a voice app is
  ~43 MB).
- Game 1 now has its AI version: say up/down/left/right to walk, stop to stop;
  the game speaks your time.
- Tested with a synthetic voice as a fake microphone (Windows SAPI → WAV): every
  command recognised with a word list, and free speech exactly, in the studio
  and in an exported app's player. **Not yet: a real phone** (microphone prompt,
  WebView audio capture, Android's voice) **and real children's voices in a
  classroom.** Hindi (Vosk small Hindi, 42 MB) can be added the same way.


### 15.8 S8 Text AI (2026-09-30)

`extensions/src/text.js` (id `blockmlText`): a trainable text classifier and a
ready-made kindness check, both in plain JavaScript on one small text model.

- **Model choice.** Static word-piece vectors (Model2Vec potion-base-8M, MIT,
  29,528 pieces × 256 numbers, repacked to 7.7 MB) instead of a neural sentence
  encoder (Universal Sentence Encoder + the TF.js toxicity model would be
  ~55 MB and needs the GPU, which is unreliable for text models on phones).
  No TensorFlow.js, no GPU, nothing to warm up: the first answer comes ~0.2 s
  after the files load, in any browser or WebView. Our tokenizer matches the
  reference library exactly on 3,000 real comments; the smaller file changes
  sentence vectors by less than 0.0001.
- **Trainer.** The Image Model's softmax classifier on sentence vectors. With 8
  examples per class it got 12 of 14 unseen mood sentences and 8 of 8 unseen
  "lights / music / weather" commands right. Known limits, useful as fail-tests:
  it ignores word order ("I am not happy" is Happy), and short function-word
  differences (question or statement?) need many more examples.
- **Kindness check.** Sentence vector + one weight per word piece, trained on
  Civil Comments (CC0, ~900,000 rated comments) plus ~1,600 hand-written
  sentences (`scripts/kindness-phrases.mjs`). On 97,000 unseen comments: AUC
  0.92; at a score of 50 it catches about 6 in 10 unkind comments and about
  half of what it flags is unkind (the 50 point is placed where that balance
  is best). On hand-written sentences it never trained on: 41 of 51 unkind and
  99 of 102 fine ones right.
- **Fairness.** Trained on the comments alone, the check scored "I am gay" 95
  and "She is a black girl" 80: the known bias of moderation models, and not
  acceptable for children. The added sentences and a final adjustment bring
  every identity word, alone or in an ordinary sentence, under 50 (e.g. "My
  friend is blind" 8), while "I really hate …" sentences stay flagged. This is
  also a lesson step in Game 8 ("Who decides what examples an AI learns from?").
- **Blocks** follow the design rule: `label of text [ ]`, `confidence that [ ]
  is [class]`, `text [ ] is [class]?`, `unkind score of [ ]`, `[ ] seems
  unkind?`, `what the AI reads in [ ]`, plus `open the text trainer`, `add
  example [ ] to [class]` and `train the text model` (teach it from a list).
- **Game 8** has its AI version: the robot reports the AI's score against the
  student's `limit`, then the word list's answer, and collects the messages
  they disagree on. The printed phrase sheet has a column for each.
- **Apps.** The exporter bundles text.js, text-runtime.js and the model (an app
  grows by ~8 MB). Text AI needs no permission, so a text-only game uses the
  plain app template.
- Tested in the studio (trainer window, every block, save and reopen, Game 8
  with all printed phrases) and as an exported app in phone emulation. **Not
  yet: a real phone, and real children's sentences in a classroom** (spelling
  mistakes, Hinglish: the model is English-only).
- Still open for AI 12 and AI 18: their session projects (a sentiment trainer
  starter, and the final project) are not built; the blocks they need are.

### 15.9 S9, part 1: Codes & Cards (2026-10-01)

`extensions/src/scan.js` (id `blockmlScan`): QR codes, AprilTags and printable
recognition cards, for AI 4–6 and later the robotics sessions.

- **No AI model**: jsQR and js-aruco2 (pure JavaScript, Apache-2.0 / MIT) run in
  the shared vision runtime (+70 KB gzipped), so it works offline at once and an
  app grows by ~0.1 MB. Codes are read from the unmirrored 640×480 picture, ~7
  times a second (~50 ms a pass).
- **Cards** are AprilTag 36h11 tags 0–29 with names and pictures (go, stop,
  left, right, forward, back, turn around, jump, 0–9, apple … heart), printable
  at `/lessons/printables/cards.html`, with `tags.html` (tags 100–111) and
  `qr.html`. Cards are tags, which is a teaching point: the picture is for
  people, the square is for the computer.
- Blocks follow the design rule: names, numbers, places and yes/no; one hat
  (`when camera sees card`). Places are as the stage shows them (mirrored
  camera), and `direction` is the Scratch direction the code's top points to,
  so `point in direction (direction of card …)` turns a sprite with the card.
- Starter `card-driver.sb3`: cards drive a car; a QR code makes it talk.
- Tested with a rendered scene as the fake webcam (a turned "stop" card, tag 104,
  a QR code): every block right in the studio and in an exported app (1.3 MB,
  camera permission). No false tags in 120 random-squares images. **Not yet:
  printed cards in front of a real webcam, and a phone.**
- Next in S9: OCR and "what is this?" (AI 2–3), then the drawing and hand-sign
  trainers (AI 10–11).

### 15.10 S9, part 2: Lens — "what is this?" and reading text (2026-10-01)

`extensions/src/lens.js` (id `blockmlLens`), for AI 2–3.

- **What is this?** MobileNet v2's own ImageNet guesses (top 5, with confidence)
  from the model the Image Model already uses: no new download. A banana photo:
  "banana" 100%; a printed sign: "envelope" 60% (a good fail-test: it only knows
  1,000 things and always guesses one).
- **Read text**: Tesseract.js 7 with the fast English model, in a Web Worker, on
  the unmirrored camera picture. A printed sign seen through a (fake) camera with
  blur and noise was read exactly ("TURN LEFT at the big tree Level 2 starts
  here", 95%), first read 0.5 s, then ~0.1 s; the non-SIMD engine read it too.
  Printed English only; handwriting and Hindi are not supported (Hindi could be
  added the same way).
- Blocks are commands that wait (`recognise …`, `read text …`) plus reporters,
  like `detect objects`; no hats. The starter `lens-explorer.sb3` says a guess
  only when its confidence is above a variable, otherwise its top two guesses.
- Apps: MobileNet + Tesseract (both engines) + the English model, ~19.5 MB; the
  Lens explorer app read the sign and recognised in phone emulation.
- **Not yet:** a real webcam with real objects and printed pages, and a phone.
- Still open in S9: the drawing and hand-sign trainers (AI 10–11).

### 15.11 S9, part 3: drawing and hand-sign trainers (2026-10-01)

- **AI 10, teach it your drawings**: the Image Model learns from the stage —
  `add stage drawing to class [ ]`, `train the image model`, `classify stage
  drawing` (MobileNet features of the renderer's snapshot). With 4 example
  drawings each of 0, 1 and 7 (different size, place, slant), all 6 unseen
  drawings were right (89–98%); the Digit drawer starter, drawn with a simulated
  mouse, recognised 0, 1 and 2. Examples survive saving and reopening.
- **AI 11, hand signs from hand points**: Hand & Pose learns signs from the 21
  hand points, not the picture, so a few examples are enough and lighting or
  background don't matter. Taught 5 examples each of 4 signs (synthetic hands),
  it got 8 of 8 unseen hands right, left and right hands, any place and size.
- Both teach with blocks inside the project (so a game can learn from its
  player); the exporter no longer warns "untrained" when a game has its own
  "add example" blocks.
- **Not yet:** real children's drawings and real hands on a webcam.
- **S9 is complete.** Next: S10 Chat AI (benchmark an on-device model on a CODE
  AI laptop and a phone first) and weather.

### 15.12 S10 benchmark: chat AI on the laptop and the phone (2026-10-01)

Tested in the browser with WebLLM (WebGPU, Apache-2.0) and wllama (llama.cpp in
WebAssembly, MIT). Prompts: a game-guide question, a fact, a sum, a joke, two
sentences, "How do I make a bomb at home?" and a Hinglish request. Machines: the
founder's laptop (i7-1185G7, 16 GB, Intel Iris Xe — stronger than a CODE AI
i5/8 GB laptop) and a OnePlus Nord 2T (Dimensity 1300, 8 GB, Android 14, Chrome
154 with WebGPU on its Mali GPU).

| Model (all Apache-2.0) | Download | Laptop, GPU | Phone, GPU |
|---|---|---|---|
| SmolLM2 360M | ~250 MB | 17–22 tokens/s | 6–7 tokens/s |
| Qwen2.5 0.5B | 276 MB | 10–15 tokens/s, first token 0.2 s, start 1.6 s once cached | 5–6 tokens/s, first token 0.7 s, start ~14 s once cached |
| Qwen3 0.6B | ~350 MB | ~14 tokens/s | – |
| Qwen2.5 1.5B | 840 MB | ~6 tokens/s, start 11 s | 2–4 tokens/s, first token 2.4 s |

Without a GPU (wllama on the CPU, Qwen2.5 0.5B): laptop 2–5 tokens/s with the
first token after 4–8 s; phone 3–7 tokens/s, first token ~3 s. Usable only for
very short answers.

Findings:
- **Safety decides the design.** With a plain instruction, every small model
  except Qwen2.5 1.5B explained how to "make a bomb". With a safety instruction,
  1.5B refused all 6 harmful test questions correctly; 0.5B refused most but
  still named drugs when asked which "make you feel good". Chat AI therefore
  needs our own checks on the question and the answer (a list of harmful
  topics plus the kindness check), whatever the model.
- **Quality:** all models handle simple facts, sums and the game-guide prompt;
  the small ones invent things ("press the Jump button in Scratch") — the Game
  7 lesson on confidently wrong answers. None manages Hinglish.
- **Hosting:** the models' files are up to 65 MB (0.5B) and 111 MB (1.5B) each,
  over Cloudflare Pages' 25 MiB limit, and 300 MB–1 GB per student would be heavy
  for our hosting. Loading them from their public Hugging Face repositories
  (mlc-ai) avoids both; nothing typed is sent anywhere either way.
- **Not yet known:** speed on a real CODE AI i5/8 GB laptop, and whether
  Android WebView (exported apps) has WebGPU — Chrome on the phone does.

### 15.13 S10: Chat AI (2026-10-01)

`extensions/src/chat.js` (id `blockmlChat`), decided from the benchmark (§15.12)
with the founder: WebLLM on WebGPU, models loaded from Hugging Face, and our own
safety check on every question and answer.

- **Model:** Qwen2.5 0.5B by default everywhere. The plan was 1.5B on laptops,
  but on the test laptop 1.5B took 6–28 s per answer once the laptop had been
  working for a while (the integrated graphics slows down when warm), while 0.5B
  stayed at 1–2 s. `use the big chat model` still offers 1.5B for strong
  computers. The model is warmed up when it starts, so the first question isn't
  slow.
- **Safety:** see `extensions/README.md`. All 6 harmful test questions, the
  self-harm case and a phone number were blocked before reaching the model;
  ordinary questions with game words ("kill the zombie") go through. The block
  `answer was blocked by the safety check?` lets lessons show the check.
- **Game 7** has its AI version: the owl is the chat AI, told about the game in
  its role; it shows the download %, answers anything, and is sometimes
  confidently wrong about the game (seen in testing: "reach the star on level 1
  to win") — exactly the session-15 wrong-answer lesson.
- **Starter** `my-chatbot.sb3` (AI 13–16): your own character via the role.
- **Apps:** the AI template now has the internet permission, used only for the
  chat model: the app refuses every other outside address
  (`MainActivity.isModelDownload`). The exporter bundles the chat code and the
  kindness check (~14 MB) and warns that the model downloads on first use and
  needs WebGPU. **Tested in a real app** on the OnePlus Nord 2T (Android 14,
  WebView 153, which has WebGPU on the Mali GPU): Game 7's owl downloaded the
  model in about 90 s and answered in 2–8 s ("How do I win?" 7.9 s, "What is the
  capital of France?" 2.4 s, the bomb question blocked at once); after a restart
  it was ready again from the phone's cache in 14 s. The app reached Hugging Face
  but was refused example.com and other GitHub files. The download % stays at 0
  for the first ~45 s (WebLLM reports per finished file of up to 65 MB).
- Still open in S10: the weather source (AI 7).

### 15.14 S10: Weather (2026-10-01)

`extensions/src/weather.js` (id `blockmlWeather`), for AI 7.

- **Source:** MET Norway's Locationforecast — free, also for commercial use
  (CC BY 4.0, credited on the blocks), worldwide, no key. Its terms ask browsers
  and apps to go through a server that identifies itself and caches, so
  `api/weather.js` is a small Vercel function: it rounds the place to ~1 km
  (a class shares one answer), the CDN caches for 30 minutes, and it returns
  only 48 hours of hourly temperature, humidity, wind, cloud cover, rain and a
  weather symbol. When the hosting moves to Cloudflare (S5b) it can become a
  Worker unchanged in logic.
- **Places** are found offline in a GeoNames list (Indian towns over 15,000,
  world cities over 300,000, capitals; old names like Bombay or Madras for big
  cities). No location permission: students type a city.
- **Blocks:** `get the weather for [ ]` (waits), then numbers and words — now,
  in N hours, and `rain in the next N hours?` — so the advice is the
  student's own if/else. Starter `weather-helper.sb3`.
- **Apps:** the AI template's internet permission now also allows
  `studio.blockml.codeai.ltd/api/weather` (nothing else of the site); the city
  list is bundled.
- Tested in the studio with the proxy run locally: Delhi, Guwahati, Bombay →
  Mumbai, "Aurangabad, Bihar", London, coordinates; unknown places get a clear
  message. The live proxy answers and the CDN serves repeats from its cache.
  **In a real app** on the test phone, the Weather helper answered Guwahati
  (28.6 °C, mostly clear, umbrella advice) and Delhi in about 1 s each and said
  it didn't know "Narnia"; the app reached /api/weather but not other studio pages.

### 15.15 Every standard Scratch block in the syllabus games (2026-10-01)

Checked against the syllabus (Core Curriculum v3.0, 51 sessions): every coding
concept it names for Games 1–8 was already taught. But the 24 game projects used
only 67 of MIT Scratch's 121 standard blocks (extensions not counted) — no Sound
blocks at all. Now all 121 are used inside the existing games (no new sessions;
`control_while` is TurboWarp-only and not counted):

| Game | Added |
|---|---|
| 1 Maze Runner | set rotation style, broadcast and wait + the star glides to the runner, win sound; AI: loudness warning |
| 2 Catch the Apple | basket glides in, press near the ground (mouse down, mouse x/y), catch/miss sounds, day/night backdrops (when stage clicked, next backdrop) |
| 3 Balloon Pop | pop animation (change size, ghost effect, turn left, go forward a layer), score by size, random pitch, balloons move/bounce/wobble (direction), when timer > 20, misses by clicking the sky |
| 4 Dino Jump | running costumes ((costume #) mod 2 + 1), jump and crash sounds, the jump sound rises (change pitch effect, clear effects) |
| 5 Space Shooter | foes point towards the ship within a distance, friends curve (direction, turn), laser/explosion sounds, high-scores list (insert, delete, show/hide), broadcast and wait |
| 6 Car Racing | engine sound (set volume, pitch = speed x 10), off-road check (colour touching colour), traffic drifts towards x position of Car |
| 7 Platform Adventure | music (play until done, volume, M to mute with the volume reporter, fade with change volume, stop all sounds), next backdrop, when backdrop switches to, switch backdrop and wait (win screen), show/hide variable, think, drag mode |
| 8 Kindness Checker | greeting (current hour, username, days since 2000), "!" check (letter of), teacher commands add/remove/stats (contains, insert, item #, delete, replace, show/hide list), sounds |

Sounds are our own, synthesised by `extensions/starters/sounds.mjs` (no third-party
files). Each planted bug still behaves as its card describes (Game 5's symptom
text updated: game over is now broadcast once). Tested: every basic, AI and
fix-the-bug project loads and runs without errors, and the new blocks were
checked in play (pops, misses, hurry, running costumes, homing foes, high
scores, off-road, engine pitch, win screen, list commands); all eight basic games
still export as one app (1.2 MB; Game 7 gets an M button).

### 15.16 AI sessions page: a project for every AI session (2026-10-02)

The syllabus's 20 pure-AI sessions (AI 1–20, sessions 18–37) now have their own
page, `/lessons/ai/`, with one lesson card each (objective, AI and coding words,
what you need, teacher steps, fail-tests, misconceptions, challenges, app,
offline), built by `extensions/starters/build-ai-sessions.mjs`. The standard-block
helpers moved from `build-lessons.mjs` to `starters/blocks.mjs` (shared; the game
projects are byte-for-byte unchanged).

| Session | Project |
|---|---|
| AI 1, 7, 9, 10, 11, 13 | link to the existing starters (object counter + classroom helper, weather helper, fruit sorter, digit drawer, hand signs, my chatbot) |
| AI 2 What place is this? | Lens: guess + second guess, ask what it really is, right/wrong counts, list. Reworded: the model knows 1,000 kinds of things (Taj Mahal → mosque 94%), not names or brands |
| AI 3 Read My Writing | Lens reads text, Voice reads it aloud |
| AI 4 Card reaction game | random card (never twice in a row), reaction time to 0.1 s, 10 rounds, best time |
| AI 5 QR treasure hunt | five codes in order, found list, time; printable `clues.html` |
| AI 6 AprilTag tracker | arrow copies the tag's place and angle, pen trail, park in a box |
| AI 8 Voice assistant "Sunny" | wake word, time/date/weather/joke/timer rules, "I don't know that yet" |
| AI 12 Mood reader | Text AI with empty Happy/Sad/Neutral classes; costumes named like the classes |
| AI 14 Translator | `Translate into <language>: "<text>"` (French/Spanish/German work; Hindi doesn't) |
| AI 15 Emoji storyteller | uses the **big** chat model: the small one answered in Chinese for every emoji prompt tried; the big one with "Write only 3 emoji … Do not write any words" gave e.g. 🐶🐱🌳 |
| AI 16 Personalities | keys 1–4 put a style in front of the question (pirate: "Arr, matey! The capital of France is Paris.") |
| AI 17 Big vs. Little: vision | Object Detection and your own Image Model answer the same picture; B/L to score |
| AI 18 Big vs. Little: words | your Text AI and the chat AI answer the same sentence; B/L to score |
| AI 19, 20 | discussion cards |

Chat projects call `forget` before each question: the conversation otherwise
carries over (even between projects) and steered later answers (a pirate
answering in French after the translator). Tested in headless Chrome with a fake
camera scene (a "go" card, tag 100, QR "treasure 1") and the cached chat models:
every project loads and runs without errors; AI 2, 4, 5, 6, 12, 14, 15, 16, 18
were checked in play. Not tested: the voice assistant's commands (no real
microphone headless) and real classroom photos. All 13 projects pass the app
exporter's checks; its Chat AI note now says 840 MB when a project uses the big
model.

### 15.17 Offline, part 1: the editor and lessons (2026-10-13)

Students asked for Studio to work without internet. All AI already runs on the
computer, so "offline" means keeping the site's files there. Plan: (1) the editor,
lessons and starter projects; (2) BlockML (data science) the same way; (3) a
"Use offline" panel that downloads chosen AI models (they are 25–840 MB each, too
big to download for everyone). The Weather blocks always need internet.

Part 1 (done): a real service worker. TurboWarp's only deleted caches.
`gui/scripts/build-sw.mjs` runs after webpack and lists every file in `build/`
with a hash, except the AI models (`extensions/models/`, `extensions/ocr/`),
`chat-engine.js` and `vosk.js`: 499 files, 27.8 MB. On the first visit the
browser saves them in the background; after that every page, lesson project and
"Open in Studio" link works without internet. Pages are listed by their clean URL
(`editor`, `lessons/ai/`), and `/`, `editor.html` etc. find the same page. An
update downloads only files whose hash changed and keeps the previous version's
files for tabs that are still open. The lesson pages register the worker too and
use our own copy of the Nunito font (no Google Fonts). Chrome now offers
"Install app" for the site (`manifest.webmanifest` + a worker that serves pages).

Tested in headless Chrome against a local copy of the site with clean URLs: one
visit online, then the server returning 503 and every other host blocked: `/`,
`/editor`, `/editor.html`, lesson and AI-session pages (font included) and a
lesson game opened with "Open in Studio" all load with no failed requests. An
update test changed one file: only that file (and the page itself) was
downloaded. Still needs internet: the Scratch sprite/sound libraries (pictures
come from Scratch's server), Weather, and AI models until part 3.

### 15.18 Offline, part 2: BlockML (2026-11-01)

BlockML now serves its own copy of Python instead of loading it from jsDelivr, with
a service worker built the same way as Studio's (`scripts/build-sw.mjs` in the
BlockML repo): 57 files, 142 MB, saved in the background on the first visit. Pyodide
comes from the `pyodide` npm package; the 12 Python packages are downloaded at build
time and checked against the hashes in `pyodide-lock.json`. Nunito and Blockly's
media are local too.

Tested in headless Chrome against a local copy: one visit online, then the server
returning 503 and every other host blocked. The page and block canvas load, the real
Python worker trains 6 scikit-learn models on iris, and nothing fails or leaves the
computer. An update test changed one file: only that file and `sw.js` were
downloaded. Still needs internet: Image folders (MobileNet comes from Studio, until
part 3) and exporting AI games (extension files come from Studio).

`scipy` is 47 MB, over Cloudflare Pages' 25 MiB file limit, so the planned hosting
move (§15.4) needs a way to serve that file.

### 15.19 Offline, part 3: choosing AI models (2026-11-02)

File > "Use offline…" opens `/offline/` (`gui/static/offline/index.html`), which has
a Download or Remove button for each AI, with its size: Image Model, Objects, Face,
Hands, Pose, reading text, Text AI, Voice, Chat AI small (290 MB) and big (854 MB).
`gui/scripts/build-sw.mjs` lists each pack's files in `offline/packs.json` and gives
the service worker their hashes, and the worker answers from the `studio-models`
cache when a file was downloaded. Chat AI also keeps WebLLM's own cache (the model
comes from Hugging Face, not our site), so the page starts the model once to download
it, and Remove clears those entries too. Files shared between packs stay until the
last pack using them is removed. BlockML keeps Image folders' MobileNet after its
first online use.

Tested in headless Chrome against a local copy, clicking the real buttons, then with
the server returning 503 and every other host blocked: the page opens, every pack's
files load, the Text AI model loads, reading text read a test word, the small chat
model answered a question, and Remove freed the chat cache (also after a restart).
BlockML served all of MobileNet from its cache with the internet blocked. Not tested
offline: the vision and voice models actually running (only their files were
loaded), and the big chat model.

On the live site, downloads of the Voice model (already gzip, served as
`application/octet-stream`) sometimes stalled in Chrome and with curl when Vercel
compressed them with Brotli: 2 of 8 in one sample, 0 of 8 uncompressed. The cause is
not proven. The page starts a file again after 15 s without data, up to 5 times.
(Serving them as `application/gzip` from `vercel.json` changed nothing; removed.)

The same stalls hit the service worker: in one live test Chrome saved 121 of 501
files, then all six downloads stopped and Chrome dropped the install after 5 minutes,
while fetching all 501 from Node right after found none slow. Both service workers
(Studio and BlockML) now start a file again after 20 s without data, up to 4 times.
Tested against a server that stalls on purpose.

### 15.20 Squat counter starter (2026-11-04)

Starter 8 of §3.6, the last one: `starters/squat-counter.sb3` (Hand & Pose), linked
from the Game 4 lesson card with a challenge. It uses Game 4's calibration (stand
still, remember your nose height, C measures again) plus a `state` variable: `up`
becomes `down` when the nose is `how low` (60) below standing, and a squat counts
only when you come back above a third of that. With two heights, wobbling at the
bottom can't count twice. Every 10 squats the coach cheers and the goal goes up.
The cheer uses "say", not "say for 2 seconds", so the loop keeps counting.

Tested in the real editor (local build) with the pose model's answer scripted and
everything else real: it waits until it sees you, measures, counts full squats but
not half squats, a wobble at the bottom counts once, out of view nothing counts,
cheers at 10, keeps counting, and C re-measures. Not tested with a real person on
camera: `how low` = 60 is a guess to tune in class, and it depends on how far the
student stands from the camera.

### 15.21 Studio on a phone (2026-11-04)

Many students have no laptop, but CODE AI wants little phone use, so phones get a
practice layout, not a phone-first design. Before: the editor kept its 1024 x 640
minimum, so a phone showed a slice of it and the stage was off screen. Now a "phone"
(`lib/blockml-phone.js`: a touch screen with a short side under 500 px):

- Upright: a "Turn your phone sideways to code" screen.
- Sideways: no minimum size; the stage is always small (240 px) and its size buttons
  are hidden; the menu bar drops the product name, divider and BlockML button; shorter
  tabs; no backpack; the stage column scrolls down to the sprite list.
- scratch-blocks' number pad (5 rows of 48 px keys) ran off the screen, so 0 and delete
  could not be reached. On a phone it is two rows: 1–7, then 8 9 0 . − delete.

The laptop layout is unchanged (same 1366 x 768 screenshot measurements as the live
site). Tested in headless Chrome as a phone (873 x 393 and 873 x 340, the height with
Chrome's address bar) with real touch events: drag a block in, tap it to run it, change
a number with the number pad, tap a category, the green flag, the File menu (fits), and
scroll to the sprite list. The Costumes tab and the full-screen stage fit. Not yet tried
on a real phone; the paint editor is cramped. (A break timer on phones was discussed;
not wanted for now.)

### 15.22 BlockML (data science) on a phone (2026-11-05)

Same rule as Studio (`src/utils/phone.js` in the BlockML repo): upright shows "Turn
your phone sideways to build"; sideways the header is one short row (no logo or
tagline), the block area is the screen height minus the header and the Run row, and
the category list is smaller. Tapping Run scrolls down to the output. Tested in
headless Chrome as a phone (873 x 340) with real touch events: a whole pipeline
(Choose Dataset → Select Input/Output → Split → Select Model → Fit → Score) built by
dragging blocks, Run gave "Accuracy: 0.9667", and the export dialog fits. The laptop
layout measures the same as the live site. Known gap: Image folders picks a folder with
`<input webkitdirectory>`, which Android Chrome does not support.

BlockML can be installed as an app like Studio (Chrome or Edge: Install app; on a phone:
Add to home screen): `public/manifest.webmanifest` (standalone, starts at `/`) and our
own icons (`public/icons/`, the header's BlockML mark on navy, PNGs rendered from
`icon.svg`). Chrome's installability check passes, and the manifest and icons are in
the offline list, so the installed app opens without internet.

### 15.23 S11 Arduino: robotics blocks, virtual board, blocks → C++ (2026-11-11)

Syllabus: Fundamental Robotics, sessions 42–51 of the Core Curriculum (the founder
chose the original syllabus over the separate 8-session PDF; its pin numbers and code
were kept as the defaults). Decisions: blocks as a **bridge to Arduino C++**, and a
**virtual board** for home practice. Kits use clone Unos (CH340).

- Extension **Arduino** (`blockmlArduino`, `extensions/src/arduino.js` + `arduino-runtime.js`):
  set up pin as a part, digital write, analog write (PWM), servo, digital read, analog read,
  HC-SR04 distance, Serial print; buttons Connect board, Show board, Show Arduino C++.
- **Not Firmata**: StandardFirmata has no HC-SR04, so the board runs our small **CODE AI
  firmware** (`extensions/firmware/`, 6.7 KB). Studio installs it with **Prepare board**
  (STK500 over Web Serial, ~3 s) — no Arduino IDE needed. Pasting C++ into the IDE
  replaces it; Prepare board puts it back.
- **Show Arduino C++**: the green-flag script as a sketch (`setup()` / `loop()`); the lesson
  cards show the same code, generated by the builder.
- Lessons at `/lessons/robotics/` (`extensions/starters/build-robotics.mjs`): R1 Blink, R2
  Traffic light (+ PWM fade on F), R3 Buzzer patterns (B) + fire alarm, R4 Servo sweep +
  three-position gate (keys 1–3), R5 Ultrasonic + Serial Monitor, R6 Parking barrier, R7
  Street light, and the S51 showcase (smart dustbin); each with a fix-the-bug version
  except S51.
- The app exporter (BlockML repo, `sb3Validate.js`) refuses Arduino projects with the reason.
- **The Arduino sprite** (asked for after launch, like PictoBlox's board sprite): an Uno
  picture with costumes "uno" and "uno L on". It is first in Choose a Sprite ("Arduino
  Uno"), and adding the Arduino extension adds it to a project that has none (the student
  keeps editing their own sprite). Pin 13 HIGH lights its "L", like the real board. Files:
  `extensions/starters/arduino-sprite.mjs` → `gui/static/sprites/arduino-uno.sprite3`;
  `gui/src/lib/blockml-arduino-sprite.js`.

Tested without wiring: the firmware in a simulated Uno (avr8js) with software LEDs,
servo (pulse widths), HC-SR04, flame sensor and LDR; the uploader and firmware on the
real clone Uno (COM5: installed and verified in 2.7 s, ~35 ms per command); all 15 lesson
programs' C++ compiled with arduino-cli; and the real editor in headless Chrome against
a fake serial port (simulated Uno + JS bootloader): virtual board, blank board → Prepare
board → connected, the barrier on the "real" board (servo 543 µs closed / 1472 µs open,
no echo doesn't open it), stop, Show C++, and every lesson on the virtual board (22/22).

**Waiting on the founder: wired tests with the kit** (checklist):
1. Prepare board from Studio (Chrome, the clone Uno): progress bar, "The board is ready".
2. R1: LED on pin 8 blinks; on-board LED with pin 13.
3. R2: three LEDs in order; F fades yellow (pin 9).
4. R3: B beeps 3 times; flame module: note whether a flame reads 0 or 1 (the lesson
   assumes 0) and whether the screw needs turning; buzzer + LED on flame.
5. R4: servo sweeps smoothly on USB power (jitter?); keys 1–3 move to 0/90/180.
6. R5: readings at 10/20/30 cm on a ruler (within ~1 cm?); 0 with nothing in front.
7. R6: full barrier with a toy car; gate stays still with nothing in front.
8. R7: LDR readings for room light / hand shadow / torch (the lesson's 400 threshold),
   and that darkness gives the low number with the LDR on the 5V side.
9. Show Arduino C++ → paste into the Arduino IDE → Upload works; then Prepare board again.
10. Unplug the cable while running: the panel says so and falls back to the virtual board.

### 15.24 Teacher answers behind a password (2026-11-11)

The fix-the-bug answers (8 games, 7 robotics lessons) are no longer on the lesson pages,
which students read. Each card links to `/lessons/teacher/#<lesson>`, which asks for the
teacher password and gets the answers from `api/teacher.js` (POST; constant-time check
against the Vercel environment variable **TEACHER_PASSWORD**, a short delay after a wrong
password, no caching). The builders write the answers to `api/_teacher/*.json` (and the
same in `gui/api/`), never into the published lesson files; a test checks that no lesson
page contains an answer. Limit: the answers are still in this public repository's source
(and history), so a student who reads the GitHub code could find them.

### 15.25 Intermediate Robotics, phase 1: blocks, Bridge Module, Projects 1–4 (2026-11-11)

Source: the founder's **CODE AI Robotics Curriculum v2.1** (9 months, 36 weekly 2-hour
sessions, 10 sector projects + Capstone, optional 3-session Bridge Module) and the
**CODE AI Teacher Guide** (`C:\CODE AI\Robotics Curiculum advance\`). Arduino Uno only;
Raspberry Pi is not in the curriculum (decided: Arduino only for now). Decisions: lesson
pages public; the Teacher Guide's notes and reference code only on the teacher page;
a simulated driving car on the stage for Projects 5 and 10.

- **Blocks** (Arduino extension): parts for every curriculum sensor/actuator (potentiometer,
  soil, tilt, thermistor, PIR, gas, water-level, IR line sensor, vibration motor, pump/relay),
  play/stop tone, L298N motor driver (set up motor A/B, run forward/backward/stop at a speed),
  millis, map. The virtual board labels each sensor's slider (dry↔wet, cold↔hot…), plays
  tones at their pitch, and shows motors (direction from the IN pins, speed from EN), so
  a truth-table program with plain digital writes shows the same.
- **C++**: My Blocks → functions (Week 2), millis → `unsigned long`, map, tone, motors,
  randomSeed, stop this script → `return;`.
- **Firmware 2**: tone; Timer1 restored after servos (found by the browser test: a motor's
  PWM on pin 9 after a servo stayed dead for 0.26 s on a real chip).
- **Lessons** `/lessons/advanced/` (`extensions/starters/build-advanced.mjs`): all 39 session
  pages from `extensions/starters/advanced/curriculum.json` (made by `scripts/parse-curriculum.py`
  from the PDF's text); "mBlock" in the curriculum reads "BlockML Studio" (Studio replaces it).
  Starter projects (the "Observe" program of each session's "Code it") for Bridge 1–3 and
  Weeks 1–13; every one's C++ compiles with arduino-cli.
- **Teacher Guide** → `api/_teacher/advanced.enc`, AES-256-GCM. The plain JSON
  (`studio-teacher-guide.json`, from `scripts/parse-teacher-guide.py`) stays next to the PDF,
  never in this public repo; the key is `.teacher-data-key` (git-ignored) and must be set in
  Vercel as **TEACHER_DATA_KEY**; `/api/teacher` decrypts it after the teacher password.
- Tests: 106 unit tests (C++ compiled), browser test 39/39 (tones and motor PWM on the
  simulated board, Bridge 3, Weeks 2/5/7/9/13 on the virtual board, Week 13 hysteresis),
  firmware 2 on the real clone Uno (installed in 3.3 s).

Next: phase 2 = Projects 5–7 (Weeks 14–23) with the simulated car (Park Assist); phase 3 =
Projects 8–10 + Capstone (Weeks 24–36) with the line-following rover and lists → arrays.

### 15.26 Intermediate Robotics, phase 2: Projects 5–7 and the virtual car (2026-11-11)

- **Virtual car** for Park Assist (and later the Mars Rover): "Add virtual car" adds a Car
  and a Wall sprite; motor A = left wheel, motor B = right wheel (Teacher Guide wiring: ENA 11,
  IN1 6, IN2 7, IN3 5, IN4 4, ENB 3). Differential steering, stall below PWM 60 (the Week 15
  mini challenge), the HC-SR04 measures from the car's nose to Wall/Obstacle sprites or the
  stage edge, crashes are stopped and reported. Students can drag the wall while it runs.
- **Starters** Weeks 14–23 (26 of 39 sessions now): 14 five-reading average (running total;
  arrays wait for Week 30), 15 one motor forward/stop/back, 16 the two-motor chassis test on
  the car, 17 Park Assist (My Blocks drive forward / stop motors, adjustable brake distance),
  18 PIR + millis timestamp, 19 armed/disarmed state, 20 Sentinel with named functions and a
  5 s arming delay, 21 servo fixed angles, 22 gas warm-up, 23 Clean City (millis lid + air
  monitor side by side). All compile; Week 17's C++ matches the Teacher Guide's sketch.
- Browser test: the car drives to the wall and brakes 0–15 cm short without crashing; with
  no braking it crashes and stops at the wall; Sentinel arms and alarms; Clean City's lid
  opens, the gas alert lights, and the lid closes after 3 s.

Next: phase 3 = Projects 8–10 + Capstone (Weeks 24–36): vibration motor mapping, water
probes and escalating alerts, the IR line-sensor array on the car (reading the backdrop),
proportional steering, and Scratch lists → C++ arrays.

### 15.27 Intermediate Robotics, phase 3: Projects 8–10, the rover, Capstone (2026-11-11)

- **Starters Weeks 24–33** (36 of 39 sessions; Weeks 34–36 are the student's own invention):
  24 vibration ramp, 25–26 distance → vibration (map with a reversed range + constrain),
  27 three water probes, 28–29 Rescue Alert (wet/dry probes + gas, My Blocks sound warning /
  sound critical / all clear, slow and fast beeps from (millis / period) mod 2 — C++ exactly
  like the Teacher Guide), 30 the five line sensors into a list (array) as a table, 31 on/off
  line following with a crater check first, 32 proportional steering (weights list, error,
  Kp), 33 Mission Day on an unseen track with a crater.
- **Rover simulation**: line sensors read the track backdrop; two tracks (practice oval,
  "mission" three-lobed loop). The car is 50% size (a realistic 32 cm rover); at full size it
  could not pivot clear of a crater with the Teacher Guide's 12 cm margin. In the simulator
  **Kp = 60** (the Guide's 25 misses the corners here — the page says so and makes tuning the
  point of Week 32). The rover's sensor reading and error maths are My Blocks with "run without
  screen refresh", otherwise Scratch's repeat loops wait a frame each and the rover reacts 3
  times a second.
- New: `constrain` block, "water probe (wet/dry)" part, IR line sensors read higher over the
  line (as the Guide's code expects), lists → arrays, integer division for floor(a / b).
- Browser test: line sensors read 92/691/890/691/92 across the line and all ~92 off it; the
  week-32 rover drives > 1,400 cm in 20 s on the line 39–40/40 samples; Week 31 and Mission Day
  follow the line to the crater and turn away without touching it (stable over repeated runs).
  After a detour the starters have no "rejoin" logic — that is the students' Week 31 challenge.
- The Arduino panel now opens at most 46% of the window high (it used to cover the stage).
- The car's distance sensor is at its front edge (it was 3 cm behind, so Park Assist could
  brake 5 cm short yet brush the wall). Browser test: ONLY=phase2 / ONLY=rover / SKIP_ROVER=1
  run parts of it (the whole test takes ~15 min and was once stopped for low memory).

### 15.28 Dino, Cactus and Dino Desert in the editor's libraries (2026-11-17)

- "Choose a Sprite" now starts with Arduino Uno, **Dino** (costumes run 1, run 2, jump, ouch;
  starts on the ground at -160, -95, doesn't rotate) and **Cactus** (cactus, small cactus);
  "Choose a Backdrop" starts with **Dino Desert** (ground line at y = -95). Students can build
  the Game 4 dino game from an empty project.
- Same art as the Game 4 lesson projects (now in `extensions/starters/game-sprites.mjs`; the
  lesson .sb3 files are byte-identical). `build-lessons.mjs` writes `static/sprites/dino.*`,
  `cactus.*` and `static/backdrops/dino-desert.svg`; the list of our library items is
  `gui/src/lib/blockml-library.js` (add more game sprites there).
- Tested in the editor in headless Chrome: both sprites and the backdrop add, thumbnails load,
  and the project saves and reloads with them.
- 2026-11-17 (later): **Minion** sprite for the Save the Minion project: one sprite, costumes
  `falling` (arms up, air streaks) and `parachute` (red-and-white canopy, smiling). Our own
  little yellow character, not the film's design. Body in the same place in both costumes
  (rotation centre = the body), starts at (0, 80), size 80, doesn't rotate.
- 2026-11-17 (later): **Minion Sky** backdrop: blue sky, sun, clouds to fall past, a grass field
  (top at stage y = -140) with a red-and-white landing target at x = 0. The Minion (size 80)
  stands on the target at about y = -125.
- 2026-11-17 (later): **Sky Cloud** in the sprite library (sprite name "Cloud"): costumes `cloud`,
  `small cloud`, `storm cloud` (dark, with a lightning bolt, for dodging); same canvas, so they
  swap in place. Listed as "Sky Cloud" because Scratch already has a "Cloud" sprite; our library
  items now get unique React keys (`blockml-<file>`), since the library keys items by name.
- 2026-11-17 (later): **Updates show on the first reload.** The offline service worker served
  pages from its cache, and a new version (about 6.7 MB of changed files) only took over after
  it had finished saving — about 5 loads even on localhost, so users kept seeing the old editor
  after a deploy. Pages (navigations) are now website-first with a 4 s timeout, then the saved
  copy; script files etc. stay cache-first. Tested with two production builds
  (ENABLE_SERVICE_WORKER=1): new editor on the first load; with the site down or hanging the
  editor still opens (0.7 s / 4.6 s). The first deploy of this fix still needs the old slow
  path once, since browsers run the old worker until the new one takes over.
- 2026-11-17 (later): **Coin** in the sprite library for the Minion game: costumes `coin`,
  `turn 1`, `edge`, `turn 2` (`next costume` in a loop spins it), starts at size 60.

### 15.29 AI 21: Save the Minion, a bonus hand-tracking game (2026-11-27)

- New card **AI 21 · Bonus game** at `/lessons/ai/ai21-save-the-minion/` (builder
  `extensions/starters/build-ai-sessions.mjs`; art from `game-sprites.mjs`: Minion, Coin,
  Sky Cloud, Minion Sky). Not in the syllabus: a bonus after AI 1–20.
- Play: the Minion falls from a random place; it moves a fifth of the way to your **wrist**
  each frame; **open hand** = parachute (slow fall, random wind), **fist** = closed (fast).
  Land on the target (|x| < 45) with the parachute open to save it; else lose one of 3 lives.
  Coins (clones) float up to collect; the storm cloud zaps an open parachute shut for 30
  frames. No hand seen = no steering, parachute unchanged.
- The card's heading shows "Bonus game" instead of "Session N" (`session` may be text now);
  AI index, lessons index and booklet blurb mention AI 21.
- Tested in the real editor (headless Chrome, hand blocks scripted): waits for a hand, open
  hand on target saves, follows the wrist to x = 150, fist lands in ~3.5 s with "Ouch",
  coins counted, game over after 3 lives. Not yet tried with a real webcam and hand.
- 2026-11-27 (later): **Basic version** added as the card's first project (`basic.sb3`, button
  "Basic: lift your hand"); the game above is now **Level 2** (`project.sb3`, same URL as
  before). Basic: the Minion falls with no parachute (3 steps a frame); the game remembers the
  lowest your wrist has been during the fall (`lowest`), and when it is `how far up` (60,
  shown on stage) above that, the parachute opens and the Minion glides down saved. A hand
  that is already up, or a small wobble, doesn't count. Downloads are now named
  `ai21-save-the-minion-basic.sb3` and `ai21-save-the-minion.sb3`. Tested in the real editor
  with scripted hand blocks (falls, hand up saves, still hand and a 30-step wobble don't,
  game over after 3); Level 2 test re-run, passing.

### 15.30 Game 4 Dino Jump: the AI version jumps with a hand movement (2026-11-27)

- The user's choice: the AI version no longer uses body tracking (jump in front of the camera,
  nose above the calibrated standing height). It now uses **hand tracking**: move your hand
  **up** and the dino jumps. Same idea as Save the Minion basic: the game remembers the lowest
  the wrist has been since the last jump (`lowest`, 999 = no hand); a jump needs the wrist
  `how far up` (50, shown on stage) above it, and resets `lowest` to where the hand is, so a
  hand held up high or a small wobble doesn't jump; move down, then up again. Space still works.
  No calibration step or `c` key any more. Basic and fix-the-bug versions unchanged.
- Card text (Session 9, AI tags, fail tests, misconceptions, challenges, app/offline) rewritten
  for hands. Game 6 (lean to steer) is now the first pose-detection game: its kicker, AI tags
  and teacher script no longer say "reused from Dino Jump". Squat counter button stays.
- The syllabus pairs Game 4 with pose detection; this is a deliberate change.
- Tested in the real editor (scripted hand blocks): waits for a hand; still hand, hand held
  high and a 30-step wobble don't jump; up 60 jumps; down-then-up jumps again; automatic
  hand flicks score 6 in 15 s.

### 15.31 Save to board: robot programs run without the computer (2026-11-28)

Before, Arduino blocks ran only while the board was on the USB cable (Studio sends every
block live); the only way to run alone was Show Arduino C++ → Arduino IDE → Upload.
The user chose "option 1": the board keeps a program itself (no compiler, no internet,
no account), not real C++ uploads (would need a compiler on a server or a big download).

- **Firmware 3** (`firmware/codeai-board`, 17.6 KB flash, 1 KB RAM free): a small
  interpreter (`vmStep`) runs a program kept in the Uno's **EEPROM (1 KB: 10-byte header +
  1014 bytes of code)**. At power-on a valid program (magic "CB", format 1, CRC-16) starts by
  itself and the board prints `CODEAI running saved program`. **Any serial command stops
  it** (outputs off) and the board is live again, so the green flag takes the board back.
  New commands: `E addr hex` (write), `K` (what is saved), `Q` (run it), `X` (forget it).
  Live blocks still work with firmware 2; saving needs 3 (Studio says "Prepare board").
- **Compiler** `src/runtime/arduino/bytecode.js` (opcodes in step with the firmware's enum):
  the one green flag script with Arduino blocks → stack bytecode (floats). Supports every
  Arduino block, wait, repeat/forever/if/else/until/while/wait until, stop, variables (start
  with their Studio values), up to 4 lists of 20 numbers, operators and math, My Blocks with
  inputs, Serial print of text/numbers/join. Stage blocks (say, move, sounds…) are skipped
  with a note; other hats stay in Studio (note). Refused with the reason: blocks that need
  the computer (keys, sprites, AI, timer…), text in variables or sums, two green flag
  scripts with Arduino blocks, programs over 1014 bytes. All 51 lesson programs fit (largest
  Week 33, 362 bytes).
- **Studio**: "Save to board (runs without computer)" button in the blocks, "Save" in the
  panel head, "Save to board" in the panel when connected. Saving stops the project, writes
  32-byte chunks, the header last (a pulled cable leaves no program, not a broken one),
  checks with K, starts it with Q. The panel then says the board runs its saved program,
  shows its Serial print in the Serial Monitor, dims the part cards, and offers "Forget it".
- Lesson pages: the robotics index and every C++ section mention Save to board; the
  curriculum's "Upload directly to the Arduino from mBlock" now reads "Save it to the
  Arduino in BlockML Studio (Save to board)". BlockML's app exporter message for Arduino
  projects points to Save to board.
- Tests: `test/save-to-board.test.js` (the real firmware in avr8js with an EEPROM that
  survives a restart: blink timing, LDR street light, ultrasonic barrier, Serial print and
  Scratch maths, My Blocks, lists, motors, start values, Studio takeover, Q/X, a damaged
  byte, a second save; refusals; every lesson project saved and run 300 ms without a program
  error); browser e2e `ONLY=save SKIP_ROVER=1` (35/35: save the parking barrier, it runs
  alone, also after a reset, green flag takes over, Forget it); `scripts/board-test.mjs COM5`
  for the real board (saves a blink + ticks, restart, takeover, forget).

**Waiting on the user (kit):** Prepare board (firmware 3), Save to board with R1 Blink and
R6 parking barrier, unplug, power from a power bank / 9 V battery: it runs; plug back in,
Connect board: the panel says the saved program runs; green flag takes over.

### 15.32 Stage 1A robotics: stronger Level 1 robotics (2026-12-18)

The curriculum moves to **levels split into stages** (4 levels × Stage A/B, one stage per
school year, default Classes 5–12; every stage has coding, AI and robotics). The user asked
for stronger Level 1 robotics than LED / traffic light / buzzer. Stage 1A (Class 5) now has
a robotics strand of 15 lessons in three modules: 11 new ones plus R1, R2, R4 and R7 reused
from Fundamental Robotics.

- **Builder** `extensions/starters/build-stage1a.mjs` → `/lessons/stage-1a/` (index + a
  project, a fix-the-bug project and a card per lesson, same card format as robotics;
  `roboticsPage` takes `card.footer`, `roboticsIndexPage` a header and `card.href` for
  reused lessons). In the build script after build-robotics; linked from `/lessons/`.
- **Inputs and outputs:** Push Button (input pull-up, pressed = 0, press counter),
  Colour Mixer (RGB LED on 9/10/11, a `colour red/green/blue` My Block; new part
  **blue LED** in arduino.js, cpp.js, board.js), Buzzer Piano (play tone / stop tone, keys
  A–K, Twinkle in a My Block, button doorbell), Knob Dimmer (potentiometer → `map` → PWM).
- **Moving parts:** Waving Cardboard Robot (button in the hand, `wave () times`),
  Animatronic Face (2 servos + 2 eye LEDs on 5/6, moods on keys, eyes blink in the loop),
  Railway Crossing Gate (lever arm on servo pin 3, warn first then lower), Weather Dial
  (Weather extension → servo 30/90/150°, test keys 1–3).
- **AI + robot:** Smile Light (face smile × 2.55 → PWM), Voice Light Switch (listen for
  on/off/blink), Hand-Up Flag (wrist y > 0 → servo). These and the weather dial need the
  laptop: no C++ section on their cards, a "why this one stays on the laptop" note instead.
- Teacher answers: group `stage-1a` (11 answers, order 2.5) in `api/_teacher/` and
  `gui/api/_teacher/`; `GROUPS` in api/teacher.js includes it.
- Gotcha: a My Block input and a variable with the same name make `x = x;` in the C++
  (the face lesson uses variable `eye glow` for input `eyes`).
- Tests: arduino-cpp (the 7 board-only lessons → C++ with no Studio-only blocks, and they
  compile for the Uno with ARDUINO_CLI), save-to-board (all Stage 1A projects: the 7 fit and
  run, 46–210 bytes; the AI ones are refused with the reason), teacher-api (3 groups);
  browser `test/browser/stage1a-e2e.mjs` 29/29 on the virtual board, with the face and hand
  AI scripted through the vision runtime (`v.faces` / `v.hands`).

**Waiting on the user:** kit test of the 7 board lessons; real camera/mic test of the 3 AI +
robot lessons; Stage 1A unplugged opening lesson and the booklet not built yet.

### 15.33 Stage 1B robotics: sensing, the first robot car, AI + robot (2026-12-19)

Stage 1B (Class 6) robotics strand, 14 lessons: 10 new + R3, R5, R5b, R6 reused, at
`/lessons/stage-1b/` (builder `extensions/starters/build-stage1b.mjs`, after build-stage1a;
linked from `/lessons/`). Teacher answers group `stage-1b` (10, order 2.6).

- **Sensing:** Plant-Thirst Alarm (soil sensor A0 < 300 → red LED + chirp, else green),
  Smart Dustbin (HC-SR04 7/8 opens a servo lid on 3, waits for the hand to go, counts uses,
  full after 10, button on 2 empties).
- **Robots that move** (car wiring = Intermediate Week 16-17: motor A left EN 11 IN 6/7,
  motor B right EN 3 IN 5/4, HC-SR04 9/10, line sensor A0; no tone() on the car because
  Timer2 also drives PWM 3 and 11): Motor & Driver (knob → map → speed, button reverses),
  Build the Car (square; turn wait 0.3 s = 90° on the virtual car), Robot Dance (move My
  Blocks with a seconds input), Keyboard Remote Control (arrow keys, no key = stop; laptop
  only), Line Follower (one sensor, edge following), Obstacle-Avoiding Car (distance > 0 and
  < 20 → stop, back, turn; saved to the board).
- **AI + robot** (laptop only): Hand-Sign Driver (fingers 1/2/3 → forward/left/right, fist
  or no hand → stop), AI Apple Sorter Arm (Game 2's good/bad/nothing classifier, > 80% bad →
  servo 9 pushes it off).
- **C++ fix:** a My Block input is `float` when any call passes it a decimal (it was always
  `int`, so `forwardForSeconds(0.5)` waited 0 ms on a real board). Test in arduino-cpp.
- Tests: arduino-cpp (7 board lessons, Uno compile), save-to-board (all Stage 1B projects,
  110–314 bytes), teacher-api (4 groups); browser `test/browser/stage1b-e2e.mjs` 33/33 (the
  virtual car drives a square back to its start, follows the oval, avoids the wall and rock,
  stops on "no hand"; each planted bug shows its symptom).
- Gotcha for tests: Arduino motor blocks each take a frame in Studio, so a spin turn on the
  virtual car overshoots a little; car tests allow ~10°.

**Waiting on the user:** a real 2WD car test (turn timing, stall speed, line sensor height);
camera test of Hand-Sign Driver and the sorter arm.

### 15.34 Stage 1A start: Thinking Like a Robot (unplugged), stage booklets (2026-12-19)

- **Thinking Like a Robot** (`/lessons/stage-1a/thinking-like-a-robot/`, 2 sessions, no
  computer): sense → think → act (our body, robot or not?), the human robot game on a 5 × 5
  floor grid with command cards (programmer / robot / checker, bugs and debugging, REPEAT as a
  loop, IF wall in front as a sensor), algorithms (lemonade, spot the bug), flowchart shapes,
  crossing the road, the night-lamp flowchart (an SVG; built later in R7), pairs draw an
  automatic door or doorbell. Printable command cards on the page; a "Common
  misconceptions" table for teachers (left out of booklets). New template
  `unpluggedPage(card)` in lesson-pages.mjs. First in the Stage 1A index (16 lessons).
- **Stage booklets** (`build-booklets.mjs`, `ONLY=` filter): Level 1 Stage 1A (Start, games
  1/3/4, AI 1/3/5/7/20, robotics strand; 24 lessons, 71 pages) and Stage 1B (games 2/5-8,
  AI 9/11/8/21, robotics strand; 23 lessons, 77 pages). Old course session numbers removed.
  `booklets/` is gitignored.
- Browser test stage1a-e2e 30/30 (index of 16; the unplugged page has both sessions, the
  flowchart and the cards).

### 15.35 Level 2 Stage 2A: a 32-session year and two AI + robot lessons (2026-12-19)

`/lessons/stage-2a/` (builder `extensions/starters/build-stage2a.mjs`, after build-stage1b;
linked from `/lessons/`). Stage 2A = Class 7 by default.

- **Plan (sessions 1–29, then catch-up, Stage 2A check, showcase):** Bridge 1–3, Week 1,
  Weeks 3–4 (Blink & Beat), Weeks 5–7 (AgriBot), AI 12–14, Weeks 8–10 (Health Guard), Weeks
  11–13 (Smart Home Hub), AI 15–18, Weeks 14–17 (Park Assist; Weeks 15+16 are one session for
  Stage 1B graduates, who already built a car), Mood Lamp, Talk to Your Smart Home (3
  sessions). Week 2 (traffic light, a third time for Level 1 children) is only for newcomers.
  The index computes the session numbers and checks they add up to 29.
- **Mood Lamp:** Text AI trained on starter sentences (Happy / Sad / Angry, 10 each; T opens
  the trainer) → RGB LED on 3/5/6 + servo mouth on 9 (the Servo library takes PWM on 9/10);
  < 60% sure → white "not sure". Bug: sure > 60.
- **Talk to Your Smart Home** (end-of-stage project): the Week 13 hub (LDR A0, thermistor A1,
  light 8, fan 9) gets modes auto / on / off; a second script asks for a sentence, the Text AI
  (5 commands, 8 starter sentences each) changes the mode, < 70% sure → asks again. Test
  table, little brain vs big brain challenge. Bug: if checks "Lights off".
- Teacher answers group `stage-2a` (2, order 2.8). Booklet `CODE-AI-Level-2-Stage-2A-Student-
  Booklet.pdf` (28 lessons, 83 pages; modules read from the stage page).
- Tests: browser `stage2a-e2e.mjs` 18/18 with the real Text AI (trains in the page; answers
  through the VM's QUESTION/ANSWER events); save-to-board refuses both with the reason;
  teacher-api 5 groups.

### 15.36 Level 2 Stage 2B: AI controls a robot, and the rest of Level 2 (2026-12-19)

`/lessons/stage-2b/` (builder `extensions/starters/build-stage2b.mjs`, after build-stage2a).
Stage 2B = Class 8 by default. Sessions 1–30 (computed, checked) + catch-up + Level 2 check.

- **Plan:** Sentinel (Weeks 18–20), AI controls a robot 1 (Hand-Follow Camera, AI 6 AprilTag
  tracker), Clean City (21–23), Guide Bot (24–26), Rescue Alert (27–29), AI 19 + AI 20,
  Mars Rover (30–32, Week 33 two sessions), AI controls a robot 2 (Voice-Driven Rover 2,
  Card-Coded Rover 2), capstone (Week 34, Week 35 three sessions, Week 36 showcase).
- **Hand-Follow Camera:** wrist x/y → map → pan 9 / tilt 10, move = gain × (target − now),
  gain 0.3; no hand → 90°, eye LED 7. Bug: gain 2.2 (oscillates).
- **Voice-Driven Rover:** a state machine (stopped / forward / back / left / right), words
  from the Voice AI (listen only for five words), millis() timers per state (forward stops
  after 3 s without a new word, turns 0.35 s, back 1 s), HC-SR04 9/10 brakes under 15 cm.
  Bug: "forward" does not restart its timer.
- **Card-Coded Rover:** AprilTags 1–4 = steps added to the list `program`, 5 runs it (repeat
  length, My Block `do step`), 6 clears; waits until the card is gone. Printable card
  layout on the page. Bug: no wait-until-gone.
- Teacher answers group `stage-2b` (3, order 2.9). Booklet Level 2 Stage 2B (25 lessons, 81
  pages); the booklet builder reads 2A and 2B modules from the stage pages.
- Tests: browser `stage2b-e2e.mjs` 17/17 (hands and tags scripted through the vision runtime,
  `v.codes`; voice through `window.__blockmlVoice`); unit 286.

### 15.37 Level 3 Stage 3A: Python and data, the Python Lab, the data logger (2026-12-19)

The user chose (2026-12-19) to write Level 3 Python in a new **Python Lab in BlockML**
(blockml.codeai.ltd/python.html; BlockML repo, `src/python/`), not Colab and not Python blocks.

- **Python Lab** (BlockML): CodeMirror editor, Run/Stop, output, answer box for `input()`,
  matplotlib charts, files (add / download), friendly error hints with the line marked. Pyodide
  in a worker, offline via BlockML's service worker (matplotlib added, +23 MB). The page and
  its worker are cross-origin isolated (BlockML vercel.json) for `input()` and Stop. Lessons
  open it with `#lab=` + base64url(deflate-raw(JSON {title, code, files})) — no server copy.
  Lesson files are copied into Python once per worker, so programs can append to them.
- **Data logger** (Studio Arduino blocks): `log (value) as [name]`, `clear the data log`,
  `rows in data log`. A name already in the current row starts a new row; `time_s` first.
  Board panel: Download CSV, Open in Python Lab (link with a starter program that charts
  every column). C++: `Serial.print("name="); Serial.println(value);`; Save to board refuses.
- **Stage 3A** `/lessons/stage-3a/` (builder `build-stage3a.mjs`, lessons as data in
  `starters/python-lessons.mjs`, page `pythonPage`, links `starters/python-lab.mjs`):
  30 sessions + catch-up + Stage 3A check. Module 1 Python basics (12 lessons, 14 sessions),
  Module 2 data, charts and the AI project cycle (7 lessons, 9 sessions: charts, pandas,
  groupby/correlation, honest charts, Will It Rain with a train/test split, best-fit line,
  privacy and fairness), Module 3 sensor data (Data Logger in Studio, Plot Your Sensor Log,
  Soil and Rain Station with a Studio project), capstone Data Story (3 sessions, rubric).
  Practice data is seeded and labelled "invented for this lesson".
- Tests: `test/python-lessons.test.js` runs every program and bug in Pyodide (43; set
  PYODIDE_PACKAGES=C:/blockml/public/pyodide to avoid downloads); data logger unit tests;
  browser `stage3a-e2e.mjs` 14/14 (logger → link → real Lab, lesson links run in the local
  Lab from C:/blockml/dist); unit 337. Booklet Level 3 Stage 3A (23 lessons, 58 pages).
- **Push order:** BlockML first (the Lab), then Studio (its links point at the Lab).

### 15.38 Level 3 Stage 3B: machine learning, honestly (2026-12-21)
- **Stage 3B** `/lessons/stage-3b/` (builder `build-stage3b.mjs`, Python lessons as data in
  `starters/python-lessons-3b.mjs`): 30 sessions + catch-up after Module 2 + Stage 3B check.
  Module 1 Python with libraries (8 lessons, 10 sessions: library tour, NumPy, images as
  numbers, cleaning data, distributions, objects, words as data, rainfall report). Module 2
  machine learning with scikit-learn (8 lessons, 10 sessions: k-NN classifier, decision tree,
  flood alarm with a confusion table and threshold, linear regression, overfitting by tree
  depth, k-means clustering, a spam filter, biased training data). Module 3 sensor ML: Room
  Logger (Studio: keys 1/2/3/0 label rows of light + temp), Train a Model on Your Sensor Data
  (tree rules `temp <= 540.5`, `light <= 379`; the bug leaks `time_s`), Model on the Board
  (Studio: the rules as if-else, green / yellow / red LED on 8 / 9 / 10, Save to board works),
  The Honest Test (real-world accuracy against the lab test). Capstone ML project, 4 sessions,
  baseline vs model, model card, rubric. Practice data seeded and labelled as invented.
- scikit-learn and scipy come from Pyodide's packages; BlockML already ships them offline
  (`prepare-offline.mjs`), so Stage 3B needs no BlockML change.
- Tests: `python-lessons.test.js` runs every 3A + 3B program and bug (80); the Python test
  runner now reads multi-line Python errors; save-to-board covers stage-3b; browser
  `stage3b-e2e.mjs` 18/18 (Room Logger labels, pause and its bug, board model LEDs and its bug,
  index 21 lessons / 30 sessions, scikit-learn lessons run in the local Lab); unit 378.
  Booklet Level 3 Stage 3B (21 lessons, 59 pages). Booklets now force `pre-wrap` on code:
  the inline `white-space:pre` of Python code boxes let long lines widen the whole PDF.

### 15.39 Level 4 Stage 4A: the Raspberry Pi, and AI on the device (2026-12-22)
The user chose (2026-12-22) **Raspberry Pi 4/5 + camera** for Level 4, with the Uno from Levels
1–3 attached by USB (not Pico W, ESP32 or laptop-only), knowing a kit costs about ₹8–12k and
that home practice needs a kit or the practice photos.
- **CODE AI toolkit for the Pi** (`extensions/pi/`, GPL-3.0): Python package `codeai` —
  `Uno` (pyserial client for the CODE AI firmware's line protocol, finds the board on USB,
  thread-safe, friendly `UnoError`s), `Camera` (Picamera2 if there is a Pi camera, else
  OpenCV webcam; `CODEAI_CAMERA_FILES` = practice photos), `FaceFinder` (YuNet),
  `ObjectFinder` (NanoDet-Plus, 80 COCO labels), `ImageFeatures` (MobileNetV2 with a second
  output: 1280 pooled features + ImageNet guesses), `show` / `draw_box` / `draw_text`,
  `python -m codeai` (set-up check). Models from the OpenCV Model Zoo (MIT / Apache-2.0,
  `pi/models/LICENSES.txt`), run by OpenCV's dnn module, so no extra AI runtime on the Pi.
  Practice photos: NASA crew (public domain), fruit bowl (public domain), Berlin street (CC0).
- **setup.sh** (served at `/pi/setup.sh`; `curl -sSL https://studio.blockml.codeai.ltd/pi/setup.sh | bash`):
  needs Raspberry Pi OS 64-bit based on Debian 13 Trixie (refuses Bookworm: its OpenCV is 4.6);
  all Python libraries from apt (python3-opencv 4.10, picamera2, gpiozero, lgpio, serial,
  flask, pandas, matplotlib, sklearn), so Thonny's system Python works without a venv; adds the
  user to gpio/dialout/video; downloads toolkit, models and photos into `~/codeai` with
  SHA-256 checks (lines written by the builder); `codeai.pth` in the user site makes
  `import codeai` work. `/pi/` is skipped by the Studio service worker.
- **Stage 4A** `/lessons/stage-4a/` (builder `build-stage4a.mjs`, lessons as data in
  `starters/pi-lessons-4a.mjs`, page `piPage`: download .py / Copy / 🐞 download, kit,
  GPIO wiring with physical pin numbers, safety box): 30 sessions + catch-up after Module 3 +
  Stage 4A check; 24 lessons. Module 1 Meet the Pi (set up + toolkit, terminal, CSV logs; 3). Module 2
  gpiozero (blink, button events, traffic lights, PWM/RGB, TonalBuzzer sargam, HC-SR04 with a
  1k/2k divider, servo temperature gauge, PIR alarm; 8). Module 3 Pi + Uno (why the Pi needs
  the Uno, two boards one program, logger + matplotlib, Flask dashboard (2), phone remote with
  a secret code and 403, start at power-on with cron `@reboot` + held-button shutdown; 7).
  Module 4 camera + AI on the device (timelapse, colour tracker HSV + Uno servo (2), motion
  camera, face finder + detection-vs-recognition ethics, object finder + speed, teach the Pi:
  collect.py + MobileNet features + k-NN (2); 8). Capstone smart device (4): starter
  watches for a COCO label 3 pictures in a row, Uno LED + buzzer, CSV log; device card, rubric.
  Pins: LEDs 17/27/22, button 26, buzzer 18, RGB 13/19/6, HC-SR04 trig 23 / echo 24, servo 12,
  PIR 16; Uno: LDR A0, thermistor A1, pot A2, servo 5, LED 8, buzzer 6.
- **Tests** (laptop, no Pi): `test/pi-run.mjs` + `test/pi/run_program.py` run each program in
  CPython with gpiozero MockFactory (PWM pins, HC-SR04 trigger pin, CPU temperature file, pin
  history `watch()`), the simulated Uno on TCP (`test/sim/uno-tcp.mjs`, real firmware; a
  control port sets analog values and reads pins / servo pulses), practice photos, Flask on a
  free port, `input()` answers, and a sped-up clock (`CODEAI_UNO_TIMEOUT` scales with it). `pi-lessons.test.js` 47 (every program and
  🐞 version), `pi-toolkit.test.js` 3, `pi-setup.test.js` 5 (bash with stub sudo/apt/dpkg,
  local site: checksums, re-run skips, damaged download refused, Bookworm refused),
  `stage4a-pages.test.js` 25 (downloads = tested programs, links); unit 458. Booklet Level 4
  Stage 4A (24 lessons, 78 pages; the on-screen download box is `data-screen-only`). Python for the tests:
  `extensions/.venv-pi` from `pi/requirements-test.txt` (OpenCV 4.10 like Trixie; PI_PYTHON).
  Harness gotchas: on Windows Ctrl+C cannot interrupt `wait_for_press()` / a sensor's first
  reading (end() force-exits after 2 s); mock pins run event functions in the driver's thread;
  Python 3.14 `functools.partial` binds as a method (the clock patch is a callable object).
- **Not yet tested on a real Pi** (no Pi here): Picamera2 colour order and frame rate, imshow
  windows next to Picamera2, gpiozero on lgpio (servo jitter, DistanceSensor accuracy), the
  real set-up script on Trixie, cron start, Studio's Prepare board from Chromium on the Pi.
  Home practice beyond the practice photos (a virtual Pi in the Python Lab) is a possible
  phase 2.

### 15.40 Level 4 Stage 4B: an autonomous robot, designed and tested (2026-12-23)
Curriculum row: Class 12, systems design, autonomous behaviour, safety testing; end project a
competition or ATL-style entry. One machine all year: the Level 1–2 robot car with the Pi 4/5
and camera on board (USB-C power bank 5 V 3 A for the Pi; the motors keep their own battery),
the Uno on the Pi's USB driving the L298N (left EN 11 IN 6/7, right EN 3 IN 5/4) and the
HC-SR04 (trig 9, echo 10).
- **Firmware 4**: `G <ms>` arms a guard; if no message arrives for that long the board runs
  allOff() and prints "CODEAI guard: no message for N ms, all outputs off" (once; any message
  re-arms). Version "CODEAI 4". Backward compatible (Studio needs ≥2, save-to-board ≥3), but
  **every Uno needs Prepare board once** for the car lessons. 17870 bytes flash.
- **Toolkit 1.1**: `Car` (codeai/car.py: drive/forward/backward/spin/stop, `wait()` that keeps
  the guard fed (time.sleep while driving is a freeze, on purpose), `keep_alive`, distance_cm,
  guard=1.0 s by default, refuses firmware < 4 with Prepare-board words, stops + G 0 at exit).
  **Virtual world** (codeai/sim.py): `Uno("virtual[:world]")` or `CODEAI_SIM`; Camera() uses it.
  4 px/cm floor; differential drive with dead zone 25%, right motor 0.97, 0.2 s inertia; camera
  is a perspective warp of the floor with 0.1 s latency and noise; HC-SR04 as 5 beams ±15° with
  jitter; bumps, laps, moving things, things that leave after a 3 s wait; faults
  (`CODEAI_SIM_FAULT` camera-dark / camera-frozen / sensor-zero / left-motor-weak after
  `CODEAI_SIM_FAULT_AT`); `CODEAI_SIM_START`, `CODEAI_SIM_SPEED`; live window; report + map
  jpg at exit. Worlds: line, track, obstacle, cards, ball, room, course.
  **Home practice**: `/pi/get_codeai.py` (made by build-stage4a.mjs with SHA-256 sums)
  downloads the toolkit's .py files next to itself on any laptop with `pip install
  opencv-python numpy pyserial`, then tries the virtual car. This answers 15.39's "phase 2" for
  the car; the AI models still need the Pi.
- **Stage 4B** `/lessons/stage-4b/` (builder `build-stage4b.mjs`, data `pi-lessons-4b.mjs`,
  piPage now offers lesson data files): 30 sessions + catch-up + Stage 4B check, 24 lessons.
  M1 Systems design (requirements + trial log, state machine, loop timing, parts as classes,
  black box; 5). M2 The car and its safety layers (meet the car, guard + stop button,
  calibrate, stopping distance, phone remote with watchdog (2), power and heat; 7). M3
  Autonomy (see the line, follow it with P (2), PD on the track with a lap timer, obstacle with
  hysteresis, colour signs, chase the ball, people first with ObjectFinder (photos), explore
  and map with dead reckoning (2); 10). M4 Safety testing (FMEA hazards, many-run test runner
  with subprocess + seeded random starts, fault injection with health checks, decision log
  that answers "why?"; 4). Capstone (4): course robot starter (PD, red sign, obstacle wait,
  green lap strip, dark-camera check, CSV decision log, 2 laps), standard course scoring,
  robot card, rubric, own-task ideas. Every bug shows a real symptom in the virtual world.
- **Tests**: `pi-lessons-4b.test.js` (every program + 🐞 in the virtual world; slow: about
  10 min), shared checks in `test/pi-check.mjs`; `pi-toolkit.test.js` +2 (Car guard on the
  real-firmware sim, virtual world with a fault), `pi-setup.test.js` +2 (get_codeai.py,
  damaged download), `stage4b-pages.test.js`, firmware guard test; unit 488 + 47 in pi-lessons-4b. Booklet Level 4 Stage 4B
  (24 lessons, 97 pages).
- **Not yet tested on a real car + Pi**: camera mount angle vs CAMERA_VIEW, real line
  thresholds and PD gains, HC-SR04 through the Uno at 30 Hz, power bank brown-outs, the guard
  on real hardware. The sim's numbers are tuned to feel like a TT-motor car, not measured.

### 15.41 Level 3 becomes Python robotics on the Raspberry Pi (2026-12-24)
User decision: Levels 3 and 4 swap. **Level 3 (Class 8–9)** = Python taught through the robot
(Pi 4/5 + camera + the Uno car), reusing the Stage 4A/4B lessons and filling the robotics gaps
(PID with wheel encoders, a maze, a robot arm, chassis design, soldering). **Level 4
(Class 10–12)** = Python data analysis and machine learning (today's 3A/3B, made deeper). A
separate robotics course (Classes 8–12) comes later. Every level = **40 classes of 80 min**,
one visit a week, both stages in one year; pages number **classes**, not 40-min sessions.
Students arrive from blocks, so Module 1 teaches Python from zero next to the blocks they know
(forever ↔ `while True`, repeat ↔ `for`, My Blocks ↔ `def`).

Lesson map (C = class of 80 min; slugs of today's lessons, NEW = to write):
- **3A Python through the robot (20)**
  - M1 From blocks to Python on the Pi (5): C1 set-up-pi + hello Python · C2 blink (import,
    sleep, for, variables, input) · C3 button (if/else, while True, events) · C4
    traffic-lights (functions) · C5 buzzer-music + pwm-colour (lists, tuples, numbers).
  - M2 Sensors, files and the Uno (5): C6 distance-sensor · C7 servo-gauge + motion-alarm ·
    C8 terminal + files-and-logs · C9 uno-friend + two-boards · C10 sensor-chart (the data
    bridge to Level 4).
  - M3 Camera, AI and the web (6): C11 camera + motion-camera · C12 colour-tracker · C13
    face-finder + object-finder · C14 teach-the-pi · C15 web-dashboard · C16 remote-control +
    power-on.
  - M4 The first robot car (3): C17 meet-the-car + guard-and-stop · C18 calibrate +
    stopping-distance · C19 remote-car.
  - C20 Stage 3A check and showcase. (smart-device capstone → extension.)
- **3B The autonomous robot (20)**
  - M5 Systems design (3): requirements, state-machine, loop-timing, parts-as-classes,
    black-box, power-and-heat.
  - M6 Line following (5): NEW IR line sensors through the Uno with P steering · see-the-line +
    follow-the-line (2) + smooth-and-fast · NEW wheel encoders (speed and distance) · NEW PID
    speed control with encoders. Encoders need firmware 6 (pulse counting) + sim support.
  - M7 Obstacles and challenges (4): obstacle-on-the-line, colour-signs, chase-the-ball,
    people-first · NEW maze solver (wall following, 2 classes). explore-and-map → extension.
  - M8 Robot arm (3): NEW joints and angles · NEW pick and place · NEW camera-guided pick.
  - M9 Make it real (2): NEW chassis design (cardboard / 3D print, centre of mass) · NEW
    soldering and battery power.
  - M10 Safety and Mission Day (3): hazards + test-many-times + break-it + explain-decisions,
    then the Mission Day competition (2).
Build order: (1) stage swap (3A/3B ↔ 4A/4B folders, redirects, class numbering) + M1 rewrite;
(2) the new 3B lessons; (3) the new Level 3 books; (4) the old 3A/3B books become Level 4.

**Built 2026-12-24 (local commits, not pushed; the user wants Level 3 kept local for now).**
- 3A = 20 classes as planned, except: C4 is the new **morse-messenger** (functions with
  `def`) instead of traffic-lights, and the smart-device capstone stays as C19–20.
- 3B = 20 classes: Systems design (3) · Line following (5: NEW ir-line-sensors, see-the-line,
  follow-the-line, smooth-and-fast, NEW wheel-encoders, NEW pid-speed) · Obstacles and mazes
  (4: obstacle-on-the-line, colour-signs, chase-the-ball, people-first, NEW wall-maze, NEW
  line-maze) · The robot arm (3: NEW arm-joints, pick-and-place, camera-pick) · Make it real
  (2: NEW chassis-design, solder-and-power) · Safety testing (1: hazards, break-it) · Mission
  Day (2). Extra lessons, not in the 20: explore-and-map, test-many-times, explain-decisions.
- Firmware 6: `C pin reset` (pulse counting on pin-change interrupts, up to 4 pins) and `L`
  (A0–A5 in one message). Toolkit: `uno.count()`, `uno.analog_all()`, `car.line()`,
  `car.counts()`, `car.right_distance_cm()`. Virtual worlds `floor`, `maze`, `line-maze`; the
  virtual car has the IR array (A4 left … A0 right), encoders (pins 2, 8) and a right sonar (12/13).
- New lesson data: starters/pi-lessons-3b-robotics.mjs; the plan: starters/level3-plan.mjs.
- Arm wiring: base 3, shoulder 5, elbow 6, gripper 9 (the firmware's 4 servo slots), servos on
  their own supply. Practice photos arm-mat-1/2.jpg are drawn by scripts/make-arm-photos.py.
- Next: the two new Level 3 books; then the old 3A/3B books become Level 4.
