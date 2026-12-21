import { render } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { myShvi as m, practice, ui } from "./content/en.js";
import { EXERCISES } from "./content/exercises.js";
import { closeMic, micIsOn, watchMic } from "./lib/audio.js";
import { nameNote } from "./lib/shvi.js";
import { exportState, importState, resetState, today, useAppState } from "./lib/store.js";
import { Course, Lesson, Practice } from "./screens/course.jsx";
import { Exercise } from "./screens/exercise.jsx";
import { SongList, SongPlayer } from "./screens/song.jsx";
import { Tuner } from "./screens/tuner.jsx";
import { Alert, Flute, NoteButtons, plain, showAlert, useShvi } from "./ui.jsx";

addEventListener("error", (e) => showAlert(ui.broke(e.message)));
addEventListener("unhandledrejection", (e) => showAlert(ui.broke(e.reason?.message ?? e.reason)));

const TABS = { course: ["course", "lesson"], practice: ["practice", "exercise"], songs: ["songs", "song"], tuner: ["tuner"], shvi: ["shvi"] };

function ExercisePage({ id }) {
  const shvi = useShvi();
  const list = EXERCISES;
  const next = list[list.findIndex((e) => e.id === id) + 1];
  return (
    <>
      <p class="crumb"><a href="#/practice">{practice.title}</a></p>
      <Exercise id={id} key={id} />
      {next && <p class="soft"><a href={`#/exercise/${next.id}`}>{ui.next}: {plain(practice.names[next.id], shvi)}</a></p>}
    </>
  );
}

function MyShvi() {
  const { profile, matchHz } = useAppState();
  const shvi = useShvi();
  const file = useRef();
  const [message, setMessage] = useState("");
  const [asking, setAsking] = useState(false);
  const home = nameNote(shvi, 0);
  const semis = [...new Set(shvi.notes.map((n) => n.semi))].sort((a, b) => a - b);

  const save = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([exportState()], { type: "application/json" }));
    a.download = `shvi-progress-${today()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const load = async (e) => {
    const input = e.currentTarget;
    const f = input.files[0];
    if (!f) return;
    try {
      importState(await f.text());
      setMessage(m.loaded);
    } catch (err) {
      console.error("import failed", err);
      setMessage(m.bad(err.message));
    }
    input.value = ""; // else opening the same file again does nothing
  };
  return (
    <>
      <header><h1>{m.title}</h1></header>
      <p>
        {(profile || matchHz) && <b>{m.key(home.letter, home.solfege)} </b>}
        {profile ? m.tested(profile.testedAt) : matchHz ? m.matched : m.unknown}
      </p>
      {!profile && <p><a class="button" href="#/tuner">{m.toTest}</a></p>}
      <h2>{m.notes}</h2>
      <NoteButtons notes={semis} shvi={shvi} />
      <h2>{m.progress}</h2>
      <p>{m.local}</p>
      <div class="actions">
        <button type="button" onClick={save}>{m.save}</button>
        <button type="button" class="quiet" onClick={() => file.current.click()}>{m.load}</button>
        <input ref={file} id="import" type="file" accept="application/json" hidden onChange={load} />
        {!asking && <button type="button" class="quiet" onClick={() => setAsking(true)}>{m.forget}</button>}
      </div>
      {asking && (
        <div class="ask" role="alertdialog" aria-label={m.sure}>
          <p>{m.sure}</p>
          <div class="actions">
            <button type="button" class="danger" onClick={() => { resetState(); setAsking(false); }}>{m.yes}</button>
            <button type="button" class="quiet" onClick={() => setAsking(false)}>{m.no}</button>
          </div>
        </div>
      )}
      <p role="status">{message}</p>
    </>
  );
}

const SCREENS = {
  course: Course, lesson: Lesson, practice: Practice, exercise: ExercisePage,
  songs: SongList, song: SongPlayer, tuner: Tuner, shvi: MyShvi,
};

const read = () => {
  const [, screen = "course", id] = location.hash.split("/");
  return SCREENS[screen] ? { screen, id } : { screen: "course" };
};

function MicLight() {
  const [on, setOn] = useState(micIsOn());
  useEffect(() => watchMic((isOn, error) => {
    setOn(isOn);
    if (error) showAlert(ui.mic[error.kind]);
  }), []);
  return on ? <p class="miclight"><i />{ui.micOn} <button type="button" class="link" onClick={closeMic}>{ui.micOff}</button></p> : null;
}

function App() {
  const [route, setRoute] = useState(read());
  const shvi = useShvi();
  useEffect(() => {
    const go = () => {
      setRoute(read());
      showAlert("");
      scrollTo(0, 0);
    };
    addEventListener("hashchange", go);
    return () => removeEventListener("hashchange", go);
  }, []);
  const Screen = SCREENS[route.screen];
  return (
    <div class="page">
      <nav aria-label={ui.app}>
        <p class="brand">{ui.app}</p>
        {Object.entries(TABS).map(([tab, screens]) => (
          <a href={`#/${tab}`} class={screens.includes(route.screen) ? "here" : ""} aria-current={screens.includes(route.screen) ? "page" : undefined}>{ui.nav[tab]}</a>
        ))}
        <MicLight />
      </nav>
      <Flute thumbBelowHole1={shvi.thumbBelowHole1} />
      <main>
        <Alert />
        <Screen key={`${route.screen}/${route.id}`} id={route.id} />
      </main>
    </div>
  );
}

render(<App />, document.getElementById("app"));
