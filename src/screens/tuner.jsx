// The tuning test, its result, and the live tuner. The result is saved as the learner's profile.
import { useEffect, useRef, useState } from "preact/hooks";
import { tuner as t } from "../content/en.js";
import { closeMic, micIsOn, watchMic } from "../lib/audio.js";
import {
  NoteCollector, analyse, centsBetween, checkStep, checkUpper, fingerings, median, nearestNote, rate,
} from "../lib/core.js";
import { HIGH_IDS } from "../lib/shvi.js";
import { today, update, useAppState } from "../lib/store.js";
import { ensureMic, setFluteAir, showFlute, useListen } from "../ui.jsx";

const ENOUGH = 5; // notes needed before a result means anything
const SHAKY = 10; // cents of wobble that get a note marked as unsteady
const TOO_SHAKY = 15; // cents of wobble that make the app ask for the note again

const holesOf = (step) => t.holes([...step.open].filter((h) => h !== "T").reverse(), step.open.includes("T"));
const signed = (cents) => {
  const n = Math.round(cents);
  return n > 0 ? `+${n}` : String(n);
};

export function Tuner() {
  const { profile } = useAppState();
  const [below, setBelow] = useState(profile?.thumbBelowHole1 ?? true);
  const [low, setLow] = useState(profile?.low ?? {});
  const [high, setHigh] = useState(profile?.high ?? {});
  const [run, setRun] = useState(null); // { octave, ids, i, problem, got }
  const [now, setNow] = useState({ state: "listen", progress: 0 });
  const [hovered, setHovered] = useState(null);
  const [matched, setMatched] = useState(null);
  const collector = useRef(null);
  const warned = useRef(new Set());
  const steps = fingerings(below);
  const stepOf = (id) => steps.find((s) => s.id === id);
  const count = Object.keys(low).length;

  // the drawing: the note to play, else the hovered row, else what the live tuner hears
  const shownId = run ? run.ids[run.i] : hovered ?? matched;
  useEffect(() => {
    const step = shownId ? stepOf(shownId) : steps[0];
    const lifting = run && run.octave === "low" && run.ids.length > 1;
    showFlute({ open: step.open, lift: lifting ? step.lift : null });
    setFluteAir(!run && shownId ? 1 : 0);
  }, [shownId, run, below]);
  useEffect(() => () => setFluteAir(0), []);

  const save = (nextLow, nextHigh) => {
    if (Object.keys(nextLow).length < ENOUGH) return;
    update({ profile: { thumbBelowHole1: below, low: nextLow, high: nextHigh, testedAt: today() } });
  };
  const listenAgain = () => {
    collector.current = new NoteCollector();
    setNow({ state: "listen", progress: 0 });
  };
  const start = async (octave, ids) => {
    if (!(await ensureMic())) return;
    warned.current = new Set();
    listenAgain();
    setRun({ octave, ids, i: 0, problem: null, got: null });
    document.getElementById("test").open = true;
    document.getElementById("test").scrollIntoView();
  };
  const advance = (nextLow, nextHigh, got) => {
    listenAgain();
    if (run.i + 1 < run.ids.length) return setRun({ ...run, i: run.i + 1, problem: null, got });
    setRun(null);
    save(nextLow, nextHigh);
    const box = document.getElementById("result");
    box.open = true;
    box.scrollIntoView();
  };
  const accept = (note) => {
    const id = run.ids[run.i];
    const nextLow = run.octave === "low" ? { ...low, [id]: note } : low;
    const nextHigh = run.octave === "high" ? { ...high, [id]: note } : high;
    setLow(nextLow);
    setHigh(nextHigh);
    advance(nextLow, nextHigh, nearestNote(note.hz).label);
  };
  const problemWith = (id, note) => {
    let kind = null;
    if (run.octave === "high") kind = checkUpper(low[id].hz, note.hz);
    else {
      const before = steps[steps.findIndex((s) => s.id === id) - 1];
      if (before && low[before.id]) kind = checkStep(low[before.id].hz, note.hz);
    }
    if (!kind && note.wobble > TOO_SHAKY && !warned.current.has(id)) {
      warned.current.add(id); // ask once, then take what comes
      kind = "unsteady";
    }
    return kind;
  };

  useListen((r) => {
    const s = collector.current.push(r.t, r.hz);
    if (s.state !== "done") {
      setNow(s);
      setFluteAir(s.progress);
      return;
    }
    setFluteAir(0);
    const note = { hz: s.hz, wobble: s.wobble };
    const kind = problemWith(run.ids[run.i], note);
    if (kind) setRun({ ...run, problem: { kind, note } });
    else accept(note);
  }, Boolean(run && !run.problem));

  const act = {
    start: () => start("low", steps.map((s) => s.id)),
    resume: () => start("low", steps.map((s) => s.id).filter((id) => !low[id])),
    upper: () => start("high", HIGH_IDS.filter((id) => low[id] && !high[id])),
    again: (octave, id) => start(octave, [id]),
    retry: () => {
      listenAgain();
      setRun({ ...run, problem: null });
    },
    keep: () => accept(run.problem.note),
    skip: () => advance(low, high, null),
    back: () => {
      const id = run.ids[run.i - 1];
      const drop = ({ [id]: _, ...rest }) => rest;
      run.octave === "low" ? setLow(drop(low)) : setHigh(drop(high));
      listenAgain();
      setRun({ ...run, i: run.i - 1, problem: null, got: null });
    },
    stop: () => {
      setRun(null);
      save(low, high);
    },
    clear: () => {
      setLow({});
      setHigh({});
      setHovered(null);
    },
  };
  const testing = Boolean(run && run.octave === "low" && run.ids.length > 1);

  return (
    <>
      <header><h1>{t.title}</h1><p>{t.lead}</p></header>
      <details open id="test">
        <summary><h2>{t.sections.test}</h2></summary>
        <div id="stage">
          {run
            ? <Stage run={run} now={now} step={stepOf(run.ids[run.i])} act={act} />
            : <Rest {...{ low, high, steps, count, act, below, setBelow }} />}
        </div>
      </details>
      <details open id="result">
        <summary><h2>{t.sections.result}</h2></summary>
        <div id="report" onPointerLeave={() => setHovered(null)}>
          {!count ? <p>{t.empty}</p>
            : testing || count < ENOUGH ? <p>{t.soFar(count, steps.length, testing, ENOUGH)}</p>
            : <Report {...{ low, high, steps, stepOf, act, setHovered }} />}
        </div>
      </details>
      <details open id="tuner">
        <summary><h2>{t.sections.live}</h2></summary>
        <Live low={low} holesFor={(id) => holesOf(stepOf(id))} onMatch={setMatched} />
      </details>
      <details id="how">
        <summary><h2>{t.sections.how}</h2></summary>
        {t.how.map((p) => <p>{p}</p>)}
      </details>
    </>
  );
}

