// All English text. For another language, copy this file and translate it.
// In lesson texts [7] becomes the name of the note 7 semitones above home on the
// learner's own shvi, so the lessons are right for a shvi in any key.

export const ui = {
  app: "Shvi school",
  nav: { course: "Course", practice: "Practice", songs: "Songs", tuner: "Tuner", shvi: "My shvi" },
  covered: "covered",
  open: "open",
  thumb: "thumb, at the back",
  broke: (msg) => `Something broke: ${msg}. Reload the page to continue. Your progress is saved.`,
  micOn: "Microphone is on",
  micOff: "Turn it off",
  start: "Start",
  again: "Do it again",
  stop: "Stop",
  back: "Back",
  next: "Next",
  hearIt: "Hear it",
  loud: "blow harder",
  best: (n) => (n === 1 ? "Best: 1 star" : `Best: ${n} stars`),
  stars: (n) => `${n} of 3 stars`,
  mic: {
    blocked: "The microphone is blocked for this page. Allow it in the browser's site settings, then try again.",
    missing: "No microphone was found. Connect one, then try again.",
    busy: "Another app is using the microphone. Close it, then try again.",
    unsupported: "This browser gives the page no microphone. Open it over https in Chrome, Edge, Firefox or Safari.",
    lost: "The microphone was disconnected. Connect it, then start again.",
    other: "The microphone did not start. Reload the page and try again.",
  },
  hint: {
    "octave-up": "Right fingers, but too high. Blow more softly.",
    "octave-down": "Right fingers, but too low. Blow harder until it jumps up.",
    high: (name) => `That is too high${name ? `, about ${name}` : ""}. Check that every covered hole is sealed.`,
    low: (name) => `That is too low${name ? `, about ${name}` : ""}. Check which fingers should be up.`,
  },
};

export const match = {
  title: "First, let the app hear your shvi",
  text: "Every shvi sounds a little different. Cover the thumb hole and holes 1 and 2, leave the rest open, and blow gently for 2 seconds. The app then knows where your other notes should be.",
  button: "Listen to my note",
  hold: "Hold it...",
  wait: "Listening...",
  done: (name) => `Got it. Your shvi is probably in ${name}.`,
};

export const course = {
  title: "Learn the shvi",
  lead: "Short lessons from the first sound to real songs. Take them in order, or jump to any of them.",
  go: "Start here",
  goOn: "Continue",
  allDone: "You finished every lesson. Songs and daily practice keep you going.",
  daily: "Today's practice, about 5 minutes",
  streak: (n) => (n === 1 ? "1 day of practice in a row" : `${n} days of practice in a row`),
  finish: "Finish lesson",
  finished: "Finished",
  nextLesson: "Next lesson",
  toCourse: "All lessons",
  right: "Right.",
  wrong: "Not quite.",
  tapNotes: "Tap a note to hear it and see its fingering.",
  openSong: "Open the song",
  openTuner: "Open the tuning test",
};

