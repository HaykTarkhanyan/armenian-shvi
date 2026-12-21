// Exercises. Notes are semitones above the home note (hole 8 open = 0).
// level: 1 first weeks, 2 whole low octave, 3 high notes and speed.
const repeat = (notes, n) => Array.from({ length: n }, () => notes).flat();

export const GROUPS = ["breath", "fingers", "scales", "tongue", "ear"];

export const EXERCISES = [
  // hold each note steady for some seconds
  { id: "long-first", group: "breath", level: 1, type: "long", notes: [9], seconds: 4 },
  { id: "long-three", group: "breath", level: 1, type: "long", notes: [9, 7, 5], seconds: 4 },
  { id: "long-low", group: "breath", level: 2, type: "long", notes: [4, 2, 0], seconds: 5 },
  { id: "long-eight", group: "breath", level: 2, type: "long", notes: [7, 4, 0], seconds: 8 },
  { id: "long-high", group: "breath", level: 3, type: "long", notes: [12, 14, 16], seconds: 3 },

  // play the notes in order, the app waits for each one
  { id: "change-9-7", group: "fingers", level: 1, type: "notes", notes: repeat([9, 7], 6) },
  { id: "change-7-5", group: "fingers", level: 1, type: "notes", notes: repeat([7, 5], 6) },
  { id: "change-5-4", group: "fingers", level: 2, type: "notes", notes: repeat([5, 4], 6) },
  { id: "change-2-0", group: "fingers", level: 2, type: "notes", notes: repeat([2, 0], 6) },
  { id: "change-9-10", group: "fingers", level: 2, type: "notes", notes: repeat([9, 10], 6) },
  { id: "change-thumb", group: "fingers", level: 2, type: "notes", notes: repeat([10, 12], 6) },
  { id: "names-five", group: "fingers", level: 2, type: "names", pool: [0, 2, 4, 5, 7], count: 12 },
  { id: "names-all", group: "fingers", level: 2, type: "names", pool: [0, 2, 4, 5, 7, 9, 10, 12], count: 16 },

  { id: "scale-three", group: "scales", level: 1, type: "notes", notes: [9, 7, 5, 7, 9, 7, 5, 7, 9] },
  { id: "scale-five", group: "scales", level: 2, type: "notes", notes: [7, 5, 4, 2, 0, 2, 4, 5, 7] },
  { id: "scale-octave", group: "scales", level: 2, type: "notes", notes: [0, 2, 4, 5, 7, 9, 10, 12, 10, 9, 7, 5, 4, 2, 0] },
  { id: "jumps-thirds", group: "scales", level: 2, type: "notes", notes: [0, 4, 2, 5, 4, 7, 5, 9, 7, 10, 9, 12] },
  { id: "jumps-home", group: "scales", level: 2, type: "notes", notes: [0, 2, 0, 4, 0, 5, 0, 7, 0, 9, 0, 12] },
  { id: "scale-major", group: "scales", level: 3, type: "notes", notes: [5, 7, 9, 10, 12, 14, 16, 17, 16, 14, 12, 10, 9, 7, 5] },
  { id: "jumps-octave", group: "scales", level: 3, type: "notes", notes: [2, 14, 4, 16, 5, 17, 4, 16, 2, 14] },

  // play on the beat. split: notes per beat
  { id: "beat-60", group: "tongue", level: 1, type: "beat", note: 7, bpm: 60, split: 1 },
  { id: "beat-90", group: "tongue", level: 2, type: "beat", note: 7, bpm: 90, split: 1 },
  { id: "beat-two", group: "tongue", level: 2, type: "beat", note: 9, bpm: 60, split: 2 },
  { id: "beat-two-fast", group: "tongue", level: 3, type: "beat", note: 9, bpm: 84, split: 2 },
  { id: "beat-three", group: "tongue", level: 3, type: "beat", note: 7, bpm: 60, split: 3 },

  // hear a phrase and play it back
  { id: "echo-two", group: "ear", level: 1, type: "echo", pool: [5, 7, 9], length: 2, rounds: 5 },
  { id: "echo-three", group: "ear", level: 2, type: "echo", pool: [0, 2, 4, 5, 7], length: 3, rounds: 5 },
  { id: "echo-four", group: "ear", level: 3, type: "echo", pool: [0, 2, 4, 5, 7, 9, 10, 12], length: 4, rounds: 5 },
  // hear two notes and answer, no microphone
  { id: "hear-direction", group: "ear", level: 1, type: "quiz", gaps: [-7, -4, -2, 0, 2, 4, 7], ask: "direction", rounds: 8 },
  { id: "hear-distance", group: "ear", level: 2, type: "quiz", gaps: [2, 4, 7, 12], ask: "distance", rounds: 8 },
];

export const exerciseById = (id) => {
  const e = EXERCISES.find((x) => x.id === id);
  if (!e) throw new Error(`no exercise ${id}`);
  return e;
};

// Three exercises for today: breath, fingers or scales, then tongue or ear.
// The same all day, different tomorrow.
export function dailyPicks(date, level) {
  const seed = [...date].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  const pick = (groups, salt) => {
    const list = EXERCISES.filter((e) => groups.includes(e.group) && e.level <= level);
    return list[(seed + salt) % list.length];
  };
  return [pick(["breath"], 0), pick(["fingers", "scales"], 5), pick(["tongue", "ear"], 11)];
}
