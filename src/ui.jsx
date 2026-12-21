// Pieces shared by all screens: the drawing of the shvi, the microphone hooks, stars, texts.
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { ui } from "./content/en.js";
import { listen, openMic, play } from "./lib/audio.js";
import { centsBetween } from "./lib/core.js";
import { drawFlute, setAir } from "./lib/flute.js";
import { findNote, makeShvi, nameNote } from "./lib/shvi.js";
import { useAppState } from "./lib/store.js";

// ---------- alert ----------

const alertWatchers = new Set();
let alertText = "";
export function showAlert(text) {
  alertText = text;
  alertWatchers.forEach((fn) => fn(text));
}
export function Alert() {
  const [text, setText] = useState(alertText);
  useEffect(() => {
    alertWatchers.add(setText);
    return () => alertWatchers.delete(setText);
  }, []);
  return text ? <p id="alert" role="alert">{text}</p> : null;
}

// ---------- the learner's shvi ----------

export function useShvi() {
  const { profile, matchHz } = useAppState();
  return useMemo(() => makeShvi(profile, matchHz), [profile, matchHz]);
}

export const letterOf = (shvi, semi) => {
  const n = nameNote(shvi, semi);
  return n.letter;
};

// Which note of the shvi was that? For hints like "about G".
export function heardName(shvi, hz) {
  const near = shvi.notes
    .map((n) => ({ n, d: Math.abs(centsBetween(hz, n.hz)) }))
    .sort((a, b) => a.d - b.d)[0];
  return near && near.d < 60 ? letterOf(shvi, near.n.semi) : null;
}

// Replaces [7] by the note name 7 semitones above home.
export function rich(text, shvi) {
  return text.split(/\[(\d+)\]/).map((part, i) => (i % 2 ? <b class="nn">{letterOf(shvi, Number(part))}</b> : part));
}
export const plain = (text, shvi) => text.replace(/\[(\d+)\]/g, (_, n) => letterOf(shvi, Number(n)));

// ---------- the drawing ----------

const REST = { open: [], lift: null, note: "", high: false };
let fluteView = REST;
let fluteAir = 0;
const fluteWatchers = new Set();

export function showFlute(view) {
  const next = { ...REST, ...view };
  if (JSON.stringify(next) === JSON.stringify(fluteView)) return;
  fluteView = next;
  fluteWatchers.forEach((fn) => fn());
}
export function setFluteAir(level) {
  fluteAir = level;
  fluteWatchers.forEach((fn) => fn(true));
}
export const showNote = (shvi, semi) => {
  const n = findNote(shvi, semi);
  if (n) showFlute({ open: n.open, note: letterOf(shvi, semi), high: n.high });
};

const phone = matchMedia("(max-width: 720px)");

export function Flute({ thumbBelowHole1 }) {
  const box = useRef();
  const [, redraw] = useState(0);
  useEffect(() => {
    const paint = (airOnly) => {
      if (!airOnly) redraw((n) => n + 1);
      const svg = box.current?.firstElementChild;
      if (svg) setAir(svg, { ...fluteView, thumbBelowHole1, horizontal: phone.matches, progress: fluteAir });
    };
    const turn = () => redraw((n) => n + 1);
    fluteWatchers.add(paint);
    phone.addEventListener("change", turn);
    return () => {
      fluteWatchers.delete(paint);
      phone.removeEventListener("change", turn);
    };
  }, [thumbBelowHole1]);
  useEffect(() => {
    setAir(box.current.firstElementChild, { ...fluteView, thumbBelowHole1, horizontal: phone.matches, progress: fluteAir });
  });
  const html = drawFlute({ ...fluteView, thumbBelowHole1, horizontal: phone.matches });
  return (
    <aside>
      <p class="fnote" aria-hidden="true">
        <b>{fluteView.note}</b> {fluteView.high && <small>{ui.loud}</small>}
      </p>
      <div id="flute" ref={box} dangerouslySetInnerHTML={{ __html: html }} />
      <p class="legend">
        <span><i class="dot covered" />{ui.covered}</span> <span><i class="dot" />{ui.open}</span>{" "}
        <span><b>T</b> {ui.thumb}</span>
      </p>
    </aside>
  );
}

// ---------- microphone ----------

export async function ensureMic() {
  showAlert("");
  try {
    await openMic();
    return true;
  } catch (err) {
    showAlert(ui.mic[err.kind] ?? ui.mic.other);
    if (!err.kind) throw err;
    return false;
  }
}

// Calls fn with every microphone reading while active.
export function useListen(fn, active) {
  const latest = useRef(fn);
  latest.current = fn;
  useEffect(() => (active ? listen((r) => latest.current(r)) : undefined), [active]);
}

// ---------- small parts ----------

export function Stars({ n, label = true }) {
  return (
    <span class="stars" role={label ? "img" : undefined} aria-label={label ? ui.stars(n) : undefined}>
      {[1, 2, 3].map((i) => <i class={i <= n ? "on" : ""} />)}
    </span>
  );
}

export const Meter = ({ value }) => (
  <div class="hold"><i style={{ width: `${Math.round(value * 100)}%` }} /></div>
);

// Buttons that play a note and show its fingering.
export function NoteButtons({ notes, shvi }) {
  const playing = useRef(null);
  useEffect(() => () => {
    playing.current?.stop();
    setFluteAir(0);
  }, []);
  const tap = (semi) => {
    playing.current?.stop();
    showNote(shvi, semi);
    setFluteAir(1);
    playing.current = play({ notes: [{ hz: findNote(shvi, semi).hz, at: 0, dur: 1.1 }], delay: 0.03 });
    playing.current.done.then((ended) => ended && setFluteAir(0));
  };
  return (
    <div class="notes">
      {notes.filter((s) => findNote(shvi, s)).map((s) => {
        const n = nameNote(shvi, s);
        return (
          <button type="button" class="note-key" onClick={() => tap(s)}>
            {n.letter}<small>{n.solfege}</small>
          </button>
        );
      })}
    </div>
  );
}