export const practice = {
  title: "Practice",
  lead: "Every exercise is open. Three stars means you can move on to a harder one.",
  cannot: "The tuning test did not find all the notes this exercise needs on your shvi.",
  groups: {
    breath: "Breath: long notes",
    fingers: "Fingers: clean changes",
    scales: "Scales and jumps",
    tongue: "Tongue: playing on the beat",
    ear: "Ear: hear it, then play it",
  },
  names: {
    "long-first": "One long note",
    "long-three": "Three long notes",
    "long-low": "Long low notes",
    "long-eight": "Eight seconds each",
    "long-high": "Long high notes",
    "change-9-7": "[9] and [7], back and forth",
    "change-7-5": "[7] and [5], back and forth",
    "change-5-4": "[5] and [4], back and forth",
    "change-2-0": "[2] and [0], back and forth",
    "change-9-10": "[9] and [10], back and forth",
    "change-thumb": "Thumb: [10] and [12]",
    "names-five": "Find the note: five notes",
    "names-all": "Find the note: whole octave",
    "scale-three": "Three notes down and up",
    "scale-five": "Five notes down and up",
    "scale-octave": "The whole octave",
    "jumps-thirds": "Skip one note",
    "jumps-home": "Jumps from the home note",
    "scale-major": "Major scale from [5]",
    "jumps-octave": "Octave jumps",
    "beat-60": "One note per beat, slow",
    "beat-90": "One note per beat, faster",
    "beat-two": "Two notes per beat",
    "beat-two-fast": "Two notes per beat, faster",
    "beat-three": "Three notes per beat",
    "echo-two": "Echo two notes",
    "echo-three": "Echo three notes",
    "echo-four": "Echo four notes",
    "hear-direction": "Up, down or the same?",
    "hear-distance": "How far apart?",
  },
  how: {
    long: (s) => `Hold each note for ${s} seconds. Keep the line as flat as you can.`,
    notes: "Play the notes in order. The app waits for each one, so take your time and keep it clean.",
    names: "You see only a name. Find the fingering yourself. If you get stuck, the drawing helps after a few seconds.",
    beat: (n) => `Listen to 4 clicks, then start a new note on every ${n === 1 ? "click" : n === 2 ? "half click, two per beat" : "third of a click, three per beat"}. Touch the tongue behind your teeth, as if saying "doo".`,
    echo: "Listen, then play the same notes back.",
    quiz: "Listen to two notes and answer. You don't need your shvi for this one.",
  },
};

export const run = {
  hold: (name) => `Hold ${name}`,
  play: (name) => `Play ${name}`,
  silence: "Listening...",
  steady: "Good, keep it still...",
  noteOf: (i, n) => `Note ${i} of ${n}`,
  roundOf: (i, n) => `Round ${i} of ${n}`,
  countIn: "Listen to the count...",
  now: "Now!",
  listen: "Listen...",
  yourTurn: "Your turn",
  tryAgain: "Not quite. Listen once more.",
  reveal: "Here is the first note. Try once more.",
  higher: "Higher",
  lower: "Lower",
  same: "The same",
  gap: { 2: "A step", 4: "A third", 7: "A fifth", 12: "An octave" },
  replay: "Play it again",
  result: {
    long: (w) => `On average your notes moved by ${w} cents either way. ${w <= 7 ? "Very steady." : w <= 12 ? "Good. Under 7 is very steady." : "Try a slower, softer breath, like warming a cold window."}`,
    notes: (miss, pace) => `${miss === 0 ? "No wrong notes" : miss === 1 ? "1 wrong note" : `${miss} wrong notes`}, at ${pace} notes a minute.`,
    beat: (ms, missed) => `${missed ? `${missed} ${missed === 1 ? "beat" : "beats"} missed. The others were` : "Your notes were"} ${ms} thousandths of a second off on average. ${ms <= 30 ? "That is tight." : ms <= 55 ? "Good. Under 30 is tight." : "Count out loud first, then play."}`,
    beatNone: "No notes were heard on the beat. Wait for the 4 clicks, then start.",
    rounds: (ok, n) => `${ok} of ${n} right on the first try.`,
  },
  beatChart: "How early or late each note came, in thousandths of a second",
  early: "early",
  late: "late",
  missed: "missed",
};

