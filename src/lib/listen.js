// Turns microphone readings into notes and scores. No browser code, so it runs in Node tests.
import { centsBetween, median } from "./core.js";

const MAX_LAG = 500; // ms. Bluetooth headphones alone can add 200 to 300.

// Splits a stream of readings { t, hz, rms } into notes. A new note starts after
// silence, on a clear change of pitch, or when the loudness dips and returns (tonguing).
export class NoteTracker {
  constructor({ stable = 3, changeCents = 60, gapMs = 50 } = {}) {
    Object.assign(this, { stable, changeCents, gapMs });
    this.note = null; // { t, hz, last }
    this.waiting = [];
  }

  begin(frames, events) {
    if (this.note) events.push({ type: "end", t: frames[0].t });
    this.note = { t: frames[0].t, hz: median(frames.map((f) => f.hz)), last: frames.at(-1).t };
    this.peak = Math.max(...frames.map((f) => f.rms));
    this.dipped = false;
    this.waiting = [];
    events.push({ type: "start", t: this.note.t, hz: this.note.hz });
  }

  push(frame) {
    const events = [];
    const { t, hz, rms } = frame;
    if (hz === null) {
      this.waiting = [];
      if (this.note && t - this.note.last > this.gapMs) {
        events.push({ type: "end", t: this.note.last });
        this.note = null;
      }
      return events;
    }
    const far = (ref) => Math.abs(centsBetween(hz, ref)) > this.changeCents;

    if (this.note && !far(this.note.hz)) {
      this.waiting = [];
      this.note.last = t;
      this.peak = Math.max(this.peak * 0.995, rms);
      if (rms < 0.35 * this.peak) this.dipped = true;
      else if (this.dipped && rms > 0.65 * this.peak) this.begin([frame], events);
      return events;
    }
    if (this.waiting.length && far(this.waiting.at(-1).hz)) this.waiting = [];
    this.waiting.push(frame);
    if (this.waiting.length >= this.stable) this.begin(this.waiting, events);
    return events;
  }
}

// How a played pitch relates to the wanted one.
export function compare(hz, wantedHz) {
  const cents = centsBetween(hz, wantedHz);
  if (Math.abs(cents) <= 50) return { kind: "hit", cents };
  if (Math.abs(cents - 1200) <= 90) return { kind: "octave-up", cents };
  if (Math.abs(cents + 1200) <= 90) return { kind: "octave-down", cents };
  return { kind: cents > 0 ? "high" : "low", cents };
}

// Steadiness of a held note: half the range that holds the middle 80 % of readings.
export function wobbleOf(hzs) {
  const mid = median(hzs);
  const c = hzs.map((h) => centsBetween(h, mid)).sort((a, b) => a - b);
  const at = (q) => c[Math.round(q * (c.length - 1))];
  return (at(0.9) - at(0.1)) / 2;
}

export const steadyStars = (wobble) => (wobble <= 7 ? 3 : wobble <= 12 ? 2 : wobble <= 20 ? 1 : 0);

// onsets and beats in ms. Finds the constant delay of the player and the device first,
// then judges how even the playing is around it.
export function scoreRhythm(onsets, beats) {
  const spacing = Math.min(...beats.slice(1).map((b, i) => b - beats[i]));
  const reach = spacing * 0.45;
  let best = null;
  for (let lag = -60; lag <= MAX_LAG; lag += 5) {
    const used = new Set();
    const offs = beats.map((b) => {
      let pick = -1;
      onsets.forEach((o, i) => {
        const d = Math.abs(o - lag - b);
        if (!used.has(i) && d <= reach && (pick < 0 || d < Math.abs(onsets[pick] - lag - b))) pick = i;
      });
      if (pick < 0) return null;
      used.add(pick);
      return onsets[pick] - lag - b;
    });
    const hit = offs.filter((o) => o !== null);
    const cost = hit.reduce((s, o) => s + Math.abs(o), 0) + (beats.length - hit.length) * reach;
    if (!best || cost < best.cost) best = { cost, lag, offs, hit };
  }
  const missed = beats.length - best.hit.length;
  const spread = best.hit.length ? best.hit.reduce((s, o) => s + Math.abs(o), 0) / best.hit.length : Infinity;
  const extra = onsets.length - best.hit.length;
  const share = missed / beats.length;
  const stars = share > 0.3 ? 0 : spread <= 30 && !missed ? 3 : spread <= 55 && share <= 0.15 ? 2 : 1;
  return { lag: best.lag, offs: best.offs, missed, extra, spread, stars };
}

// frames { t, hz } recorded while a song ran, notes { from, to, hz } in ms.
// A note counts when the right pitch sounded for at least half of it.
export function scoreSong(frames, notes) {
  let best = null;
  for (let lag = 0; lag <= MAX_LAG; lag += 20) {
    const good = notes.map((n) => {
      const inside = frames.filter((f) => f.t >= n.from + lag && f.t < n.to + lag);
      const right = inside.filter((f) => f.hz !== null && compare(f.hz, n.hz).kind === "hit");
      return inside.length > 0 && right.length >= inside.length * 0.5;
    });
    const count = good.filter(Boolean).length;
    if (!best || count > best.count) best = { lag, good, count };
  }
  const share = best.count / notes.length;
  return { ...best, share, stars: share >= 0.95 ? 3 : share >= 0.8 ? 2 : share >= 0.6 ? 1 : 0 };
}
