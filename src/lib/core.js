// Measuring logic without any browser code, so it can be tested in Node.

export const MIN_HZ = 250;
export const MAX_HZ = 4500;

const NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];
const SOLFEGE = [
  "do", "do-sharp", "re", "mi-flat", "mi", "fa",
  "fa-sharp", "sol", "sol-sharp", "la", "si-flat", "si",
];

export const hzToCents = (hz) => 6900 + 1200 * Math.log2(hz / 440); // 100 per semitone, C-1 = 0
export const centsBetween = (hz, refHz) => 1200 * Math.log2(hz / refHz);

export function nameOf(semitone) {
  const pc = ((semitone % 12) + 12) % 12;
  const octave = Math.floor(semitone / 12) - 1;
  return { letter: NAMES[pc], solfege: SOLFEGE[pc], octave, label: `${NAMES[pc]}${octave}` };
}

export function nearestNote(hz) {
  const cents = hzToCents(hz);
  const semitone = Math.round(cents / 100);
  return { ...nameOf(semitone), semitone, off: cents - 100 * semitone };
}

export function median(values) {
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// The notes of the test, lowest first. Each step opens one more hole.
// "T" is the thumb hole on the back.
export function fingerings(thumbBelowHole1 = true) {
  const order = thumbBelowHole1 ? [8, 7, 6, 5, 4, 3, 2, "T", 1] : [8, 7, 6, 5, 4, 3, 2, 1, "T"];
  return [null, ...order].map((lift, i) => ({
    id: lift === null ? "all" : String(lift),
    lift,
    open: order.slice(0, i),
  }));
}

// Turns a stream of pitch readings into one measured note: waits for silence,
// skips the attack, then needs a steady tone for holdMs.
export class NoteCollector {
  constructor({ attackMs = 300, holdMs = 1400, gapMs = 150, driftCents = 35, silenceMs = 250 } = {}) {
    Object.assign(this, { attackMs, holdMs, gapMs, driftCents, silenceMs });
    this.waitingForSilence = true;
    this.silentSince = null;
    this.restart();
  }

  restart(frames = []) {
    this.frames = frames;
    this.outliers = [];
  }

  // hz is null when no clear tone is heard
  push(t, hz) {
    if (this.waitingForSilence) {
      if (hz !== null) this.silentSince = null;
      else {
        this.silentSince ??= t;
        if (t - this.silentSince >= this.silenceMs) this.waitingForSilence = false;
      }
      return { state: this.waitingForSilence ? "release" : "listen", progress: 0 };
    }

    if (hz === null) {
      const last = this.frames.at(-1);
      if (last && t - last.t > this.gapMs) this.restart();
      return this.status(t);
    }

    const frame = { t, hz };
    if (this.frames.length) {
      const drift = Math.abs(centsBetween(hz, median(this.frames.map((f) => f.hz))));
      if (drift > this.driftCents) {
        // One odd reading is a glitch, four in a row are a new note.
        this.outliers.push(frame);
        if (this.outliers.length >= 4) this.restart(this.outliers);
        return this.status(t);
      }
    }
    this.outliers = [];
    this.frames.push(frame);
    return this.status(t);
  }

  status() {
    if (!this.frames.length) return { state: "listen", progress: 0 };
    const start = this.frames[0].t;
    const held = this.frames.at(-1).t - start;
    const need = this.attackMs + this.holdMs;
    const steady = this.frames.filter((f) => f.t - start >= this.attackMs).map((f) => f.hz);
    if (held < need || steady.length < 10) {
      return { state: "hold", progress: Math.min(held / need, 0.99) };
    }
    const hz = median(steady);
    const cents = steady.map((f) => centsBetween(f, hz)).sort((a, b) => a - b);
    const at = (q) => cents[Math.round(q * (cents.length - 1))];
    return { state: "done", progress: 1, hz, wobble: (at(0.9) - at(0.1)) / 2 };
  }
}

// Does a new note make sense after the one before it? Returns null when it does.
export function checkStep(prevHz, hz) {
  const up = centsBetween(hz, prevHz);
  if (up >= 900) return "overblown";
  if (up <= -600) return "previous-overblown";
  if (up < 25) return "not-higher";
  if (up > 450) return "big-jump";
  return null;
}

export function checkUpper(lowHz, hz) {
  const up = centsBetween(hz, lowHz);
  if (up < 900) return "still-low";
  if (up > 1500) return "too-high";
  return null;
}

const wrap = (cents) => cents - 100 * Math.round(cents / 100);

// The one shift (in cents, -50 to 50) that brings most notes onto the
// equal-tempered grid. Absolute error, so one bad hole cannot drag it along.
export function commonShift(centsList) {
  let best = { cost: Infinity, shift: 0 };
  for (let shift = -50; shift < 50; shift += 0.5) {
    let cost = 0;
    for (const c of centsList) {
      const e = wrap(c - shift);
      cost += Math.abs(e) + 0.001 * e * e;
    }
    if (cost < best.cost) best = { cost, shift };
  }
  return best.shift;
}

export function rate(off) {
  const a = Math.abs(Math.round(off));
  return a <= 10 ? "good" : a <= 20 ? "slight" : "bad";
}

const MAJOR = [2, 4, 5, 7, 9];

// notes: [{ id, step, hz, wobble }], lowest first. step is the place in fingerings(),
// so notes may be missing.
export function analyse(notes) {
  const cents = notes.map((n) => hzToCents(n.hz));
  const shift = commonShift(cents);
  const rows = notes.map((n, i) => {
    const semitone = Math.round((cents[i] - shift) / 100);
    const off = cents[i] - shift - 100 * semitone;
    return { ...n, ...nameOf(semitone), semitone, off, offStandard: cents[i] - 100 * semitone, rating: rate(off) };
  });

  // Home note: the low note from which the next five follow a major scale.
  // One of the five may be missing.
  const at = new Map(rows.map((r) => [r.step, r]));
  const home = [1, 0, 2, 3].find((k) => {
    const next = MAJOR.map((up, j) => [at.get(k + 1 + j), up]).filter(([r]) => r);
    return at.has(k) && next.length >= 4 && next.every(([r, up]) => r.semitone - at.get(k).semitone === up);
  });

  const count = (r) => rows.filter((x) => x.rating === r).length;
  return { shift, rows, home: at.get(home) ?? null, slight: count("slight"), bad: count("bad") };
}
