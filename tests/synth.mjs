// Generated flute-like audio with known pitches, for the tests.

export const SAMPLE_RATE = 48000;

export function makeRandom(seed = 509) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32 - 0.5;
  };
}

// A shvi in D that is 14 cents flat overall, with two badly tuned notes.
// off = the error of that hole relative to the rest of the shvi.
export const FAKE_SHVI = {
  shift: -14,
  notes: [
    { id: "all", semitone: 73, off: 0 },
    { id: "8", semitone: 74, off: 0 },
    { id: "7", semitone: 76, off: 3 },
    { id: "6", semitone: 78, off: -4 },
    { id: "5", semitone: 79, off: 27 },
    { id: "4", semitone: 81, off: 0 },
    { id: "3", semitone: 83, off: -15 },
    { id: "2", semitone: 84, off: 2 },
    { id: "T", semitone: 85, off: 0 },
    { id: "1", semitone: 86, off: -2 },
  ],
  // upper octave: extra cents on top of a pure octave
  upper: { 8: 6, 7: 0, 6: -12, 5: 0, 4: 25 },
};

export const hzOf = (semitone, cents = 0) => 440 * 2 ** ((semitone - 69 + cents / 100) / 12);

// notes: [{ hz, seconds, gap }]. Each note scoops up from 60 cents below, wobbles
// by 4 cents and carries breath noise, like a real one.
export function render(notes, { lead = 0, noise = 0.05 } = {}) {
  const rnd = makeRandom();
  const total = lead + notes.reduce((s, n) => s + n.seconds + n.gap, 0);
  const out = new Float32Array(Math.ceil(total * SAMPLE_RATE));
  for (let i = 0; i < out.length; i++) out[i] = 0.002 * rnd();
  let at = Math.round(lead * SAMPLE_RATE);
  for (const n of notes) {
    const len = Math.round(n.seconds * SAMPLE_RATE);
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const cents = -60 * Math.exp(-t / 0.03) + 4 * Math.sin(2 * Math.PI * 5 * t);
      phase += (2 * Math.PI * n.hz * 2 ** (cents / 1200)) / SAMPLE_RATE;
      const env = Math.min(1, t / 0.04, (n.seconds - t) / 0.04);
      out[at + i] +=
        env * (0.3 * Math.sin(phase) + 0.09 * Math.sin(2 * phase + 1) + 0.03 * Math.sin(3 * phase + 2) + noise * rnd());
    }
    at += len + Math.round(n.gap * SAMPLE_RATE);
  }
  return out;
}

export function toWav(samples) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + samples.length * 2, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SAMPLE_RATE, 24);
  b.writeUInt32LE(SAMPLE_RATE * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  return b;
}