export const songs = {
  title: "Songs",
  lead: "Every song is moved to where your shvi can play it. Start with the ones marked easy.",
  groups: { armenian: "Armenian", easy: "Easy classics", irish: "Irish" },
  levels: { 1: "easy", 2: "medium", 3: "harder" },
  needsHigh: "uses high notes",
  cannot: (n) => `needs ${n} ${n === 1 ? "note" : "notes"} your shvi does not have`,
  modes: { listen: "Listen", wait: "Play, it waits for me", tempo: "Play in tempo" },
  about: {
    listen: "Hear the song and watch the fingers.",
    wait: "The song moves on when you play the right note.",
    tempo: "The song runs by itself. You get stars for the notes you hit.",
  },
  speed: "Speed",
  sheet: "Show sheet music",
  octave: "Written one octave lower than it sounds, as usual for small flutes.",
  source: "Where the notes come from",
  done: {
    wait: (miss) => (miss === 0 ? "You played the whole song without a wrong note." : `You reached the end, with ${miss} wrong ${miss === 1 ? "note" : "notes"} on the way.`),
    tempo: (good, all) => `${good} of ${all} notes were right.`,
  },
  tip: {
    0: "Try it slower, or let the app wait for you first.",
    1: "Good start. Slow down a little until most notes land.",
    2: "Nearly there. Go over the red notes once in the waiting mode.",
    3: "Excellent. Raise the speed or pick a harder song.",
  },
};

const cents = (n) => `${Math.abs(Math.round(n))} cents ${n > 0 ? "sharp" : "flat"}`;

