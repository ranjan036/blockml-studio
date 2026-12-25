// CODE AI Class 5 (before Level 1): 48 classes in 9 units. Short, playful projects where the
// student is the controller (keys, mouse, hand, face, voice), AI shown as something you see and
// use (not how a model works inside), first robots with the basic Uno kit, and computer skills.
// Inspired by how Codingal (short modules, apps as well as games, a badge per module) and
// STEMpedia (algorithms first, robots and computer skills every year) design for this age;
// nothing is copied. build-class5.mjs builds the lessons; the Class 5 book follows this order.
//
// kind: 'game' | 'app' | 'ai' (a Studio project), 'robot' (Uno project), 'unplugged' (no computer),
// 'ict' (computer skills, done with free tools), 'project' (students' own work, no starter).
export const CLASS5_UNITS = [
  { n: 1, title: 'Think Like a Coder', icon: '🧠', badge: null, color: '#0f766e',
    about: 'Algorithms, flowcharts and breaking a problem into parts; then a first sprite that walks, swims and chases.',
    lessons: [
      ['robot-friend', 'unplugged', 'My Robot Friend', 'algorithms, flowcharts, decomposition'],
      ['walking-cat', 'game', 'Walking Cat', 'sequence, costumes, forever'],
      ['hungry-fish', 'game', 'Hungry Fish', 'follow the mouse, touching, go to random'],
      ['cat-and-mouse', 'game', 'Cat and Mouse', 'point towards, game over'],
    ] },
  { n: 2, title: 'Animation Studio', icon: '🎬', badge: 'Animator', color: '#7c3aed',
    about: 'Characters that talk, glide, dance and travel through space, and a first look at AI that sees your face.',
    lessons: [
      ['birthday-card', 'game', 'Birthday Card', 'say, glide, sounds, backdrops'],
      ['earth-to-saturn', 'game', 'Earth to Saturn', 'messages, sequence, facts'],
      ['dance-party', 'game', 'Dance Party', 'repeat, timing, music'],
      ['emoji-mirror', 'ai', 'Emoji Mirror', 'AI sees your face: if, costumes'],
      ['my-animated-story', 'project', 'My Animated Story', 'plan, build, share'],
    ] },
  { n: 3, title: 'You Are the Controller', icon: '🖐️', badge: 'Game Controller', color: '#db2777',
    about: 'Your hand, head, voice and claps control the game: AI that sees and hears you.',
    lessons: [
      ['parachute-pal', 'ai', 'Parachute Pal', 'hand up = fly up, if / else'],
      ['fruit-catcher', 'ai', 'Fruit Catcher', 'your nose moves the basket, score'],
      ['loud-rocket', 'game', 'Loud Rocket', 'loudness, a sensor number'],
      ['air-painter', 'ai', 'Air Painter', 'draw with your fingertip, pen'],
      ['talking-pet', 'ai', 'Talking Pet', 'voice commands'],
      ['controller-challenge', 'project', 'Controller Challenge', 'choose a controller for a game'],
    ] },
  { n: 4, title: 'Apps That Help', icon: '📱', badge: 'App Maker', color: '#1d4ed8',
    about: 'Useful little apps: a calculator, a quiz, a talking times-table tutor, a class vote and a QR code reader.',
    lessons: [
      ['calculator', 'app', 'My Calculator', 'ask, answer, + − × ÷'],
      ['quiz-master', 'app', 'Quiz Master', 'if, score, your own questions'],
      ['times-table-tutor', 'app', 'Times-Table Tutor', 'repeat, a counter, the computer speaks'],
      ['class-vote', 'app', 'Class Vote', 'click a sprite, counting votes'],
      ['qr-reader', 'ai', 'QR Code Reader', 'AI reads codes'],
    ] },
  { n: 5, title: 'Game Maker', icon: '🎮', badge: 'Game Maker', color: '#ea580c',
    about: 'Real games: a maze, a guessing game, balloons, meteors and a race, then your own game.',
    lessons: [
      ['maze-runner', 'game', 'Maze Runner', 'arrow keys, if touching a colour'],
      ['guess-my-number', 'game', 'Guess My Number', 'random, bigger or smaller'],
      ['balloon-pop', 'game', 'Balloon Pop', 'clones, random, score'],
      ['meteor-dodge', 'game', 'Meteor Dodge', 'lives, game over'],
      ['race-car', 'game', 'Race Car', 'steering, stay on the road'],
      ['game-jam', 'project', 'Game Jam', 'make your own game'],
    ] },
  { n: 6, title: 'Teach the Computer', icon: '🤖', badge: 'AI Explorer', color: '#0891b2',
    about: 'What AI is and where we meet it; teach it with examples; talk to it safely; see when it is wrong.',
    lessons: [
      ['what-is-ai', 'ai', 'What Is AI?', 'AI names what the camera sees'],
      ['happy-or-sad', 'ai', 'Happy or Sad?', 'teach with photos: examples and how sure'],
      ['rock-paper-scissors', 'ai', 'Rock, Paper, Scissors', 'hand shapes, random, who wins'],
      ['weather-buddy', 'ai', 'Weather Buddy', 'live data: what to wear today'],
      ['talk-to-ai', 'ai', 'Talk to an AI Safely', 'a chatbot, good questions, safety rules'],
      ['ai-makes-mistakes', 'unplugged', 'When AI Gets It Wrong', 'mistakes, fairness, checking'],
    ] },
  { n: 7, title: 'First Robots', icon: '🔌', badge: 'Robot Builder', color: '#16a34a',
    about: 'The Arduino Uno: lights, a traffic signal, a doorbell, a lamp that switches itself on, music, a waving arm and a face-lock light.',
    lessons: [
      ['what-is-a-robot', 'unplugged', 'What Is a Robot?', 'sense, think, act; meet the Uno'],
      ['blink-and-chase', 'robot', 'Blink and Chase', 'LED, wait, repeat'],
      ['traffic-light', 'robot', 'Traffic Light', 'sequence on real lights'],
      ['doorbell', 'robot', 'Doorbell', 'button: an input, buzzer: an output'],
      ['night-lamp', 'robot', 'Night Lamp', 'light sensor, if dark'],
      ['robot-music', 'robot', 'Robot Music', 'buzzer notes, a tune'],
      ['waving-robot', 'robot', 'Waving Robot', 'servo: how robots move'],
      ['face-lock-light', 'robot', 'Face-Lock Light', 'AI + robot: smile to unlock'],
      ['my-robot', 'project', 'My Robot', 'build and show a robot of your own'],
    ] },
  { n: 8, title: 'Computer Skills', icon: '💻', badge: 'Computer Smart', color: '#475569',
    about: 'Know your computer, files and screenshots, drawing and documents, a first spreadsheet, the internet and email.',
    lessons: [
      ['know-your-computer', 'ict', 'Know Your Computer', 'parts, input and output, the operating system'],
      ['files-and-screenshots', 'ict', 'Files, Folders and Screenshots', 'save, find, capture the screen'],
      ['draw-and-write', 'ict', 'Draw and Write', 'a drawing app and a document'],
      ['first-spreadsheet', 'ict', 'My First Spreadsheet', 'rows, columns, a class list'],
      ['internet-and-email', 'ict', 'Internet and Email', 'browsing, email, staying safe'],
    ] },
  { n: 9, title: 'My Big Project', icon: '🏆', badge: 'Class 5 Coder', color: '#ca8a04',
    about: 'Plan and build a game, app or robot with AI in it, then show it to your family.',
    lessons: [
      ['capstone', 'project', 'My Big Project', 'plan, build, test'],
      ['show-day', 'project', 'Show Day', 'present, explain, celebrate'],
    ] },
];

export const CLASS5_LESSONS = CLASS5_UNITS.flatMap((u) => u.lessons.map(([slug, kind, title, idea]) => ({ unit: u.n, slug, kind, title, idea })));
