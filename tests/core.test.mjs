// Run: npm test (~2 s)
import { test } from "node:test";
import assert from "node:assert/strict";
import { PitchDetector } from "pitchy";
import {
  MAX_HZ, MIN_HZ, NoteCollector, analyse, checkStep, checkUpper, commonShift, fingerings, nearestNote, rate,
} from "../src/lib/core.js";
import { FAKE_SHVI, SAMPLE_RATE, hzOf, render } from "./synth.mjs";

const WINDOW = 4096;
const near = (actual, expected, tol, msg) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected} +- ${tol}`);

// Feeds audio through the same detector and collector the page uses.
function collect(audio, count) {
  const detector = PitchDetector.forFloat32Array(WINDOW);
  detector.minVolumeAbsolute = 0.003;
  const found = [];
  let collector = new NoteCollector();
  for (let at = 0; at + WINDOW <= audio.length && found.length < count; at += 800) {
    const [hz, clarity] = detector.findPitch(audio.subarray(at, at + WINDOW), SAMPLE_RATE);
    const heard = clarity >= 0.9 && hz >= MIN_HZ && hz <= MAX_HZ;
    const r = collector.push((at / SAMPLE_RATE) * 1000, heard ? hz : null);
    if (r.state === "done") {
      found.push(r);
      collector = new NoteCollector();
    }
  }
  return found;
}

test("note names, including the octave border between B and C", () => {
  assert.equal(nearestNote(440).label, "A4");
  assert.equal(nearestNote(hzOf(71)).label, "B4");
  assert.equal(nearestNote(hzOf(72)).label, "C5");
  assert.equal(nearestNote(hzOf(82)).solfege, "si-flat");
  near(nearestNote(hzOf(74, -30)).off, -30, 0.001, "30 cents flat D5");
});

test("fingerings open one hole at a time, thumb where the user says", () => {
  const ids = (b) => fingerings(b).map((s) => s.id).join(" ");
  assert.equal(ids(true), "all 8 7 6 5 4 3 2 T 1");
  assert.equal(ids(false), "all 8 7 6 5 4 3 2 1 T");
  assert.deepEqual(fingerings(true)[3].open, [8, 7, 6]);
});

test("the common shift is not dragged along by one bad hole", () => {
  near(commonShift([7386, 7586, 7786, 7886, 8126, 8286]), -14, 0.5, "shift");
  near(Math.abs(commonShift([7450, 7650, 7850])), 50, 0.5, "a shvi exactly between two notes");
});

test("rating uses the same rounding as the printed number", () => {
  assert.deepEqual([10.4, -10.6, 20.4, -20.6].map(rate), ["good", "slight", "slight", "bad"]);
});

test("step checks catch the usual playing mistakes", () => {
  const d = hzOf(74);
  assert.equal(checkStep(d, hzOf(76)), null);
  assert.equal(checkStep(d, hzOf(75)), null);
  assert.equal(checkStep(d, hzOf(74, 5)), "not-higher");
  assert.equal(checkStep(d, hzOf(86)), "overblown");
  assert.equal(checkStep(hzOf(86), hzOf(76)), "previous-overblown");
  assert.equal(checkStep(d, hzOf(79)), "big-jump");
  assert.equal(checkUpper(d, hzOf(86, 20)), null);
  assert.equal(checkUpper(d, d), "still-low");
  assert.equal(checkUpper(d, hzOf(93)), "too-high");
});

test("collector: needs silence first, survives one glitch, restarts on a new note", () => {
  const c = new NoteCollector();
  let t = 0;
  const feed = (hz, ms) => {
    let r;
    for (const end = t + ms; t < end; t += 16) {
      r = c.push(t, hz);
      if (r.state === "done") return r;
    }
    return r;
  };
  assert.equal(feed(600, 3000).state, "release", "still blowing the previous note");
  assert.equal(feed(null, 400).state, "listen");
  assert.equal(feed(600, 800).state, "hold");
  assert.equal(feed(1200, 16).state, "hold", "a single odd reading");
  assert.ok(feed(600, 200).progress > 0.5, "the glitch did not restart the note");
  assert.ok(feed(700, 300).progress < 0.3, "a different note starts over");
  const done = feed(700, 3000);
  assert.equal(done.state, "done");
  assert.equal(done.hz, 700);
});

test("whole chain: audio of a known shvi in, the right diagnosis out", () => {
  const audio = render(
    FAKE_SHVI.notes.map((n) => ({ hz: hzOf(n.semitone, FAKE_SHVI.shift + n.off), seconds: 2.2, gap: 0.6 })),
    { lead: 0.5 },
  );
  const notes = collect(audio, FAKE_SHVI.notes.length);
  assert.equal(notes.length, FAKE_SHVI.notes.length);

  const result = analyse(notes.map((n, i) => ({ id: FAKE_SHVI.notes[i].id, step: i, hz: n.hz, wobble: n.wobble })));
  near(result.shift, FAKE_SHVI.shift, 2, "overall shift");
  result.rows.forEach((row, i) => {
    const want = FAKE_SHVI.notes[i];
    assert.equal(row.semitone, want.semitone, `note ${want.id}`);
    near(row.off, want.off, 2.5, `error of note ${want.id}`);
  });
  assert.equal(result.home.id, "8");
  assert.equal(result.home.letter, "D");
  assert.equal(result.bad, 1);
  assert.equal(result.slight, 1);
});

test("no key is claimed when the notes follow no major scale", () => {
  const whole = [74, 76, 78, 80, 82, 84, 86, 88, 90, 92].map((s, step) => ({ step, hz: hzOf(s) }));
  assert.equal(analyse(whole).home, null);
});

test("the key survives one missing note, not two", () => {
  const all = FAKE_SHVI.notes.map((n, step) => ({ id: n.id, step, hz: hzOf(n.semitone) }));
  const without = (...ids) => analyse(all.filter((n) => !ids.includes(n.id))).home?.letter ?? null;
  assert.equal(without("1"), "D");
  assert.equal(without("5"), "D");
  assert.equal(without("all"), "D");
  assert.equal(without("8"), null, "the home note itself is missing");
  assert.equal(without("5", "4"), null);
});