export const tuner = {
  title: "Tuner",
  lead: "Play each note once. You get the key of your shvi and see which notes are off.",
  sections: { test: "Tuning test", result: "Result", live: "Live tuner", how: "How it measures" },
  off: (n) => (Math.round(n) === 0 ? "exactly in tune" : cents(n)),

  intro: (n) => `You play ${n} notes, from all holes covered to all holes open. Hold each one steady for about 2 seconds, then stop blowing before the next. It takes about a minute. You can skip notes that don't sound.`,
  start: "Start the test",
  whereThumb: "Where is the thumb hole on the back?",
  below: "Between holes 1 and 2",
  above: "Above hole 1",
  noteOf: (i, n, got) => `Note ${i} of ${n}${got ? `. Got ${got}.` : ""}`,
  redo: "Measuring this note again",
  heard: (note) => `Heard ${note}`,
  state: { release: "Stop blowing for a moment.", listen: "Listening...", hold: "Hold it steady..." },
  first: "Cover all 8 front holes and the thumb hole. Blow gently.",
  liftFirst: "Lift the finger from hole 8, the one closest to the open end.",
  lift: (h) => `Also lift the finger from hole ${h}.`,
  liftThumb: "Also lift your thumb off the back hole.",
  lastThumb: "Lift your thumb too. Now everything is open.",
  last: (h) => `Lift the finger from hole ${h}. Now everything is open.`,
  playWith: (holes) => `Play with ${holes}.`,
  playHigh: (holes) => `Play with ${holes}, and blow harder so the note jumps up an octave.`,
  holes: (front, thumb) => {
    if (!front.length && !thumb) return "every hole covered";
    const parts = [];
    if (front.length) parts.push(`${front.length === 1 ? "hole" : "holes"} ${front.join(", ")}`);
    if (thumb) parts.push("the thumb hole");
    return `${parts.join(" and ")} open`;
  },
  problems: {
    unsteady: (w) => `That note moved by ${w} cents while you held it. Play it again with a slow, even breath.`,
    overblown: "That jumped up an octave. Blow more softly.",
    "previous-overblown": "That is far below the note before it, so the one before was probably blown too hard. Go back and play it softly.",
    "not-higher": "That is no higher than the note before it. Check that you lifted the right finger and that the others seal their holes.",
    "big-jump": "That jumped up more than expected. A finger above may not be sealing its hole.",
    "still-low": "That is still the low note. Blow harder until it jumps up an octave.",
    "too-high": "That went above the octave. Blow a little softer.",
  },
  goBack: "Go back one note",
  retry: "Try again",
  keep: "Keep it anyway",
  skip: "Skip this note",
  stopTest: "Stop the test",
  measured: (n, all) => (n === all ? `All ${all} notes are measured.` : `${n} of ${all} notes are measured.`),
  offerUpper: "You can also check 5 notes of the upper octave, the ones you get by blowing harder.",
  missing: (n) => `Measure the missing ${n === 1 ? "note" : `${n} notes`}`,
  upper: "Test the upper octave",
  clear: "Clear and start over",
  resume: "Continue the test",
  stopped: (n, all) => `The test stopped after ${n} of ${all} notes.`,

  empty: "Nothing measured yet. Run the tuning test and the result appears here.",
  soFar: (n, all, running, need) => `${n} of ${all} notes measured. ${running ? "The result appears when the test ends or you stop it." : `A result needs at least ${need}.`}`,
  shaky: (n, all) => `Too unsteady to judge: ${n} of ${all} notes moved while you held them`,
  shakyWhy: "With notes this shaky, the errors below may come from the breath and not from the shvi. Practise long notes, then measure again.",
  verdict: (slight, bad, all) =>
    bad === 0 && slight <= 2 ? "Your shvi is well in tune with itself"
    : bad === 0 ? "Your shvi is mostly in tune with itself"
    : bad <= 2 ? `Your shvi is mostly in tune, with ${bad} ${bad === 1 ? "note" : "notes"} off`
    : `Your shvi is out of tune: ${bad} of ${all} notes are off`,
  inKey: "It is a shvi in ",
  keyFrom: (solfege, holes) => ` (${solfege}). A major scale starts from the note with ${holes}.`,
  keyMissing: (note, solfege) => `Too many notes are missing to tell the key. The lowest one measured is ${note} (${solfege}).`,
  keyNone: (note, solfege) => `No clear key: the notes do not follow a major scale from any of the low notes. The lowest note is ${note} (${solfege}).`,
  overall: (n) => {
    if (Math.abs(n) <= 10) return `As a whole it sits at standard pitch (${n > 0 ? "+" : ""}${n} cents), so it will match a piano or a tuned guitar.`;
    const heard = Math.abs(n) > 20 ? ", which you will hear next to a piano" : "";
    return `As a whole it is ${Math.abs(n)} cents ${n > 0 ? "sharp" : "flat"} of standard pitch${heard}. ${n > 0 ? "Blowing softer lowers it." : "Warming it up and blowing a little harder raises it."}`;
  },
  adviceAgain: (names) => `Measure ${names} again first, since a leaking finger or uneven breath looks the same as a bad hole.`,
  adviceSharp: "If a note stays sharp, a bit of tape over part of its hole lowers it.",
  adviceFlat: "If a note stays flat, its hole would have to be made larger, which is a job for a maker.",
  words: { good: "in tune", slightUp: "slightly sharp", slightDown: "slightly flat", badUp: "sharp", badDown: "flat", unsteady: "unsteady" },
  heads: { note: "Note", holes: "T and 1 to 8", off: "Cents off, flat to sharp", offOctave: "Cents off a pure octave", verdict: "Verdict", hz: "Hz" },
  againShort: "Again",
  againLabel: (note) => `Measure ${note} again`,
  cellTitle: (off, w) => `${off} against A = 440 Hz, held within ${w} cents`,
  upperTitle: (bad, all) => `Upper octave: ${bad ? `${bad} of ${all} notes off` : "it matches the lower one"}`,
  upperWhy: "Each note is compared with the same fingering one octave lower. A little sharp is normal, since you blow harder.",

  liveOff: "Turn on the microphone and play any note.",
  liveOn: "Listening. Play any note.",
  micOn: "Turn on the microphone",
  micOff: "Turn off the microphone",
  matchFirst: "After the tuning test, the drawing also shows which holes a note belongs to.",
  matchNote: (holes) => `Your shvi plays this with ${holes}.`,
  how: [
    "Blowing harder raises every note, so no single reading says much about the shvi. The test finds the one shift that fits most of your notes and reports it as \"the whole shvi is flat\" or \"sharp\". What is left over for each note is the error of its hole.",
    "Cents are hundredths of a semitone. Within 10 cents counts as in tune, 11 to 20 as slightly off, more than 20 as off. Your breath alone can move a note by 10 cents or more, so measure a bad note again before you blame the shvi.",
    "Notes are compared with equal temperament, the piano's tuning, at A = 440 Hz. Some traditional tunings place a few notes elsewhere on purpose, and the test will show those as off.",
    "Play in a quiet room, after 2 or 3 minutes of warming up, because a cold shvi sounds flat. The sound is analysed on your device. It is never recorded or sent anywhere.",
  ],
};

