// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { PitchDetector } from "pitchy";
import { NoteTracker, compare, scoreRhythm, scoreSong, steadyStars, wobbleOf } from "../src/lib/listen.js";
import { findNote, fitMelody, makeShvi, nameNote } from "../src/lib/shvi.js";
import { FAKE_SHVI, SAMPLE_RATE, hzOf, render } from "./synth.mjs";

const WINDOW = 2048;

// The same readings the page makes: one per 16 ms, loudness from the newest 512 samples.
function readings(audio) {
  const d = PitchDetector.forFloat32Array(WINDOW);
  d.minVolumeAbsolute = 0.003;
  const out = [];
  for (let at = 0; at + WINDOW <= audio.length; at += 768) {
    const [p, c] = d.findPitch(audio.subarray(at, at + WINDOW), SAMPLE_RATE);
    const tail = audio.subarray(at + WINDOW - 512, at + WINDOW);
    const rms = Math.sqrt(tail.reduce((s, v) => s + v * v, 0) / 512);
    out.push({ t: ((at + WINDOW) / SAMPLE_RATE) * 1000, hz: c >= 0.9 && p > 250 && p < 4500 ? p : null, rms });
  }
  return out;
}
const starts = (frames) => {
  const tracker = new NoteTracker();
  return frames.flatMap((f) => tracker.push(f)).filter((e) => e.type === "start");
};
const profile = {
  thumbBelowHole1: true,
  low: Object.fromEntries(FAKE_SHVI.notes.map((n) => [n.id, { hz: hzOf(n.semitone, FAKE_SHVI.shift + n.off), wobble: 4 }])),
  high: {},
};

test("tracker separates tongued repeats of one note", () => {
  const audio = render(Array.from({ length: 6 }, () => ({ hz: hzOf(79), seconds: 0.35, gap: 0.05 })), { lead: 0.3 });
  const found = starts(readings(audio));
  assert.equal(found.length, 6);
  found.forEach((n, i) => assert.ok(Math.abs(n.t - (300 + i * 400)) < 90, `note ${i} at ${n.t}`));
});

test("tracker follows a scale and does not split a held note", () => {
  const scale = [74, 76, 78, 79, 81].map((s) => ({ hz: hzOf(s), seconds: 0.4, gap: 0 }));
  assert.equal(starts(readings(render(scale, { lead: 0.2 }))).length, 5);
  assert.equal(starts(readings(render([{ hz: hzOf(79), seconds: 4, gap: 0.2 }], { lead: 0.2, noise: 0.1 }))).length, 1);
});

test("compare names the usual mistakes", () => {
  const d = hzOf(74);
  assert.equal(compare(hzOf(74, 30), d).kind, "hit");
  assert.equal(compare(hzOf(86, 20), d).kind, "octave-up");
  assert.equal(compare(hzOf(62), d).kind, "octave-down");
  assert.equal(compare(hzOf(76), d).kind, "high");
  assert.equal(compare(hzOf(72), d).kind, "low");
});

test("steadiness", () => {
  const wave = (cents) => Array.from({ length: 200 }, (_, i) => hzOf(79, cents * Math.sin(i / 7)));
  assert.equal(steadyStars(wobbleOf(wave(4))), 3);
  assert.equal(steadyStars(wobbleOf(wave(11))), 2);
  assert.equal(steadyStars(wobbleOf(wave(40))), 0);
});

test("rhythm: a constant delay is forgiven, uneven playing is not", () => {
  const beats = Array.from({ length: 8 }, (_, i) => i * 600);
  const late = scoreRhythm(beats.map((b) => b + 180), beats);
  assert.equal(late.stars, 3);
  assert.ok(Math.abs(late.lag - 180) <= 5);
  assert.equal(scoreRhythm(beats.map((b) => b + 430), beats).stars, 3, "Bluetooth headphones");
  const uneven = scoreRhythm(beats.map((b, i) => b + (i % 2 ? 170 : 0)), beats);
  assert.equal(uneven.stars, 1);
  const holes = scoreRhythm(beats.filter((_, i) => i !== 3), beats);
  assert.equal(holes.missed, 1);
  assert.ok(holes.stars < 3);
  assert.equal(scoreRhythm([], beats).stars, 0);
  assert.equal(scoreRhythm([...beats, 300], beats).extra, 1);
});

test("song score finds the delay and the wrong note", () => {
  const notes = [74, 76, 78, 79, 81].map((s, i) => ({ from: i * 500, to: i * 500 + 450, hz: hzOf(s) }));
  const frames = [];
  for (let t = 0; t < 3000; t += 16) {
    const i = Math.floor((t - 140) / 500);
    frames.push({ t, hz: t < 140 || i > 4 ? null : i === 2 ? hzOf(77) : notes[i].hz });
  }
  const r = scoreSong(frames, notes);
  assert.deepEqual(r.good, [true, true, false, true, true]);
  assert.equal(r.stars, 2);
});

test("shvi model: a tested shvi keeps its own pitches and key", () => {
  const s = makeShvi(profile);
  assert.equal(s.home, 74);
  assert.equal(nameNote(s, 0).label, "D5");
  assert.equal(findNote(s, 5).id, "5");
  assert.equal(findNote(s, 5).hz, profile.low["5"].hz);
  assert.equal(findNote(s, 12).high, false, "the octave has an easy fingering, no need to blow harder");
  assert.deepEqual([findNote(s, 14).id, findNote(s, 14).high], ["7", true]);
  assert.equal(findNote(s, 8), null);
});

test("shvi model: one matched note gives the key and the pitch of the others", () => {
  const c = makeShvi(null, hzOf(81, 30));
  assert.equal(nameNote(c, 0).label, "C5");
  assert.equal(compare(findNote(c, 0).hz, hzOf(72, 30)).kind, "hit");
  assert.ok(Math.abs(findNote(c, 5).hz - hzOf(77, 30)) < 0.01);
  assert.equal(nameNote(makeShvi(null, hzOf(79)), 0).label, "Bb4");
  assert.deepEqual([makeShvi(null).known, c.known, makeShvi(profile).known], [false, true, true]);
  assert.equal(findNote(c, 12).id, "T");
});

test("melodies move to where the shvi can play them", () => {
  const s = makeShvi(null);
  const major = [60, 62, 64, 65, 67, 69, 71, 72];
  const fit = fitMelody(major, s);
  assert.ok(major.every((p) => findNote(s, p + fit.shift)));
  assert.equal(((60 + fit.shift) % 12 + 12) % 12, 5, "a full major scale only fits from hole 5");
  assert.equal(fitMelody([60, 62, 64], s).hard, 0);
  assert.ok(fitMelody([60, 61, 62, 63, 64], s).missing > 0);
});
