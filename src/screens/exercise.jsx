// Runs one exercise. Each type has its own runner, all report { stars, text } at the end.
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { match as matchText, practice, run as t, ui } from "../content/en.js";
import { exerciseById } from "../content/exercises.js";
import { play } from "../lib/audio.js";
import { NoteCollector } from "../lib/core.js";
import { NoteTracker, compare, scoreRhythm, steadyStars, wobbleOf } from "../lib/listen.js";
import { MATCH_SEMI, findNote } from "../lib/shvi.js";
import { recordExercise, update, useAppState } from "../lib/store.js";
import {
  Meter, Stars, ensureMic, heardName, letterOf, rich, setFluteAir, showFlute, showNote, useListen, useShvi,
} from "../ui.jsx";

// ---------- first contact: one note tells the app how this shvi sounds ----------

export function MatchShvi({ onDone }) {
  const shvi = useShvi();
  const [state, setState] = useState("idle");
  const [hold, setHold] = useState(0);
  const collector = useRef(null);

  useEffect(() => showNote(shvi, MATCH_SEMI), [shvi]);
  useListen((r) => {
    const s = collector.current.push(r.t, r.hz);
    setHold(s.progress);
    setFluteAir(s.progress);
    if (s.state !== "done") return;
    update({ matchHz: s.hz });
    setFluteAir(0);
    setState("done");
  }, state === "on");

  const start = async () => {
    if (!(await ensureMic())) return;
    collector.current = new NoteCollector();
    setState("on");
  };
  return (
    <section class="task" id="match">
      <h3>{matchText.title}</h3>
      {state === "done" ? (
        <>
          <p role="status">{matchText.done(letterOf(shvi, 0))}</p>
          {onDone && <button type="button" onClick={onDone}>{ui.next}</button>}
        </>
      ) : (
        <>
          <p>{matchText.text}</p>
          {state === "idle" ? (
            <button type="button" onClick={start}>{matchText.button}</button>
          ) : (
            <>
              <Meter value={hold} />
              <p>{hold ? matchText.hold : matchText.wait}</p>
            </>
          )}
        </>
      )}
    </section>
  );
}

// ---------- the frame around every exercise ----------

export function Exercise({ id, compact = false }) {
  const spec = exerciseById(id);
  const shvi = useShvi();
  const state = useAppState();
  const [phase, setPhase] = useState("ready");
  const [result, setResult] = useState(null);
  const [round, setRound] = useState(0);
  const needsMic = spec.type !== "quiz";
  const how = practice.how[spec.type];
  const needed = { long: spec.notes, notes: spec.notes, names: spec.pool, beat: [spec.note], echo: spec.pool }[spec.type] ?? [];
  const usable = needed.every((s) => findNote(shvi, s));

  useEffect(() => {
    setPhase("ready");
    setResult(null);
  }, [id]);
  useEffect(() => () => setFluteAir(0), []);

  if (needsMic && !shvi.known) return <MatchShvi />;

  const start = async () => {
    if (needsMic && !(await ensureMic())) return;
    setRound((n) => n + 1);
    setPhase("run");
  };
  const finish = (r) => {
    recordExercise(id, r.stars);
    setFluteAir(0);
    setResult(r);
    setPhase("done");
  };
  const Runner = { long: LongNotes, notes: NoteRun, names: NoteRun, beat: Beat, echo: Echo, quiz: Quiz }[spec.type];
  const best = state.exercises[id]?.stars;

  return (
    <section class="task" data-exercise={id}>
      <h3>{rich(practice.names[id], shvi)} {best !== undefined && phase === "ready" && <Stars n={best} />}</h3>
      {phase === "ready" && (
        <>
          <p>{typeof how === "function" ? how(spec.seconds ?? spec.split) : how}</p>
          {usable
            ? <button type="button" data-do="start" onClick={start}>{ui.start}</button>
            : <p class="soft">{practice.cannot}</p>}
        </>
      )}
      {phase === "run" && (
        <>
          <Runner key={round} spec={spec} shvi={shvi} onDone={finish} />
          <div class="actions">
            <button type="button" class="quiet" data-do="stop" onClick={() => { setFluteAir(0); setPhase("ready"); }}>{ui.stop}</button>
          </div>
        </>
      )}
      {phase === "done" && (
        <div role="status" class="result">
          <Stars n={result.stars} />
          <p>{result.text}</p>
          {result.extra}
          <button type="button" class={compact ? "quiet" : ""} data-do="again" onClick={start}>{ui.again}</button>
        </div>
      )}
    </section>
  );
}