export const widgets = {
  rhythm: {
    rows: [["Half notes, 2 beats each", [2, 2]], ["Quarter notes, 1 beat each", [1, 1, 1, 1]], ["Eighth notes, half a beat each", [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]], ["Mixed", [1, 0.5, 0.5, 2]]],
    hint: "The clicks are the beat. Tap your foot with them.",
  },
  beating: { on: "Play both notes", off: "Stop", same: "exactly the same", apart: (c, b) => `${c} cents apart, about ${b} waves a second` },
  drone: { on: "Start the low note", off: "Stop the low note" },
  intervals: { 2: "Step", 4: "Third", 7: "Fifth", 12: "Octave" },
};

export const myShvi = {
  title: "My shvi",
  tested: (date) => `Tuning test done on ${date}.`,
  matched: "Based on one note so far. The full tuning test makes every exercise more exact.",
  unknown: "The app has not heard your shvi yet.",
  key: (letter, solfege) => `Your shvi is in ${letter} (${solfege}).`,
  notes: "The notes your shvi can play",
  toTest: "Do the tuning test",
  progress: "Progress",
  local: "Everything is saved in this browser only. To move it to another device, save it to a file here and open that file there.",
  save: "Save to a file",
  load: "Open a file",
  loaded: "Your progress is loaded.",
  bad: (msg) => `That file could not be read: ${msg}.`,
  forget: "Delete all progress",
  sure: "Delete lessons, stars and tuning for good?",
  yes: "Yes, delete",
  no: "Keep it",
};

// ---------- the course ----------
// Blocks: text, list, notes (tap to hear), exercise, song, widget, quiz, tuner.
// "when" shows a block only for some shvis.

