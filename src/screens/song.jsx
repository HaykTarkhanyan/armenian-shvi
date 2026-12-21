// The song list and the song player.
import ABCJS from "abcjs";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { songs as t, ui } from "../content/en.js";
import { SONGS } from "../content/songs.js";
import { nowMs, play } from "../lib/audio.js";
import { NoteTracker, compare, scoreSong } from "../lib/listen.js";
import { abcText, placeSong } from "../lib/songs.js";
import { recordSong, update, useAppState } from "../lib/store.js";
import { Stars, ensureMic, heardName, letterOf, setFluteAir, showFlute, useListen, useShvi } from "../ui.jsx";
import { MatchShvi } from "./exercise.jsx";

export const songById = (id) => {
  const s = SONGS.find((x) => x.id === id);
  if (!s) throw new Error(`no song ${id}`);
  return s;
};

export function SongList() {
  const shvi = useShvi();
  const state = useAppState();
  const placed = useMemo(() => new Map(SONGS.map((s) => [s.id, placeSong(s, shvi)])), [shvi]);
  return (
    <>
      <header><h1>{t.title}</h1><p>{t.lead}</p></header>
      {Object.entries(t.groups).map(([group, title]) => (
        <section>
          <h2>{title}</h2>
          <ul class="rows">
            {SONGS.filter((s) => s.group === group).sort((a, b) => a.level - b.level).map((s) => {
              const p = placed.get(s.id);
              const facts = p.missing ? t.cannot(p.missing) : `${t.levels[s.level]}${p.high ? `, ${t.needsHigh}` : ""}`;
              return (
                <li>
                  {p.missing ? <span class="name">{s.title}</span> : <a class="name" href={`#/song/${s.id}`}>{s.title}</a>}
                  <span class="soft">{facts}</span>
                  <Stars n={state.songs[s.id]?.stars ?? 0} />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}

const SPEEDS = [0.5, 0.6, 0.7, 0.8, 0.9, 1];

export function SongPlayer({ id }) {
  const song = songById(id);
  const shvi = useShvi();
  const state = useAppState();
  const placed = useMemo(() => placeSong(song, shvi), [id, shvi]);
  const [mode, setMode] = useState("listen");
  const [speed, setSpeed] = useState(0.7);
  const [run, setRun] = useState(0); // 0 = not running, else the number of the run
  const [result, setResult] = useState(null);
  const [marks, setMarks] = useState([]); // per note: true right, false wrong

  useEffect(() => {
    setRun(0);
    setResult(null);
    setMarks([]);
    if (!placed.missing) showOn(placed.notes[0], shvi);
  }, [id, mode, speed, shvi]);

  if (!shvi.known) return <><h1>{song.title}</h1><MatchShvi /></>;
  if (placed.missing) return <><h1>{song.title}</h1><p>{t.cannot(placed.missing)}</p></>;

  const start = async () => {
    if (mode !== "listen" && !(await ensureMic())) return;
    setResult(null);
    setMarks([]);
    setRun((n) => n + 1);
  };
  const stop = () => {
    setFluteAir(0);
    setRun(0);
  };
  const finish = (r) => {
    stop();
    if (!r) return;
    if (r.marks) setMarks(r.marks);
    recordSong(id, { stars: r.stars, share: r.share, speed });
    setResult(r);
  };
  const Player = mode === "wait" ? Waiting : Timed;

  return (
    <>
      <header>
        <h1>{song.title}</h1>
        <p>{song.note ?? ""}</p>
      </header>
      <div class="tabs" role="group">
        {Object.entries(t.modes).map(([m, label]) => (
          <button type="button" class={m === mode ? "tab on" : "tab"} aria-pressed={m === mode} data-mode={m} onClick={() => setMode(m)}>{label}</button>
        ))}
      </div>
      <p class="soft">{t.about[mode]}</p>
      {run
        ? <Player key={run} mode={mode} song={song} placed={placed} shvi={shvi} speed={speed} onDone={finish} />
        : <Roll placed={placed} shvi={shvi} at={0} marks={marks} />}
      <div class="actions">
        {run
          ? <button type="button" class="quiet" data-do="stop" onClick={stop}>{ui.stop}</button>
          : <button type="button" data-do="start" onClick={start}>{result ? ui.again : ui.start}</button>}
        {mode !== "wait" && (
          <label>{t.speed}{" "}
            <select value={speed} disabled={run > 0} onChange={(e) => setSpeed(Number(e.currentTarget.value))}>
              {SPEEDS.map((s) => <option value={s}>{Math.round(s * 100)} %</option>)}
            </select>
          </label>
        )}
        <label><input type="checkbox" checked={state.sheet} onChange={(e) => update({ sheet: e.currentTarget.checked })} /> {t.sheet}</label>
      </div>
      {result && (
        <div class="result" role="status">
          <Stars n={result.stars} />
          <p>{result.text} {t.tip[result.stars]}</p>
        </div>
      )}
      {state.sheet && <Sheet song={song} transpose={placed.transpose - 12} />}
      <p class="soft source"><a href={song.source} target="_blank" rel="noopener">{t.source}</a></p>
    </>
  );
}

const showOn = (n, shvi) => showFlute({ open: n.on.open, note: letterOf(shvi, n.semi), high: n.on.high });

// ---------- the moving notes ----------

const ROW = 24;

function Roll({ placed, shvi, at, marks, trackRef }) {
  const { notes } = placed;
  const shortest = Math.min(...notes.map((n) => n.dur));
  const scale = Math.max(56, Math.min(120, 30 / shortest)); // px per beat, so the shortest note still fits its name
  const rows = [...new Set(notes.map((n) => n.semi))].sort((a, b) => b - a);
  const x = notes[Math.min(at, notes.length - 1)].start * scale;
  return (
    <div class="roll" style={{ height: `${rows.length * ROW + 24}px` }} data-scale={scale}>
      <div class="track" ref={trackRef} style={trackRef ? undefined : { transform: `translateX(${-x}px)`, transition: "transform .18s" }}>
        {notes.map((n, i) => (
          <span
            class={`block ${marks[i] === true ? "ok" : marks[i] === false ? "miss" : ""} ${i === at ? "now" : ""} ${n.on.high ? "hi" : ""}`}
            style={{ left: `${n.start * scale}px`, width: `${n.dur * scale - 3}px`, top: `${rows.indexOf(n.semi) * ROW + 12}px` }}
          >{letterOf(shvi, n.semi)}</span>
        ))}
      </div>
      <i class="line" />
    </div>
  );
}

// ---------- listen, and play in tempo ----------

function Timed({ mode, song, placed, shvi, speed, onDone }) {
  const { notes, perBar, beats } = placed;
  const beat = 60 / (song.bpm * speed); // seconds
  const countIn = Math.max(perBar, 3) === perBar ? perBar : perBar * 2;
  const lead = Math.ceil(countIn) * beat;
  const [at, setAt] = useState(0);
  const [marks, setMarks] = useState([]);
  const [count, setCount] = useState(null);
  const track = useRef();
  const live = useRef({ start: 0, frames: [], right: [], total: [] });

  useEffect(() => {
    const clicks = [];
    const last = mode === "listen" ? 0 : Math.ceil(beats);
    if (mode === "tempo") {
      for (let k = -Math.ceil(countIn); k < last; k++) {
        clicks.push({ at: lead + k * beat, strong: (((k - placed.pickup) % perBar) + perBar) % perBar < 0.01 });
      }
    }
    const from = mode === "listen" ? 0 : lead;
    const sound = play({
      clicks,
      notes: mode === "listen" ? notes.map((n) => ({ hz: n.on.hz, at: n.start * beat, dur: n.dur * beat * 0.93 })) : [],
      delay: 0.3,
    });
    live.current.start = sound.startMs + from * 1000;
    let raf;
    const scale = Number(track.current.parentElement.dataset.scale);
    const move = () => {
      const b = (nowMs() - live.current.start) / 1000 / beat;
      track.current.style.transform = `translateX(${-b * scale}px)`;
      let i = notes.findIndex((n) => b < n.start + n.dur);
      if (i < 0) i = notes.length - 1;
      setAt(i);
      setCount(b < 0 && mode === "tempo" ? Math.ceil(-b) : null);
      if (b > beats + (mode === "listen" ? 0.3 : 0.5 / beat)) return end();
      raf = requestAnimationFrame(move);
    };
    const end = () => {
      if (mode === "listen") return onDone(null);
      const ms = notes.map((n) => ({
        from: live.current.start + n.start * beat * 1000,
        to: live.current.start + (n.start + n.dur) * beat * 1000,
        hz: n.on.hz,
      }));
      const r = scoreSong(live.current.frames, ms);
      onDone({ stars: r.stars, share: r.share, marks: r.good, text: t.done.tempo(r.count, notes.length) });
    };
    raf = requestAnimationFrame(move);
    return () => {
      cancelAnimationFrame(raf);
      sound.stop();
    };
  }, []);

  useEffect(() => showOn(notes[at], shvi), [at]);

  useListen((r) => {
    const s = live.current;
    s.frames.push({ t: r.t, hz: r.hz });
    const b = (r.t - 130 - s.start) / 1000 / beat; // 130 ms: usual delay of a phone or laptop
    const i = notes.findIndex((n) => b >= n.start && b < n.start + n.dur);
    if (i < 0) return;
    s.total[i] = (s.total[i] ?? 0) + 1;
    if (r.hz !== null && compare(r.hz, notes[i].on.hz).kind === "hit") s.right[i] = (s.right[i] ?? 0) + 1;
    if (i > 0 && marks[i - 1] === undefined) {
      setMarks((m) => notes.map((_, k) => (k < i ? (m[k] ?? (s.right[k] ?? 0) >= (s.total[k] ?? 1) * 0.5) : undefined)));
    }
  }, mode === "tempo");

  return (
    <>
      <Roll placed={placed} shvi={shvi} at={at} marks={marks} trackRef={track} />
      <p class="count" aria-live="off">{count ?? ""}</p>
    </>
  );
}

// ---------- the song waits for the right note ----------

function Waiting({ placed, shvi, onDone }) {
  const { notes } = placed;
  const [at, setAt] = useState(0);
  const [marks, setMarks] = useState([]);
  const [hint, setHint] = useState("");
  const live = useRef({ tracker: new NoteTracker(), judged: true, since: 0, misses: 0, missed: false });

  useEffect(() => showOn(notes[at], shvi), [at]);
  useListen((r) => {
    const s = live.current;
    for (const e of s.tracker.push(r)) {
      if (e.type === "start") {
        s.judged = false;
        s.since = r.t;
      }
    }
    if (s.judged || !s.tracker.note || r.hz === null) return;
    const c = compare(r.hz, notes[at].on.hz);
    if (c.kind === "hit") {
      s.judged = true;
      const next = [...marks];
      next[at] = !s.missed;
      s.missed = false;
      setMarks(next);
      setHint("");
      if (at + 1 < notes.length) return setAt(at + 1);
      const share = next.filter(Boolean).length / notes.length;
      onDone({ stars: share >= 0.9 ? 1 : 0, share, marks: next, text: t.done.wait(s.misses) });
    } else if (r.t - s.since > 260) {
      s.judged = true;
      if (at && compare(r.hz, notes[at - 1].on.hz).kind === "hit") return;
      s.misses++;
      s.missed = true;
      const h = ui.hint[c.kind];
      setHint(typeof h === "function" ? h(heardName(shvi, r.hz)) : h);
    }
  }, true);

  return (
    <>
      <Roll placed={placed} shvi={shvi} at={at} marks={marks} />
      <p class="hint" aria-live="polite">{hint}</p>
    </>
  );
}

// ---------- sheet music ----------

function Sheet({ song, transpose }) {
  const box = useRef();
  useEffect(() => {
    ABCJS.renderAbc(box.current, abcText(song), { responsive: "resize", visualTranspose: transpose, staffwidth: 640, wrap: { minSpacing: 1.6, maxSpacing: 2.6, preferredMeasuresPerLine: 4 } });
  }, [song.id, transpose]);
  return (
    <figure class="sheet">
      <div ref={box} />
      <figcaption class="soft">{t.octave}</figcaption>
    </figure>
  );
}