const hintFor = (shvi, c, hz) => {
  const h = ui.hint[c.kind];
  return typeof h === "function" ? h(heardName(shvi, hz)) : h ?? "";
};

// ---------- long notes ----------

function LongNotes({ spec, shvi, onDone }) {
  const [i, setI] = useState(0);
  const [held, setHeld] = useState(0);
  const [hint, setHint] = useState("");
  const live = useRef({ frames: [], last: 0, wrongSince: null, wobbles: [], rest: 0 });
  const canvas = useRef();
  const target = findNote(shvi, spec.notes[i]);
  const goal = spec.seconds * 1000;

  useEffect(() => {
    showNote(shvi, spec.notes[i]);
    drawTrace(canvas.current, [], goal);
  }, [i]);

  useListen(({ t: now, hz }) => {
    const s = live.current;
    if (now < s.rest) return;
    const c = hz === null ? null : compare(hz, target.hz);
    if (c?.kind === "hit") {
      if (s.frames.length && now - s.last > 200) s.frames = [];
      s.frames.push({ t: now, cents: c.cents, hz });
      s.last = now;
      s.wrongSince = null;
      const ms = now - s.frames[0].t;
      setHint("");
      setHeld(ms / goal);
      setFluteAir(Math.min(1, ms / goal));
      drawTrace(canvas.current, s.frames, goal);
      if (ms < goal) return;
      s.wobbles.push(wobbleOf(s.frames.filter((f) => f.t - s.frames[0].t > 300).map((f) => f.hz)));
      s.frames = [];
      s.rest = now + 500;
      setHeld(0);
      setFluteAir(0);
      if (i + 1 < spec.notes.length) setI(i + 1);
      else {
        const mean = s.wobbles.reduce((a, b) => a + b, 0) / s.wobbles.length;
        onDone({ stars: steadyStars(mean), text: t.result.long(Math.round(mean)) });
      }
    } else {
      if (s.frames.length && now - s.last > 200) {
        s.frames = [];
        setHeld(0);
        setFluteAir(0);
      }
      if (!c) return (s.wrongSince = null);
      s.wrongSince ??= now;
      if (now - s.wrongSince > 350) setHint(hintFor(shvi, c, hz));
    }
  }, true);

  return (
    <>
      <p class="step">{t.noteOf(i + 1, spec.notes.length)}</p>
      <p class="do" aria-live="polite">{t.hold(letterOf(shvi, spec.notes[i]))}</p>
      <canvas ref={canvas} class="trace" width="920" height="220" aria-hidden="true" />
      <Meter value={Math.min(1, held)} />
      <p class="hint" aria-live="polite">{hint || (held ? t.steady : t.silence)}</p>
    </>
  );
}

// Pitch over time, 50 cents up and down. The band is the "in tune" zone of 10 cents.
function drawTrace(el, frames, goal) {
  if (!el) return;
  const g = el.getContext("2d");
  const { width: w, height: h } = el;
  const y = (cents) => h / 2 - (cents / 50) * (h / 2 - 8);
  g.clearRect(0, 0, w, h);
  g.fillStyle = "#cfdbe7";
  g.fillRect(0, y(10), w, y(-10) - y(10));
  if (frames.length < 2) return;
  const mid = frames.slice(-90).reduce((s, f) => s + f.cents, 0) / Math.min(90, frames.length);
  g.strokeStyle = "#0033a0";
  g.lineWidth = 5;
  g.lineJoin = "round";
  g.beginPath();
  frames.forEach((f, i) => {
    const x = ((f.t - frames[0].t) / goal) * w;
    const v = y(Math.max(-50, Math.min(50, f.cents - mid)));
    i ? g.lineTo(x, v) : g.moveTo(x, v);
  });
  g.stroke();
}

