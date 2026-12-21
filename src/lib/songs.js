// Reads a song's ABC text into notes and places it on a shvi.
import ABCJS from "abcjs";
import { findNote, fitMelody } from "./shvi.js";

export const abcText = (song) => `X:1\n${song.abc}`;

// { notes: [{ pitch, start, dur }], beats, perBar, pickup }, times in beats.
// A beat is a dotted quarter in 6/8 and a quarter otherwise.
export function readSong(song) {
  const [tune] = ABCJS.parseOnly(abcText(song));
  if (tune.warnings) throw new Error(`${song.id}: ${tune.warnings.join("; ")}`);
  const meter = tune.getMeterFraction();
  const beat = meter.den === 8 && meter.num % 3 === 0 ? 3 / 8 : 1 / 4;
  const audio = tune.setUpAudio({ chordsOff: true });
  const notes = audio.tracks[0]
    .filter((e) => e.cmd === "note")
    .map((e) => ({ pitch: e.pitch, start: e.start / beat, dur: e.duration / beat }));
  const last = notes.at(-1);
  return {
    notes,
    beats: last.start + last.dur,
    perBar: meter.num / meter.den / beat,
    pickup: tune.getPickupLength() / beat,
  };
}

// Adds the fingering to every note, or returns { missing } when the shvi lacks notes.
export function placeSong(song, shvi) {
  const read = readSong(song);
  const fit = fitMelody(read.notes.map((n) => n.pitch), shvi);
  if (fit.missing) return { ...read, missing: fit.missing };
  const notes = read.notes.map((n) => {
    const semi = n.pitch + fit.shift;
    return { ...n, semi, on: findNote(shvi, semi) };
  });
  return { ...read, notes, hard: fit.hard, high: notes.some((n) => n.on.high), transpose: fit.shift + shvi.home };
}