function Rest({ low, high, steps, count, act, below, setBelow }) {
  if (count >= ENOUGH) {
    const left = steps.length - count;
    const upper = HIGH_IDS.some((id) => low[id] && !high[id]);
    return (
      <>
        <p>{t.measured(count, steps.length)} {upper && t.offerUpper}</p>
        <div class="actions">
          {left > 0 && <button type="button" data-do="resume" onClick={act.resume}>{t.missing(left)}</button>}
          {upper && <button type="button" data-do="upper" class={left ? "quiet" : ""} onClick={act.upper}>{t.upper}</button>}
          <button type="button" data-do="clear" class="quiet" onClick={act.clear}>{t.clear}</button>
        </div>
      </>
    );
  }
  if (count) {
    return (
      <>
        <p>{t.stopped(count, steps.length)}</p>
        <div class="actions">
          <button type="button" data-do="resume" onClick={act.resume}>{t.resume}</button>
          <button type="button" data-do="clear" class="quiet" onClick={act.clear}>{t.clear}</button>
        </div>
      </>
    );
  }
  return (
    <>
      <p>{t.intro(steps.length)}</p>
      <button type="button" data-do="start" onClick={act.start}>{t.start}</button>
      <fieldset>
        <legend>{t.whereThumb}</legend>
        <label><input type="radio" name="thumb" checked={below} onChange={() => setBelow(true)} /> {t.below}</label>
        <label><input type="radio" name="thumb" checked={!below} onChange={() => setBelow(false)} /> {t.above}</label>
      </fieldset>
    </>
  );
}