// ---------- notes in order, and "find the note" ----------

function NoteRun({ spec, shvi, onDone }) {
  const hidden = spec.type === "names";
  const list = useMemo(() => {
    if (!hidden) return spec.notes;
    const out = [];
    while (out.length < spec.count) {
      const next = spec.pool[Math.floor(Math.random() * spec.pool.length)];
      if (next !== out.at(-1)) out.push(next);
    }
    return out;
  }, []);
  const [i, setI] = useState(0);
  const [hint, setHint] = useState("");
  const [help, setHelp] = useState(!hidden);
  const live = useRef({ tracker: new NoteTracker(), judged: true, misses: 0, since: null, first: null });

  useEffect(() => {
    setHelp(!hidden);
    if (!hidden) return showNote(shvi, list[i]);
    showFlute({});
    const timer = setTimeout(() => setHelp(true), 6000);
    return () => clearTimeout(timer);
  }, [i]);
  useEffect(() => {
    if (help) showNote(shvi, list[i]);
  }, [help, i]);

  useListen((r) => {
    const s = live.current;
    for (const e of s.tracker.push(r)) {
      if (e.type === "start") {
        s.judged = false;
        s.since = r.t;
      }
    }
    if (s.judged || !s.tracker.note || r.hz === null) return;
    const c = compare(r.hz, findNote(shvi, list[i]).hz);
    if (c.kind === "hit") {
      s.judged = true;
      s.first ??= r.t;
      setHint("");
      if (i + 1 < list.length) return setI(i + 1);
      const pace = Math.round(((list.length - 1) * 60000) / Math.max(1, r.t - s.first));
      const share = s.misses / list.length;
      const stars = share <= 0.05 ? 3 : share <= 0.15 ? 2 : share <= 0.4 ? 1 : 0;
      onDone({ stars, text: t.result.notes(s.misses, pace) });
    } else if (r.t - s.since > 260) {
      s.judged = true;
      // Still sounding the last note is not a mistake.
      if (i && compare(r.hz, findNote(shvi, list[i - 1]).hz).kind === "hit") return;
      s.misses++;
      setHelp(true);
      setHint(hintFor(shvi, c, r.hz));
    }
  }, true);

  return (
    <>
      <p class="step">{t.noteOf(i + 1, list.length)}</p>
      <p class="do" aria-live="polite">{t.play(letterOf(shvi, list[i]))}</p>
      {!hidden && <Chips list={list} at={i} shvi={shvi} />}
      <Meter value={i / list.length} />
      <p class="hint" aria-live="polite">{hint || t.silence}</p>
    </>
  );
}

const Chips = ({ list, at, shvi }) => (
  <ol class="chips" aria-hidden="true">
    {list.map((s, k) => <li class={k < at ? "past" : k === at ? "now" : ""}>{letterOf(shvi, s)}</li>)}
  </ol>
);

// ---------- playing on the beat ----------

const BARS = 4;

