// The course page, single lessons, the interactive theory pieces, and the practice list.
import ABCJS from "abcjs";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { UNITS, course as t, practice, widgets as w } from "../content/en.js";
import { EXERCISES, GROUPS, dailyPicks } from "../content/exercises.js";
import { play, startDrone, startPair } from "../lib/audio.js";
import { findNote, nameNote } from "../lib/shvi.js";
import { finishLesson, streak, today, useAppState } from "../lib/store.js";
import { NoteButtons, Stars, rich, setFluteAir, showFlute, useShvi } from "../ui.jsx";
import { Exercise, MatchShvi } from "./exercise.jsx";
import { songById } from "./song.jsx";

const LESSONS = UNITS.flatMap((u) => u.lessons);
// Which exercises fit the learner by now: from the lessons finished.
const levelOf = (lessons) => (lessons["high-notes"] ? 3 : lessons["going-down"] ? 2 : 1);

export function Course() {
  const { lessons, days, exercises } = useAppState();
  const shvi = useShvi();
  const next = LESSONS.find((l) => !lessons[l.id]);
  const started = Object.keys(lessons).length > 0;
  const inRow = streak(days);
  let number = 0;
  useEffect(() => showFlute({}), []);
  return (
    <>
      <header><h1>{t.title}</h1><p>{t.lead}</p></header>
      <section class="next">
        {next
          ? <a class="button" id="continue" href={`#/lesson/${next.id}`}>{started ? t.goOn : t.go}: {next.title}</a>
          : <p>{t.allDone}</p>}
        {inRow > 0 && <p class="soft">{t.streak(inRow)}</p>}
      </section>
      {started && (
        <section>
          <h2>{t.daily}</h2>
          <ul class="rows">
            {dailyPicks(today(), levelOf(lessons)).map((e) => (
              <li>
                <a class="name" href={`#/exercise/${e.id}`}>{rich(practice.names[e.id], shvi)}</a>
                <Stars n={exercises[e.id]?.stars ?? 0} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {UNITS.map((u) => (
        <section>
          <h2>{u.title}</h2>
          <ol class="rows lessons" start={number + 1}>
            {u.lessons.map((l) => {
              number++;
              return (
                <li class={lessons[l.id] ? "finished" : ""}>
                  <span class="count">{number}</span>
                  <a class="name" href={`#/lesson/${l.id}`}>{l.title}</a>
                  {lessons[l.id] && <span class="tick">{t.finished}</span>}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </>
  );
}

export function Lesson({ id }) {
  const lesson = LESSONS.find((l) => l.id === id);
  if (!lesson) throw new Error(`no lesson ${id}`);
  const { lessons } = useAppState();
  const shvi = useShvi();
  const next = LESSONS[LESSONS.indexOf(lesson) + 1];
  const facts = { flat7: !findNote(shvi, 11), major7: Boolean(findNote(shvi, 11)) };
  useEffect(() => showFlute({}), [id]);
  return (
    <article class="lesson" key={id}>
      <h1>{lesson.title}</h1>
      {lesson.blocks.filter((b) => !b.when || facts[b.when]).map((b) => <Block b={b} shvi={shvi} />)}
      <div class="actions end">
        {lessons[id]
          ? <>
              {next && <a class="button" href={`#/lesson/${next.id}`}>{t.nextLesson}: {next.title}</a>}
              <a class="button quiet" href="#/course">{t.toCourse}</a>
            </>
          : <button type="button" id="finish" onClick={() => finishLesson(id)}>{t.finish}</button>}
      </div>
    </article>
  );
}

const WIDGETS = { rhythm: Rhythm, beating: Beating, drone: Drone, staff: Staff, intervals: Intervals };

function Block({ b, shvi }) {
  if (b.text) return <p>{rich(b.text, shvi)}</p>;
  if (b.list) return <ul class="plain">{b.list.map((x) => <li>{rich(x, shvi)}</li>)}</ul>;
  if (b.notes) return <div class="try"><p class="soft">{t.tapNotes}</p><NoteButtons notes={b.notes} shvi={shvi} /></div>;
  if (b.exercise) return <Exercise id={b.exercise} compact />;
  if (b.match) return shvi.known ? null : <MatchShvi />;
  if (b.quiz) return <Question {...b.quiz} />;
  if (b.tuner) return <p><a class="button" href="#/tuner">{t.openTuner}</a></p>;
  if (b.song) return <SongLink id={b.song} />;
  if (b.widget) {
    const W = WIDGETS[b.widget];
    return <div class="try"><W shvi={shvi} /></div>;
  }
  throw new Error(`unknown block ${JSON.stringify(b)}`);
}

function SongLink({ id }) {
  const { songs } = useAppState();
  return (
    <p class="songlink">
      <a class="button quiet" href={`#/song/${id}`}>{t.openSong}: {songById(id).title}</a> <Stars n={songs[id]?.stars ?? 0} />
    </p>
  );
}

function Question({ q, options, answer, why }) {
  const [picked, setPicked] = useState(null);
  return (
    <div class="try question">
      <p><b>{q}</b></p>
      <div class="options">
        {options.map((o, i) => (
          <button type="button" class={`quiet ${picked === null ? "" : i === answer ? "right" : i === picked ? "wrong" : ""}`}
            onClick={() => setPicked(i)}>{o}</button>
        ))}
      </div>
      {picked !== null && <p role="status">{picked === answer ? t.right : t.wrong} {why}</p>}
    </div>
  );
}

// ---------- interactive theory ----------

function Rhythm({ shvi }) {
  const [at, setAt] = useState(null); // row being played
  const sound = useRef(null);
  useEffect(() => () => sound.current?.stop(), []);
  const beat = 0.75;
  const hear = (i) => {
    sound.current?.stop();
    const lens = w.rhythm.rows[i][1];
    let pos = 0;
    const notes = [...lens, ...lens].map((len) => {
      const n = { hz: findNote(shvi, 7).hz, at: pos * beat, dur: len * beat * 0.85 };
      pos += len;
      return n;
    });
    sound.current = play({ notes, clicks: Array.from({ length: pos }, (_, k) => ({ at: k * beat, strong: k % 4 === 0 })) });
    setAt(i);
    sound.current.done.then((ended) => ended && setAt(null));
  };
  return (
    <div class="rhythm">
      <p class="soft">{w.rhythm.hint}</p>
      {w.rhythm.rows.map(([label, lens], i) => (
        <button type="button" class={i === at ? "quiet row on" : "quiet row"} onClick={() => hear(i)}>
          <span>{label}</span>
          <span class="bars">{lens.map((l) => <i style={{ flex: l }} />)}</span>
        </button>
      ))}
    </div>
  );
}

function Beating({ shvi }) {
  const hz = findNote(shvi, 7).hz / 2;
  const [cents, setCents] = useState(30);
  const [on, setOn] = useState(false);
  const pair = useRef(null);
  useEffect(() => () => pair.current?.stop(), []);
  const toggle = () => {
    if (on) pair.current.stop();
    else pair.current = startPair(hz, cents);
    setOn(!on);
  };
  const move = (e) => {
    const v = Number(e.currentTarget.value);
    setCents(v);
    if (on) pair.current.detune(v);
  };
  const waves = hz * 2 ** (cents / 1200) - hz;
  return (
    <>
      <button type="button" class={on ? "quiet" : ""} onClick={toggle}>{on ? w.beating.off : w.beating.on}</button>
      <input type="range" min="0" max="50" value={cents} onInput={move} aria-label="cents" />
      <p>{cents === 0 ? w.beating.same : w.beating.apart(cents, waves.toFixed(1))}</p>
    </>
  );
}

function Drone({ shvi }) {
  const stop = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => () => stop.current?.(), []);
  const toggle = () => {
    if (on) stop.current();
    stop.current = on ? null : startDrone(findNote(shvi, 0).hz / 4);
    setOn(!on);
  };
  return (
    <>
      <button type="button" class={on ? "quiet" : ""} onClick={toggle}>{on ? w.drone.off : w.drone.on}</button>
      <NoteButtons notes={[0, 2, 4, 5, 7]} shvi={shvi} />
    </>
  );
}

function Intervals({ shvi }) {
  const sound = useRef(null);
  useEffect(() => () => sound.current?.stop(), []);
  const hear = (gap) => {
    sound.current?.stop();
    const from = findNote(shvi, 0).hz;
    sound.current = play({ notes: [from, from * 2 ** (gap / 12)].map((hz, k) => ({ hz, at: k * 0.7, dur: 0.65 })), delay: 0.05 });
  };
  return (
    <div class="notes">
      {Object.entries(w.intervals).map(([gap, name]) => (
        <button type="button" class="note-key" onClick={() => hear(Number(gap))}>
          {name}<small>{nameNote(shvi, 0).letter} - {nameNote(shvi, Number(gap)).letter}</small>
        </button>
      ))}
    </div>
  );
}

// A note as ABC text, written an octave lower than it sounds.
function abcOf(shvi, semi) {
  const { letter, octave } = nameNote(shvi, semi - 12);
  const mark = letter[1] === "#" ? "^" : letter[1] === "b" ? "_" : "";
  return octave >= 5 ? mark + letter[0].toLowerCase() + "'".repeat(octave - 5) : mark + letter[0] + ",".repeat(4 - octave);
}

function Staff({ shvi }) {
  const box = useRef();
  const notes = [0, 2, 4, 5, 7, 9, 10, 12].filter((s) => findNote(shvi, s));
  useEffect(() => {
    const abc = `X:1\nM:none\nL:1/4\nK:C\n${notes.map((s) => abcOf(shvi, s)).join(" ")} |]\nw:${notes.map((s) => nameNote(shvi, s).letter).join(" ")}`;
    ABCJS.renderAbc(box.current, abc, { responsive: "resize", staffwidth: 460 });
  }, [shvi]);
  return <><div class="sheet" ref={box} /><NoteButtons notes={notes} shvi={shvi} /></>;
}

// ---------- practice ----------

export function Practice() {
  const { exercises } = useAppState();
  const shvi = useShvi();
  const groups = useMemo(() => GROUPS.map((g) => [g, EXERCISES.filter((e) => e.group === g)]), []);
  useEffect(() => {
    showFlute({});
    setFluteAir(0);
  }, []);
  return (
    <>
      <header><h1>{practice.title}</h1><p>{practice.lead}</p></header>
      {groups.map(([g, list]) => (
        <section>
          <h2>{practice.groups[g]}</h2>
          <ul class="rows">
            {list.map((e) => (
              <li>
                <a class="name" href={`#/exercise/${e.id}`}>{rich(practice.names[e.id], shvi)}</a>
                <Stars n={exercises[e.id]?.stars ?? 0} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