function instruction(step, run) {
  if (run.octave === "high") return t.playHigh(holesOf(step));
  if (run.ids.length === 1) return t.playWith(holesOf(step));
  const last = step.open.length === 9;
  if (step.lift === null) return t.first;
  if (step.lift === "T") return last ? t.lastThumb : t.liftThumb;
  if (step.lift === 8) return t.liftFirst;
  return last ? t.last(step.lift) : t.lift(step.lift);
}

function Stage({ run, now, step, act }) {
  const single = run.ids.length === 1;
  if (run.problem) {
    const { kind, note } = run.problem;
    const message = t.problems[kind];
    const back = kind === "previous-overblown" && run.i > 0;
    return (
      <>
        <p class="step">{t.heard(nearestNote(note.hz).label)}</p>
        <p class="do" role="status">{typeof message === "function" ? message(Math.round(note.wobble)) : message}</p>
        <div class="actions">
          {back && <button type="button" data-do="back" onClick={act.back}>{t.goBack}</button>}
          <button type="button" data-do="retry" class={back ? "quiet" : ""} onClick={act.retry}>{t.retry}</button>
          <button type="button" data-do="keep" class="quiet" onClick={act.keep}>{t.keep}</button>
        </div>
      </>
    );
  }
  return (
    <>
      <p class="step">{single ? t.redo : t.noteOf(run.i + 1, run.ids.length, run.got)}</p>
      <p class="do" aria-live="polite">{instruction(step, run)}</p>
      <div class="hold"><i id="hold-fill" style={{ width: `${Math.round(now.progress * 100)}%` }} /></div>
      <p id="hold-text">{t.state[now.state]}</p>
      <div class="actions">
        {run.i > 0 && <button type="button" data-do="back" class="quiet" onClick={act.back}>{t.goBack}</button>}
        {!single && <button type="button" data-do="skip" class="quiet" onClick={act.skip}>{t.skip}</button>}
        <button type="button" data-do="stop" class="quiet" onClick={act.stop}>{t.stopTest}</button>
      </div>
    </>
  );
}

// ---------- result ----------

function word(off, wobble) {
  const r = rate(off);
  const w = r === "good" ? t.words.good : t.words[r + (off > 0 ? "Up" : "Down")];
  return wobble > SHAKY ? <>{w}<small class="shaky">{t.words.unsteady}</small></> : w;
}

function Bar({ off }) {
  const n = Math.round(off);
  const width = Math.abs(n) * 0.64; // 50 cents = 32 % of the cell, the rest is room for the number
  const side = off >= 0 ? "left" : "right";
  return (
    <div class="bar">
      <i class={`${n >= 0 ? "up" : "down"} ${rate(off)}`} style={{ width: `${width}%` }} />
      <b style={{ [side]: `calc(50% + ${width}%)` }}>{signed(off)}</b>
    </div>
  );
}

const Glyph = ({ step }) => (
  <span class="glyph" role="img" aria-label={holesOf(step)}>
    {["T", 1, 2, 3, 4, 5, 6, 7, 8].map((h) => <i class={`${step.open.includes(h) ? "" : "c"}${h === "T" ? " t" : ""}`} />)}
  </span>
);