function Beat({ spec, shvi, onDone }) {
  const beat = 60 / spec.bpm;
  const [count, setCount] = useState(-1);
  const live = useRef({ tracker: new NoteTracker(), onsets: [], from: Infinity });

  useEffect(() => {
    showNote(shvi, spec.note);
    const clicks = Array.from({ length: 4 + BARS * 4 }, (_, k) => ({ at: k * beat, strong: k % 4 === 0 }));
    const sound = play({ clicks, delay: 0.4 });
    const s = live.current;
    s.from = sound.startMs + 4 * beat * 1000;
    const timers = clicks.map((c, k) => setTimeout(() => setCount(k), (0.4 + c.at) * 1000));
    const end = setTimeout(() => {
      const beats = Array.from({ length: BARS * 4 * spec.split }, (_, k) => s.from + (k * beat * 1000) / spec.split);
      const r = scoreRhythm(s.onsets, beats);
      onDone({
        stars: r.stars,
        text: r.missed === beats.length ? t.result.beatNone : t.result.beat(Math.round(r.spread), r.missed),
        extra: <BeatChart offs={r.offs} lag={r.lag} />,
      });
    }, (0.4 + clicks.length * beat + 0.45) * 1000);
    return () => {
      sound.stop();
      timers.forEach(clearTimeout);
      clearTimeout(end);
    };
  }, []);

  useListen((r) => {
    const s = live.current;
    for (const e of s.tracker.push(r)) if (e.type === "start" && e.t > s.from - 200) s.onsets.push(e.t);
  }, true);

  const k = count % 4;
  return (
    <>
      <p class="step">{count < 4 ? t.countIn : `${Math.floor(count / 4)} / ${BARS}`}</p>
      <p class="do">{count < 4 ? (count < 0 ? "" : count + 1) : t.play(letterOf(shvi, spec.note))}</p>
      <ol class="pulse" aria-hidden="true">{[0, 1, 2, 3].map((n) => <li class={n === k ? "on" : ""} />)}</ol>
    </>
  );
}

function BeatChart({ offs, lag }) {
  const max = Math.max(60, ...offs.filter((o) => o !== null).map((o) => Math.abs(o)));
  return (
    <figure class="beats" data-lag={lag}>
      <figcaption>{t.beatChart}</figcaption>
      <div class="cols">
        {offs.map((o, i) => {
          const n = o === null ? null : Math.round(o);
          const tone = n === null ? "" : Math.abs(n) <= 30 ? "good" : Math.abs(n) <= 60 ? "slight" : "bad";
          return (
            <div class="col" title={n === null ? t.missed : `${Math.abs(n)} ${n < 0 ? t.early : t.late}`}>
              {n === null
                ? <b class="gone">x</b>
                : <><i class={`${tone} ${n < 0 ? "up" : "down"}`} style={{ height: `${(Math.abs(n) / max) * 28}%` }} />
                    <b class={n < 0 ? "up" : "down"} style={{ [n < 0 ? "bottom" : "top"]: `${50 + (Math.abs(n) / max) * 28}%` }}>{Math.abs(n)}</b></>}
              <small>{i + 1}</small>
            </div>
          );
        })}
      </div>
      <p class="soft">{t.early} &uarr; &darr; {t.late}</p>
    </figure>
  );
}

// ---------- hear and play back ----------