export const UNITS = [
  {
    title: "First sounds",
    lessons: [
      {
        id: "meet", title: "Meet your shvi",
        blocks: [
          { text: "A shvi is a flute that whistles by itself. You blow into the beak, and a narrow channel aims the air at the sharp edge of the window. That edge makes the sound. Your job is only to blow evenly and cover the right holes." },
          { text: "The drawing shows the numbers this app uses. Hole 1 is closest to your mouth, hole 8 is at the open end, and T is the thumb hole on the back." },
          { list: [
            "Left hand on top: thumb on the back hole, the next three fingers on holes 1, 2 and 3.",
            "Right hand below: four fingers on holes 4, 5, 6 and 7. The right thumb supports from behind.",
            "Hole 8 usually stays open. You need it only for the very lowest note.",
          ] },
          { text: "This is the usual split for flutes with this many holes. If a teacher shows you another one, follow your teacher." },
          { text: "Cover holes with the soft pads of your fingers, not the tips. Press lightly. You should feel the whole edge of the hole." },
          { quiz: { q: "Your note squeaks when it should be calm. What do you check first?", options: ["Whether a finger leaves a gap", "Whether the shvi is clean", "Whether you blow hard enough"], answer: 0, why: "A tiny gap under one finger is the most common cause. Blowing harder makes a squeak worse." } },
        ],
      },
      {
        id: "first-note", title: "Your first note",
        blocks: [
          { text: "Rest the beak on your lower lip and close your lips around it. Don't bite. Breathe in low, so your belly moves and not your shoulders." },
          { text: "Cover the thumb hole and holes 1 and 2. Now blow as if you were warming a cold window: slow, soft and long. This note is [9]." },
          { match: true },
          { text: "Good sound, any sound, is a win today. Now try to keep it still for 4 seconds. The line on the screen shows how your breath moves the note." },
          { exercise: "long-first" },
        ],
      },
      {
        id: "what-is-a-note", title: "Theory: what a note is", theory: true,
        blocks: [
          { text: "Sound is air shaking. When it shakes evenly, you hear a note. The faster it shakes, the higher the note. The number of shakes per second is called hertz, or Hz." },
          { text: "In a shvi, the air inside the tube shakes. The shaking part reaches from the window down to the first open hole. Cover more holes and that part gets longer, so the note gets lower. The white line in the drawing is this column of air." },
          { notes: [9, 7, 5, 4, 2, 0] },
          { quiz: { q: "You lift one more finger. What happens?", options: ["The air column gets shorter and the note goes up", "The air column gets longer and the note goes down", "Only the loudness changes"], answer: 0, why: "An open hole ends the air column earlier. A shorter column shakes faster." } },
        ],
      },
      {
        id: "three-notes", title: "Three notes",
        blocks: [
          { text: "From [9], add the finger on hole 3 and you get [7]. Add hole 4 and you get [5]. Put the fingers down like small hammers: quick, but not hard." },
          { notes: [9, 7, 5] },
          { exercise: "long-three" },
          { exercise: "scale-three" },
          { exercise: "change-7-5" },
        ],
      },
      {
        id: "first-song", title: "Your first song",
        blocks: [
          { text: "Three notes are enough for a song. Listen to it once, then choose \"it waits for me\" and take all the time you need." },
          { song: "hot-cross-buns" },
          { text: "When a note repeats, don't stop your breath. Touch the tongue behind your upper teeth, as if saying \"doo\". That starts the same note again." },
        ],
      },
    ],
  },
  {
    title: "The whole low octave",
    lessons: [
      {
        id: "going-down", title: "Going down to the home note",
        blocks: [
          { text: "Now the right hand joins. From [5], add hole 5 for [4], hole 6 for [2] and hole 7 for [0]. That last one is the home note of your shvi. Most tunes feel finished when they come to rest there." },
          { notes: [7, 5, 4, 2, 0] },
          { text: "Low notes need less air than you think. If [0] jumps up or squeaks, blow softer and check your ring fingers. They leak most often." },
          { exercise: "scale-five" },
          { exercise: "long-low" },
        ],
      },
      {
        id: "note-names", title: "Theory: note names", theory: true,
        blocks: [
          { text: "Music uses seven letters: C, D, E, F, G, A, B. After B it starts again with C. In Armenia and many other countries the same notes are called do, re, mi, fa, sol, la, si." },
          { list: ["C = do", "D = re", "E = mi", "F = fa", "G = sol", "A = la", "B = si"] },
          { text: "Some neighbours have one more note between them. It is called sharp (#) when you come from below and flat (b) when you come from above. In Germany B is called H, and Bb is called B." },
          { text: "A number after the letter tells which octave it is in. C5 is one octave above C4, the C in the middle of a piano." },
          { exercise: "names-five" },
        ],
      },
      {
        id: "beat", title: "Theory: the beat", theory: true,
        blocks: [
          { text: "The beat is the steady pulse you tap with your foot. Notes last for some number of beats: a whole note lasts 4, a half note 2, a quarter note 1, and an eighth note half a beat." },
          { widget: "rhythm" },
          { text: "Beats come in groups called bars. Most songs have 4 beats in a bar, a waltz has 3. The first beat of a bar is the strongest." },
          { quiz: { q: "How many eighth notes fit into one bar of 4 beats?", options: ["4", "8", "16"], answer: 1, why: "Two eighth notes fill one beat, so 4 beats hold 8 of them." } },
        ],
      },
      {
        id: "tongue", title: "Tonguing on the beat",
        blocks: [
          { text: "The breath keeps flowing and the tongue only taps, \"doo doo doo\". It is a light touch, not a stop." },
          { exercise: "beat-60" },
          { text: "The app forgives a constant delay, because every phone and laptop adds one. What counts is how even your notes are." },
          { exercise: "beat-90" },
        ],
      },
      {
        id: "karsi-bar", title: "An Armenian dance on five notes",
        blocks: [
          { text: "Karsi Bar is a line dance from Kars. It needs only five notes. Play it with weight, as if you were stepping on every beat." },
          { song: "karsi-bar" },
          { text: "Then a tune you surely know, on the first six notes of your shvi:" },
          { song: "twinkle" },
        ],
      },
      {
        id: "upper-hand", title: "Up to the octave",
        blocks: [
          { text: "Above [9] there are two more easy notes. Keep only the thumb and hole 1 covered for [10]. Then lift the thumb as well and keep only hole 1: that is [12], one octave above home." },
          { notes: [9, 10, 12] },
          { text: "With so few fingers down, the shvi wants to slip. Hold it with the right thumb and your lips." },
          { exercise: "change-9-10" },
          { exercise: "change-thumb" },
          { exercise: "scale-octave" },
        ],
      },
      {
        id: "tuning-test", title: "Measure your whole shvi",
        blocks: [
          { text: "You now know enough notes for the full tuning test. It listens to every note once and tells you the key of your shvi and which notes are off. After that, all exercises use your real notes." },
          { text: "Warm the shvi up for 2 or 3 minutes first. You can skip notes that don't sound yet." },
          { tuner: true },
        ],
      },
    ],
  },
  {
    title: "Steps, jumps and scales",
    lessons: [
      {
        id: "steps", title: "Theory: whole and half steps", theory: true,
        blocks: [
          { text: "The smallest usual distance between two notes is a half step, also called a semitone. Two half steps make a whole step. An octave has 12 half steps." },
          { text: "Listen to the difference: [0] to [2] is a whole step, [4] to [5] is only a half step. On the shvi you can even see it: the holes for a half step sit closer together." },
          { notes: [0, 2, 4, 5] },
          { quiz: { q: "Holes 5 and 6 are the closest pair on the shvi. Why?", options: ["To fit the hand better", "They are a half step apart", "To make them louder"], answer: 1, why: "A smaller step in pitch needs a smaller change in the length of the air column." } },
        ],
      },
      {
        id: "major", title: "Theory: the major scale", theory: true,
        blocks: [
          { text: "A scale is a ladder of notes from one home note to the next. The major scale, the bright one, always climbs in the same way: whole, whole, half, whole, whole, whole, half." },
          { when: "flat7", text: "Start on [0] and your shvi follows this pattern until the seventh note, [10], which is a half step lower than major. Many folk tunes use exactly this scale." },
          { when: "flat7", text: "For a full major scale, start on [5]. All its notes are there, but the top ones need a harder breath." },
          { when: "major7", text: "Start on [0] and your shvi climbs a full major scale up to [12]." },
          { notes: [5, 7, 9, 10, 12] },
          { exercise: "jumps-home" },
        ],
      },
      {
        id: "intervals", title: "Jumps between notes",
        blocks: [
          { text: "The distance between two notes is called an interval. A step goes to the next note. A third skips one note, a fifth skips three, and an octave lands on the same letter higher up." },
          { widget: "intervals" },
          { text: "In a jump, all fingers must move at the same moment. If you hear a small extra note in between, one finger is late. Go slower until it disappears." },
          { exercise: "jumps-thirds" },
          { exercise: "hear-direction" },
        ],
      },
      {
        id: "octave-songs", title: "Songs with jumps",
        blocks: [
          { text: "Now three songs with real jumps. Practise each one in the waiting mode first, then in tempo at 60 or 70 percent." },
          { song: "row-your-boat" },
          { song: "ode-to-joy" },
          { song: "egans-polka" },
        ],
      },
    ],
  },
  {
    title: "In tune and by ear",
    lessons: [
      {
        id: "cents", title: "Theory: playing in tune", theory: true,
        blocks: [
          { text: "A half step is divided into 100 cents. Within 10 cents most people hear a note as right. At 30 cents it sounds sour next to another instrument." },
          { text: "When two notes are almost the same, you hear a slow \"wow wow wow\". The closer they get, the slower it becomes, until it stops. Move the slider and listen." },
          { widget: "beating" },
          { text: "On the shvi your breath tunes the note: harder is higher, softer is lower. Good players listen all the time and correct without thinking." },
          { quiz: { q: "Your long note is getting lower at the end. What is happening?", options: ["Your fingers are slipping", "Your breath is running out", "The shvi is getting cold"], answer: 1, why: "Less air means a lower note. Plan the breath so that some is left at the end." } },
          { exercise: "long-eight" },
        ],
      },
      {
        id: "echo", title: "Play what you hear",
        blocks: [
          { text: "Folk music is learned by ear, from one player to the next. Listen to the two notes, sing them silently, then play them. Wrong tries are part of it." },
          { exercise: "echo-two" },
          { exercise: "echo-three" },
          { exercise: "hear-distance" },
        ],
      },
      {
        id: "drone", title: "Playing over a held note",
        blocks: [
          { text: "In Armenian music one player often holds a single low note, the dam, while another plays the tune over it. It makes every note feel closer to home or further away." },
          { widget: "drone" },
          { text: "Turn it on and play slowly from [0] up to [7] and back. Rest on each note and listen to how it rubs or blends. Use headphones if you want the tuner to hear only you." },
        ],
      },
    ],
  },
  {
    title: "Reading and high notes",
    lessons: [
      {
        id: "staff", title: "Theory: reading sheet music", theory: true,
        blocks: [
          { text: "Sheet music is a picture of the tune: higher on the five lines means a higher note, and left to right is time. Each line and each space is one letter." },
          { widget: "staff" },
          { text: "The shape shows how long a note lasts. An empty head with a stem is a half note, a filled one is a quarter note, and a flag or a beam makes it an eighth." },
          { text: "Songs in this app can show their sheet music. Turn it on and follow with your finger while you listen." },
          { song: "frere-jacques" },
        ],
      },
      {
        id: "high-notes", title: "The high octave",
        blocks: [
          { text: "The same fingers give a second, higher octave. Blow a faster, narrower stream, as if cooling hot soup, and the note jumps up. Start from [2] and push until it flips to [14]." },
          { exercise: "jumps-octave" },
          { text: "Now hold the high notes without letting them scream. The breath is fast, but there is not much of it." },
          { exercise: "long-high" },
          { exercise: "scale-major" },
        ],
      },
      {
        id: "high-songs", title: "Songs with high notes",
        blocks: [
          { text: "Sirun Akhchik means \"sweet girl\". The tune begins just after the beat, so wait for the click and then come in." },
          { song: "sirun-akhchik" },
          { text: "And two from Ireland, a waltz and a slow march:" },
          { song: "inisheer" },
          { song: "dawning-of-the-day" },
        ],
      },
      {
        id: "ornaments", title: "Decorating a tune",
        blocks: [
          { text: "Once a tune is safe under your fingers, small decorations bring it alive. Use few of them, on the notes that matter." },
          { list: [
            "Cut: flick a higher finger up and down as fast as you can at the start of a note.",
            "Slide: roll a finger off its hole slowly, so the note glides up.",
            "Vibrato: let the breath pulse gently on a long note, like a slow laugh.",
          ] },
          { text: "Try them on a slow song, one kind at a time." },
          { song: "star-county-down" },
          { song: "scarborough-fair" },
        ],
      },
    ],
  },
];