function Table({ id, rows, stepOf, octave, act, setHovered, head }) {
  return (
    <table id={id}>
      <colgroup>
        <col style="width:20%" /><col class="wide" style="width:17%" /><col />
        <col style="width:16%" /><col class="wide" style="width:9%" /><col style="width:12%" />
      </colgroup>
      <thead><tr>
        <th>{t.heads.note}</th><th class="wide">{t.heads.holes}</th><th class="mid">{head}</th>
        <th>{t.heads.verdict}</th><th class="wide num-col">{t.heads.hz}</th><th />
      </tr></thead>
      <tbody>
        {[...rows].reverse().map((r) => (
          <tr data-id={r.id} onPointerEnter={() => setHovered(r.id)} onFocusIn={() => setHovered(r.id)} onClick={() => setHovered(r.id)}>
            <td><span class="big">{r.label}</span> <span class="sol">{r.solfege}</span></td>
            <td class="wide"><Glyph step={stepOf(r.id)} /></td>
            <td title={t.cellTitle(t.off(r.offStandard), Math.max(1, Math.round(r.wobble)))}><Bar off={r.off} /></td>
            <td>{word(r.off, r.wobble)}</td>
            <td class="wide num-col">{r.hz.toFixed(1)}</td>
            <td class="num-col">
              <button type="button" class="quiet again" aria-label={t.againLabel(r.label)}
                onClick={(e) => { e.stopPropagation(); act.again(octave, r.id); }}>{t.againShort}</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Report({ low, high, steps, stepOf, act, setHovered }) {
  const notes = steps.map((s, step) => ({ id: s.id, step, ...low[s.id] })).filter((n) => n.hz);
  const a = analyse(notes);
  const lowest = a.rows[0];
  const shaky = a.rows.filter((r) => r.wobble > SHAKY).length;
  const tooShaky = shaky >= 4;
  const off = a.rows.filter((r) => r.rating === "bad");
  const upper = HIGH_IDS.filter((id) => high[id] && low[id]).map((id) => {
    const n = nearestNote(high[id].hz);
    return { id, ...high[id], label: n.label, solfege: n.solfege, offStandard: n.off, off: centsBetween(high[id].hz, low[id].hz) - 1200 };
  });
  const upperBad = upper.filter((r) => rate(r.off) === "bad").length;
  return (
    <>
      <h3 id="verdict">{tooShaky ? t.shaky(shaky, a.rows.length) : t.verdict(a.slight, a.bad, a.rows.length)}</h3>
      {tooShaky && <p>{t.shakyWhy}</p>}
      <p id="key">
        {a.home
          ? <>{t.inKey}<b>{a.home.letter}</b>{t.keyFrom(a.home.solfege, holesOf(stepOf(a.home.id)))}</>
          : notes.length < steps.length ? t.keyMissing(lowest.label, lowest.solfege) : t.keyNone(lowest.label, lowest.solfege)}
      </p>
      <p id="overall">{t.overall(Math.round(a.shift))}</p>
      {off.length > 0 && !tooShaky && (
        <p>
          {t.adviceAgain(off.map((r) => r.label).join(", "))}{" "}
          {off.some((r) => r.off > 0) && t.adviceSharp}{" "}
          {off.some((r) => r.off < 0) && t.adviceFlat}
        </p>
      )}
      <Table id="low-table" rows={a.rows} octave="low" head={t.heads.off} {...{ stepOf, act, setHovered }} />
      {upper.length > 0 && (
        <>
          <h3 class="upper">{t.upperTitle(upperBad, upper.length)}</h3>
          <p>{t.upperWhy}</p>
          <Table id="high-table" rows={upper} octave="high" head={t.heads.offOctave} {...{ stepOf, act, setHovered }} />
        </>
      )}
    </>
  );
}

// ---------- live tuner ----------

function Live({ low, holesFor, onMatch }) {
  const [on, setOn] = useState(micIsOn());
  const [hz, setHz] = useState(null);
  const recent = useRef({ list: [], at: 0 });
  useEffect(() => watchMic((isOn) => {
    setOn(isOn);
    if (!isOn) setHz(null);
  }), []);
  useListen((r) => {
    const s = recent.current;
    if (r.hz === null) {
      if (s.list.length && r.t - s.at > 600) {
        s.list = [];
        setHz(null);
      }
      return;
    }
    s.at = r.t;
    s.list = [...s.list.slice(-6), r.hz];
    setHz(median(s.list));
  }, on);

  let match = null;
  if (hz !== null) {
    for (const [id, note] of Object.entries(low)) {
      const d = Math.abs(centsBetween(hz, note.hz));
      if (d < 45 && (!match || d < match.d)) match = { id, d };
    }
  }
  const id = match?.id ?? null;
  useEffect(() => onMatch(id), [id]);

  const last = useRef(null);
  if (hz !== null) last.current = { ...nearestNote(hz), hz };
  const n = last.current;
  return (
    <div id="live">
      <p class="note"><span id="t-note">{n?.label ?? "-"}</span> <span id="t-sol">{n?.solfege}</span></p>
      <div class="strip" aria-hidden="true">
        {hz !== null && <i class={rate(n.off)} style={{ left: `${50 + n.off}%` }} />}
      </div>
      <p id="t-text">{n && on ? `${t.off(n.off)}, ${n.hz.toFixed(1)} Hz` : on ? t.liveOn : t.liveOff}</p>
      <p id="t-match">{!Object.keys(low).length ? t.matchFirst : id ? t.matchNote(holesFor(id)) : ""}</p>
      <button id="mic" class="quiet" type="button" onClick={() => (on ? closeMic() : ensureMic())}>{on ? t.micOff : t.micOn}</button>
    </div>
  );
}
