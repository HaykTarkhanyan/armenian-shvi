// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { SONGS } from "../src/content/songs.js";
import { makeShvi } from "../src/lib/shvi.js";
import { placeSong, readSong } from "../src/lib/songs.js";

const shvi = makeShvi(null);

test("every song reads cleanly, fills whole bars and fits a shvi", () => {
  assert.equal(new Set(SONGS.map((s) => s.id)).size, SONGS.length);
  for (const song of SONGS) {
    const s = placeSong(song, shvi);
    assert.equal(s.missing, undefined, `${song.id} misses ${s.missing} notes`);
    assert.match(song.source, /^https?:\/\//, song.id);
    s.notes.forEach((n, i) => {
      assert.ok(n.dur > 0, `${song.id} note ${i}`);
      if (i) assert.ok(n.start >= s.notes[i - 1].start + s.notes[i - 1].dur - 1e-6, `${song.id}: notes ${i - 1} and ${i} overlap`);
    });
  }
});

test("Ode to Joy: the first line and the held note over the bar", () => {
  const s = readSong(SONGS.find((x) => x.id === "ode-to-joy"));
  const steps = s.notes.slice(0, 15).map((n) => n.pitch - 67);
  assert.deepEqual(steps, [4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 4, 2, 2]);
  assert.equal(s.beats, 64);
  assert.equal(s.notes.find((n) => n.start === 47).dur, 2, "the tied B is one note of two beats");
});

test("beats are counted the right way in 6/8 and with a pickup", () => {
  const row = readSong(SONGS.find((x) => x.id === "row-your-boat"));
  assert.deepEqual([row.perBar, row.beats, row.notes[0].dur], [2, 16, 1]);
  assert.equal(readSong(SONGS.find((x) => x.id === "amazing-grace")).pickup, 1);
});
