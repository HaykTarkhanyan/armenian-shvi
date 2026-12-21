// Everything the app remembers, kept in this browser only.
import { useEffect, useState } from "preact/hooks";

const KEY = "shvi-app";
const VERSION = 1;

const EMPTY = {
  version: VERSION,
  profile: null, // the tuning test: { thumbBelowHole1, low, high, testedAt }
  matchHz: null, // how the first note sounded, until the tuning test has run
  lessons: {}, // lesson id -> date finished
  exercises: {}, // exercise id -> { stars, tries, last }
  songs: {}, // song id -> { stars, share, speed, last }
  days: [], // dates with practice, for the streak
  sheet: false, // show sheet music in songs
};

function check(data) {
  if (!data || typeof data !== "object") throw new Error("not a progress file");
  if (data.version !== VERSION) throw new Error(`unknown version ${data.version}`);
  for (const k of ["lessons", "exercises", "songs"]) {
    if (!data[k] || typeof data[k] !== "object") throw new Error(`${k} is missing`);
  }
  if (!Array.isArray(data.days)) throw new Error("days is missing");
  if (data.profile && !Object.values(data.profile.low ?? {}).every((n) => n.hz > 0)) throw new Error("bad tuning data");
  return { ...EMPTY, ...data };
}

const saved = localStorage.getItem(KEY);
let state = saved ? check(JSON.parse(saved)) : EMPTY;
const subscribers = new Set();

export const getState = () => state;

export function update(change) {
  state = { ...state, ...(typeof change === "function" ? change(state) : change) };
  localStorage.setItem(KEY, JSON.stringify(state));
  subscribers.forEach((fn) => fn());
}

export function useAppState() {
  const [, redraw] = useState(0);
  useEffect(() => {
    const fn = () => redraw((n) => n + 1);
    subscribers.add(fn);
    return () => subscribers.delete(fn);
  }, []);
  return state;
}

export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const withToday = (s) => (s.days.includes(today()) ? s.days : [...s.days, today()]);

export const finishLesson = (id) => update((s) => ({ lessons: { ...s.lessons, [id]: today() }, days: withToday(s) }));

export function recordExercise(id, stars) {
  update((s) => {
    const old = s.exercises[id];
    const entry = { stars: Math.max(stars, old?.stars ?? 0), tries: (old?.tries ?? 0) + 1, last: today() };
    return { exercises: { ...s.exercises, [id]: entry }, days: withToday(s) };
  });
}

export function recordSong(id, { stars, share, speed }) {
  update((s) => {
    const old = s.songs[id];
    const better = !old || stars > old.stars || (stars === old.stars && speed > old.speed);
    const entry = better ? { stars, share, speed, last: today() } : { ...old, last: today() };
    return { songs: { ...s.songs, [id]: entry }, days: withToday(s) };
  });
}

// Days in a row up to today, or up to yesterday if today has no practice yet.
export function streak(days, now = new Date()) {
  const have = new Set(days);
  const d = new Date(now);
  if (!have.has(today(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (have.has(today(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export const exportState = () => JSON.stringify(state, null, 1);
export function importState(text) {
  update(check(JSON.parse(text)));
}
export const resetState = () => update({ ...EMPTY });