function Echo({ spec, shvi, onDone }) {
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState("listen"); // listen, turn
  const [at, setAt] = useState(0);
  const [message, setMessage] = useState("");
  const [turn, setTurn] = useState(0); // counts replays
  const live = useRef({ tracker: null, judged: true, since: 0, tries: 0, right: 0, from: 0 });
  const phrases = useMemo(() => Array.from({ length: spec.rounds }, () => {
    const p = [Math.floor(Math.random() * spec.pool.length)];
    while (p.length < spec.length) {
      const next = p.at(-1) + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)];
      if (next >= 0 && next < spec.pool.length) p.push(next);
    }
    return p.map((k) => spec.pool[k]);
  }), []);
  const phrase = phrases[round];

  useEffect(() => {
    if (live.current.tries < 2) showFlute({});
    setPhase("listen");
    setAt(0);
    const sound = play({ notes: phrase.map((s, k) => ({ hz: findNote(shvi, s).hz, at: k * 0.7, dur: 0.6 })), delay: 0.5 });
    sound.done.then((ended) => {
      if (!ended) return;
      live.current.tracker = new NoteTracker();
      live.current.judged = true;
      live.current.from = null;
      setPhase("turn");
    });
    return () => sound.stop();
  }, [round, turn]);

  useListen((r) => {
    const s = live.current;
    s.from ??= r.t + 250; // let the echo of the loudspeaker die away
    if (r.t < s.from) return;
    for (const e of s.tracker.push(r)) {
      if (e.type === "start") {
        s.judged = false;
        s.since = r.t;
      }
    }
    if (s.judged || !s.tracker.note || r.hz === null) return;
    const c = compare(r.hz, findNote(shvi, phrase[at]).hz);
    if (c.kind === "hit") {
      s.judged = true;
      if (at + 1 < phrase.length) return setAt(at + 1);
      if (!s.tries) s.right++;
      s.tries = 0;
      setMessage("");
      if (round + 1 < spec.rounds) return setRound(round + 1);
      const share = s.right / spec.rounds;
      onDone({ stars: share >= 0.95 ? 3 : share >= 0.75 ? 2 : share >= 0.4 ? 1 : 0, text: t.result.rounds(s.right, spec.rounds) });
    } else if (r.t - s.since > 260) {
      s.judged = true;
      if (at && compare(r.hz, findNote(shvi, phrase[at - 1]).hz).kind === "hit") return;
      s.tries++;
      if (s.tries >= 2) showNote(shvi, phrase[0]);
      setMessage(s.tries >= 2 ? t.reveal : t.tryAgain);
      setTurn(turn + 1);
    }
  }, phase === "turn");

  return (
    <>
      <p class="step">{t.roundOf(round + 1, spec.rounds)}</p>
      <p class="do" aria-live="polite">{phase === "listen" ? t.listen : t.yourTurn}</p>
      <ol class="pulse" aria-hidden="true">{phrase.map((_, k) => <li class={phase === "turn" && k < at ? "on" : ""} />)}</ol>
      <p class="hint" aria-live="polite">{message}</p>
    </>
  );
}

// ---------- hear and answer ----------

function Quiz({ spec, shvi, onDone }) {
  const rounds = useMemo(() => {
    const low = shvi.notes.filter((n) => !n.high).map((n) => n.hz);
    return Array.from({ length: spec.rounds }, () => {
      const gap = spec.gaps[Math.floor(Math.random() * spec.gaps.length)];
      const from = low[Math.floor(Math.random() * low.length)] * (gap < 0 ? 1.25 : 1);
      return { gap, pair: [from, from * 2 ** (gap / 12)] };
    });
  }, []);
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState(null);
  const right = useRef(0);
  const sound = useRef(null);
  const { gap, pair } = rounds[round];
  const options = spec.ask === "direction"
    ? [[1, t.higher], [0, t.same], [-1, t.lower]]
    : spec.gaps.map((g) => [g, t.gap[g]]);
  const correct = spec.ask === "direction" ? Math.sign(gap) : gap;

  const hear = () => {
    sound.current?.stop();
    sound.current = play({ notes: pair.map((hz, k) => ({ hz, at: k * 0.8, dur: 0.7 })), delay: 0.2 });
  };
  useEffect(() => {
    hear();
    return () => sound.current?.stop();
  }, [round]);

  const choose = (v) => {
    if (answer !== null) return;
    if (v === correct) right.current++;
    setAnswer(v);
  };
  const next = () => {
    if (round + 1 < spec.rounds) {
      setAnswer(null);
      return setRound(round + 1);
    }
    const share = right.current / spec.rounds;
    onDone({ stars: share === 1 ? 3 : share >= 0.75 ? 2 : share >= 0.5 ? 1 : 0, text: t.result.rounds(right.current, spec.rounds) });
  };
  return (
    <>
      <p class="step">{t.roundOf(round + 1, spec.rounds)}</p>
      <div class="options">
        {options.map(([v, label]) => (
          <button type="button" class={`quiet ${answer === null ? "" : v === correct ? "right" : v === answer ? "wrong" : ""}`}
            data-right={v === correct ? "1" : undefined} onClick={() => choose(v)}>{label}</button>
        ))}
      </div>
      <div class="actions">
        <button type="button" class="quiet" onClick={hear}>{t.replay}</button>
        {answer !== null && <button type="button" data-do="next" onClick={next}>{ui.next}</button>}
      </div>
    </>
  );
}
