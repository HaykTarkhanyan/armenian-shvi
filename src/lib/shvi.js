// The learner's own shvi: which notes it has, how they sound and how to finger them.
// Notes are counted in semitones from the home note (hole 8 open = 0), so lessons
// and songs work for a shvi in any key.
import { analyse, fingerings, hzToCents, nameOf } from "./core.js";

export const HIGH_IDS = ["8", "7", "6", "5", "4"]; // blown harder, about an octave and a half in total

// Used until the tuning test has run: the scale measured on one C shvi, since no
// published fingering chart was found. Hole 1 was not measured, so it is left out.
const DEFAULT_SEMIS = { all: -1, 8: 0, 7: 2, 6: 4, 5: 5, 4: 7, 3: 9, 2: 10, T: 12 };
export const MATCH_SEMI = DEFAULT_SEMIS[3]; // the easy first note: thumb, 1 and 2 covered

export const semitoneToHz = (semitone) => 440 * 2 ** ((semitone - 69) / 12);

// profile: { thumbBelowHole1, low: { id: { hz, wobble } }, high: { ... } } or null
// matchHz: how the first note (MATCH_SEMI) sounded, used while there is no profile
export function makeShvi(profile, matchHz = null) {
  const steps = fingerings(profile?.thumbBelowHole1 ?? true);
  let home, low;
  if (profile) {
    const a = analyse(steps.map((s, step) => ({ id: s.id, step, ...profile.low[s.id] })).filter((n) => n.hz));
    home = (a.home ?? a.rows.find((r) => r.id === "8") ?? a.rows[0]).semitone;
    low = a.rows.map((r) => ({ id: r.id, semi: r.semitone - home, hz: r.hz, off: r.off }));
  } else {
    const exact = matchHz ? hzToCents(matchHz) / 100 - MATCH_SEMI : 72;
    home = Math.round(exact);
    low = steps
      .filter((s) => s.id in DEFAULT_SEMIS)
      .map((s) => ({ id: s.id, semi: DEFAULT_SEMIS[s.id], hz: semitoneToHz(exact + DEFAULT_SEMIS[s.id]), off: 0 }));
  }
  const high = low
    .filter((n) => HIGH_IDS.includes(n.id))
    .map((n) => ({ ...n, semi: n.semi + 12, hz: profile?.high?.[n.id]?.hz ?? n.hz * 2, high: true }));
  const openOf = Object.fromEntries(steps.map((s) => [s.id, s.open]));
  const notes = [...low, ...high].map((n) => ({ high: false, ...n, open: openOf[n.id] }));
  return { tested: Boolean(profile), known: Boolean(profile || matchHz), home, steps, notes, thumbBelowHole1: profile?.thumbBelowHole1 ?? true };
}

// The fingering for a note, or null if this shvi does not have it. Low fingerings win.
export function findNote(shvi, semi) {
  const all = shvi.notes.filter((n) => n.semi === semi);
  return all.sort((a, b) => a.high - b.high || Math.abs(a.off) - Math.abs(b.off))[0] ?? null;
}

export const nameNote = (shvi, semi) => nameOf(shvi.home + semi);

// Finds the shift that puts a melody on this shvi with the fewest hard notes.
// pitches: semitones on any scale. Returns { shift, hard } or { missing } with the
// smallest number of notes that cannot be played.
export function fitMelody(pitches, shvi) {
  const cost = new Map();
  for (const n of shvi.notes) {
    const c = n.high ? 1 : n.id === "all" || n.id === "1" ? 0.6 : 0;
    cost.set(n.semi, Math.min(cost.get(n.semi) ?? Infinity, c));
  }
  let best = null;
  let fewest = Infinity;
  for (let shift = -127; shift <= 127; shift++) {
    const missing = new Set(pitches.filter((p) => !cost.has(p + shift))).size;
    fewest = Math.min(fewest, missing);
    if (missing) continue;
    const hard = pitches.reduce((s, p) => s + cost.get(p + shift), 0) / pitches.length;
    if (!best || hard < best.hard) best = { shift, hard };
  }
  return best ?? { missing: fewest };
}
