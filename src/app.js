import { PitchDetector } from "pitchy";
import {
  MAX_HZ, MIN_HZ, NoteCollector, analyse, centsBetween, checkStep, checkUpper, fingerings, median, nearestNote, rate,
} from "./core.js";
import { drawFlute, setAir } from "./flute.js";

const WINDOW = 4096;
const ENOUGH = 5; // notes needed before a result means anything
const UPPER_IDS = ["8", "7", "6", "5", "4"]; // the shvi reaches about an octave and a half

const $ = (id) => document.getElementById(id);
const phone = matchMedia("(max-width: 720px)");

let mic = null;
let thumbBelowHole1 = true;
let steps = fingerings(thumbBelowHole1);
let low = new Map(); // step id -> { hz, wobble }
let high = new Map();
let run = null; // { octave, ids, i, collector, problem, lastLabel }
let hovered = null; // step id under the pointer in the result table
let matched = null; // step id the live tuner recognised

const stepOf = (id) => steps.find((s) => s.id === id);
const signed = (cents) => {
  const n = Math.round(cents);
  return n > 0 ? `+${n}` : String(n);
};
const sharpFlat = (cents) => {
  const n = Math.round(cents);
  return n === 0 ? "exactly in tune" : `${Math.abs(n)} cents ${n > 0 ? "sharp" : "flat"}`;
};

function showAlert(text) {
  $("alert").textContent = text;
  $("alert").hidden = !text;
}
addEventListener("error", (e) => showAlert(`Something broke: ${e.message}. Reload the page to start over.`));
addEventListener("unhandledrejection", (e) => showAlert(`Something broke: ${e.reason?.message ?? e.reason}. Reload the page to start over.`));

// ---------- microphone ----------

const MIC_HELP = {
  NotAllowedError: "The microphone is blocked for this page. Allow it in the browser's site settings, then try again.",
  NotFoundError: "No microphone was found. Connect one, then try again.",
  NotReadableError: "Another app is using the microphone. Close it, then try again.",
};

async function openMic() {
  if (mic) return true;
  showAlert("");
  if (!navigator.mediaDevices?.getUserMedia) {
    showAlert("This browser gives the page no microphone. Open it over https in Chrome, Edge, Firefox or Safari.");
    return false;
  }
  const ctx = new AudioContext();
  let stream;
  try {
    // Voice processing would treat a steady flute note as background hum and remove it.
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (err) {
    console.error("getUserMedia failed", err);
    ctx.close();
    showAlert(MIC_HELP[err.name] ?? `The microphone did not start (${err.name}: ${err.message}).`);
    return false;
  }
  await ctx.resume();
  const analyser = new AnalyserNode(ctx, { fftSize: WINDOW });
  ctx.createMediaStreamSource(stream).connect(analyser);
  const detector = PitchDetector.forFloat32Array(WINDOW);
  detector.minVolumeAbsolute = 0.003;
  mic = { ctx, stream, analyser, detector, data: new Float32Array(WINDOW), recent: [], heardAt: 0 };
  stream.getAudioTracks()[0].addEventListener("ended", () => {
    closeMic();
    showAlert("The microphone was disconnected. Connect it, then start again.");
  });
  $("mic").textContent = "Turn off the microphone";
  $("t-text").textContent = "Listening. Play any note.";
  requestAnimationFrame(frame);
  return true;
}

function closeMic() {
  if (!mic) return;
  mic.stream.getTracks().forEach((t) => t.stop());
  mic.ctx.close();
  mic = null;
  run = null;
  $("mic").textContent = "Turn on the microphone";
  $("t-text").textContent = "The microphone is off.";
  showNote(null);
  renderStage();
}

function frame() {
  if (!mic) return;
  mic.analyser.getFloatTimeDomainData(mic.data);
  const [pitch, clarity] = mic.detector.findPitch(mic.data, mic.ctx.sampleRate);
  const hz = clarity >= 0.9 && pitch >= MIN_HZ && pitch <= MAX_HZ ? pitch : null;
  const now = performance.now();
  updateTuner(hz, now);
  if (run && !run.problem) updateRun(run.collector.push(now, hz));
  requestAnimationFrame(frame);
}

// ---------- live tuner ----------

function updateTuner(hz, now) {
  if (hz === null) {
    if (mic.recent.length && now - mic.heardAt > 600) {
      mic.recent = [];
      showNote(null);
    }
    return;
  }
  mic.heardAt = now;
  mic.recent = [...mic.recent.slice(-6), hz];
  showNote(median(mic.recent));
}

function showNote(hz) {
  const mark = $("t-mark");
  mark.hidden = hz === null;
  let match = null;
  if (hz !== null) {
    const n = nearestNote(hz);
    $("t-note").textContent = n.label;
    $("t-sol").textContent = n.solfege;
    $("t-text").textContent = `${sharpFlat(n.off)}, ${hz.toFixed(1)} Hz`;
    mark.style.left = `${50 + n.off}%`;
    mark.className = rate(n.off);
    for (const [id, note] of low) {
      const d = Math.abs(centsBetween(hz, note.hz));
      if (d < 45 && (!match || d < match.d)) match = { id, d };
    }
  }
  if ((match?.id ?? null) !== matched) {
    matched = match?.id ?? null;
    renderFlute();
  }
  $("t-match").textContent = !low.size
    ? "After the tuning test, the drawing also shows which holes a note belongs to."
    : matched ? `Your shvi plays this with ${holesText(stepOf(matched))}.` : "";
}

function holesText(step) {
  if (!step.open.length) return "every hole covered";
  const front = step.open.filter((h) => h !== "T");
  const parts = [];
  if (front.length) parts.push(`${front.length === 1 ? "hole" : "holes"} ${[...front].reverse().join(", ")}`);
  if (step.open.includes("T")) parts.push("the thumb hole");
  return `${parts.join(" and ")} open`;
}

// ---------- tuning test ----------

async function start(octave, ids) {
  if (!(await openMic())) return;
  run = { octave, ids, i: 0, collector: new NoteCollector(), problem: null, lastLabel: null };
  $("test").open = true;
  $("test").scrollIntoView();
  renderStage();
}

function updateRun(r) {
  if (r.state === "done") {
    const id = run.ids[run.i];
    const note = { hz: r.hz, wobble: r.wobble };
    const kind = problemWith(id, note.hz);
    if (kind) {
      run.problem = { kind, note };
      renderStage();
    } else accept(note);
    return;
  }
  $("hold-fill").style.width = `${Math.round(r.progress * 100)}%`;
  const text = { release: "Stop blowing for a moment.", listen: "Listening...", hold: "Hold it steady..." }[r.state];
  if ($("hold-text").textContent !== text) $("hold-text").textContent = text;
  setAir($("flute").firstElementChild, { ...fluteView(), progress: r.progress });
}

function problemWith(id, hz) {
  if (run.octave === "high") return checkUpper(low.get(id).hz, hz);
  const before = steps[steps.findIndex((s) => s.id === id) - 1];
  return before && low.has(before.id) ? checkStep(low.get(before.id).hz, hz) : null;
}

const PROBLEMS = {
  overblown: "That jumped up an octave. Blow more softly.",
  "previous-overblown": "That is far below the note before it, so the one before was probably blown too hard. Go back and play it softly.",
  "not-higher": "That is no higher than the note before it. Check that you lifted the right finger and that the others seal their holes.",
  "big-jump": "That jumped up more than expected. A finger above may not be sealing its hole.",
  "still-low": "That is still the low note. Blow harder until it jumps up an octave.",
  "too-high": "That went above the octave. Blow a little softer.",
};

function accept(note) {
  (run.octave === "high" ? high : low).set(run.ids[run.i], note);
  run.lastLabel = nearestNote(note.hz).label;
  next();
}

function next() {
  run.i++;
  run.problem = null;
  run.collector = new NoteCollector();
  if (run.i === run.ids.length) {
    run = null;
    renderStage();
    renderReport();
    $("result").open = true;
    $("result").scrollIntoView();
    return;
  }
  renderStage();
  renderReport();
}

function instruction(step, octave) {
  if (octave === "high") {
    return `Play with ${holesText(step)}, and blow harder so the note jumps up an octave.`;
  }
  if (step.lift === null) return "Cover all 8 front holes and the thumb hole. Blow gently.";
  if (step.lift === "T") return step.open.length === 9 ? "Lift your thumb too. Now everything is open." : "Also lift your thumb off the back hole.";
  if (step.lift === 8) return "Lift the finger from hole 8, the one closest to the open end.";
  return step.open.length === 9
    ? `Lift the finger from hole ${step.lift}. Now everything is open.`
    : `Also lift the finger from hole ${step.lift}.`;
}

function renderStage() {
  const stage = $("stage");
  renderFlute();

  if (run) {
    const step = stepOf(run.ids[run.i]);
    const single = run.ids.length === 1;
    if (run.problem) {
      const canGoBack = run.problem.kind === "previous-overblown" && run.i > 0;
      stage.innerHTML = `
        <p class="step">Heard ${nearestNote(run.problem.note.hz).label}</p>
        <p class="do" role="status">${PROBLEMS[run.problem.kind]}</p>
        <div class="actions">
          ${canGoBack ? '<button data-do="back">Go back one note</button>' : ""}
          <button data-do="retry" class="${canGoBack ? "quiet" : ""}">Try again</button>
          <button data-do="keep" class="quiet">Keep it anyway</button>
        </div>`;
      return;
    }
    const redo = single ? `Measuring ${low.has(step.id) ? "this note" : "one note"} again` : `Note ${run.i + 1} of ${run.ids.length}`;
    stage.innerHTML = `
      <p class="step">${redo}${run.lastLabel ? `. Got ${run.lastLabel}.` : ""}</p>
      <p class="do" aria-live="polite">${
        single && run.octave === "low" ? `Play with ${holesText(step)}.` : instruction(step, run.octave)
      }</p>
      <div class="hold"><i id="hold-fill"></i></div>
      <p id="hold-text">Listening...</p>
      <div class="actions">
        ${run.i > 0 ? '<button data-do="back" class="quiet">Back</button>' : ""}
        ${!single ? '<button data-do="skip" class="quiet">Skip this note</button>' : ""}
        <button data-do="stop" class="quiet">Stop the test</button>
      </div>`;
    return;
  }

  if (low.size >= ENOUGH) {
    const missing = UPPER_IDS.every((id) => low.has(id)) && UPPER_IDS.some((id) => !high.has(id));
    const left = steps.length - low.size;
    stage.innerHTML = `
      <p>${left ? `${low.size} of ${steps.length}` : `All ${steps.length}`} notes are measured.${missing ? " You can also check 5 notes of the upper octave, the ones you get by blowing harder." : ""}</p>
      <div class="actions">
        ${left ? `<button data-do="resume">Measure the missing ${left === 1 ? "note" : `${left} notes`}</button>` : ""}
        ${missing ? `<button data-do="upper" class="${left ? "quiet" : ""}">Test the upper octave</button>` : ""}
        <button data-do="clear" class="quiet">Clear and start over</button>
      </div>`;
    return;
  }

  if (low.size) {
    stage.innerHTML = `
      <p>The test stopped after ${low.size} of ${steps.length} notes.</p>
      <div class="actions">
        <button data-do="resume">Continue the test</button>
        <button data-do="clear" class="quiet">Clear and start over</button>
      </div>`;
    return;
  }

  stage.innerHTML = `
    <p>You play ${steps.length} notes, from all holes covered to all holes open. Hold each one steady for about 2 seconds, then stop blowing before the next. It takes about a minute.</p>
    <button data-do="start">Start the test</button>
    <fieldset>
      <legend>Where is the thumb hole on the back?</legend>
      <label><input type="radio" name="thumb" value="below" ${thumbBelowHole1 ? "checked" : ""}> Between holes 1 and 2</label>
      <label><input type="radio" name="thumb" value="above" ${thumbBelowHole1 ? "" : "checked"}> Above hole 1</label>
    </fieldset>`;
}

const ACTIONS = {
  start: () => start("low", steps.map((s) => s.id)),
  resume: () => start("low", steps.map((s) => s.id).filter((id) => !low.has(id))),
  upper: () => start("high", UPPER_IDS.filter((id) => !high.has(id))),
  retry() {
    run.problem = null;
    run.collector = new NoteCollector();
    renderStage();
  },
  keep: () => accept(run.problem.note),
  back() {
    run.i--;
    (run.octave === "high" ? high : low).delete(run.ids[run.i]);
    run.lastLabel = null;
    ACTIONS.retry();
    renderReport();
  },
  skip: () => next(),
  stop() {
    run = null;
    renderStage();
    renderReport();
  },
  clear() {
    low = new Map();
    high = new Map();
    hovered = null;
    renderStage();
    renderReport();
  },
};

// ---------- result ----------

const WORDS = { good: "in tune", slight: "slightly ", bad: "" };
const verdictWord = (off) => {
  const r = rate(off);
  return r === "good" ? WORDS.good : `${WORDS[r]}${off > 0 ? "sharp" : "flat"}`;
};

function bar(off) {
  const n = Math.round(off);
  const width = Math.abs(n) * 0.64; // 50 cents = 32 % of the cell, the rest is room for the number
  const side = off >= 0 ? "left" : "right";
  return `<div class="bar"><i class="${n >= 0 ? "up" : "down"} ${rate(off)}" style="width:${width}%"></i>
    <b style="${side}:calc(50% + ${width}%)">${signed(off)}</b></div>`;
}

function glyph(step) {
  const cell = (h) => `<i class="${step.open.includes(h) ? "" : "c"}${h === "T" ? " t" : ""}"></i>`;
  return `<span class="glyph" role="img" aria-label="${holesText(step)}">${["T", 1, 2, 3, 4, 5, 6, 7, 8].map(cell).join("")}</span>`;
}

function headline({ slight, bad, rows }) {
  if (bad === 0 && slight <= 2) return "Your shvi is well in tune with itself";
  if (bad === 0) return "Your shvi is mostly in tune with itself";
  if (bad <= 2) return `Your shvi is mostly in tune, with ${bad} ${bad === 1 ? "note" : "notes"} off`;
  return `Your shvi is out of tune: ${bad} of ${rows.length} notes are off`;
}

function overall(shift) {
  const n = Math.round(shift);
  if (Math.abs(n) <= 10) return `As a whole it sits at standard pitch (${signed(shift)} cents), so it will match a piano or a tuned guitar.`;
  const dir = n > 0 ? "sharp" : "flat";
  const fix = n > 0 ? "Blowing softer lowers it." : "Warming it up and blowing a little harder raises it.";
  return `As a whole it is ${Math.abs(n)} cents ${dir} of standard pitch${Math.abs(n) > 20 ? ", which you will hear next to a piano" : ""}. ${fix}`;
}

function advice(rows) {
  const off = rows.filter((r) => r.rating === "bad");
  if (!off.length) return "";
  const names = off.map((r) => r.label).join(", ");
  const parts = [`Measure ${names} again first, since a leaking finger or uneven breath looks the same as a bad hole.`];
  if (off.some((r) => r.off > 0)) parts.push("If a note stays sharp, a bit of tape over part of its hole lowers it.");
  if (off.some((r) => r.off < 0)) parts.push("If a note stays flat, its hole would have to be made larger, which is a job for a maker.");
  return `<p>${parts.join(" ")}</p>`;
}

function renderReport() {
  const box = $("report");
  const notes = steps.map((s, step) => ({ id: s.id, step, ...low.get(s.id) })).filter((n) => n.hz);
  const testing = run && run.octave === "low" && run.ids.length > 1;
  if (testing || notes.length < ENOUGH) {
    box.innerHTML = notes.length
      ? `<p>${notes.length} of ${steps.length} notes measured. ${
          testing ? "The result appears when the test ends or you stop it." : `A result needs at least ${ENOUGH}.`
        }</p>`
      : "<p>Nothing measured yet. Run the tuning test and the result appears here.</p>";
    return;
  }
  const a = analyse(notes);
  const key = a.home
    ? `It is a shvi in <b>${a.home.letter}</b> (${a.home.solfege}). A major scale starts from the note with ${holesText(stepOf(a.home.id))}.`
    : notes.length < steps.length
    ? `Too many notes are missing to tell the key. The lowest one measured is <b>${a.rows[0].label}</b> (${a.rows[0].solfege}).`
    : `No clear key: the notes do not follow a major scale from any of the low notes. The lowest note is <b>${a.rows[0].label}</b> (${a.rows[0].solfege}).`;

  const rows = [...a.rows].reverse().map((r) => `
    <tr data-id="${r.id}">
      <td><span class="big">${r.label}</span> <span class="sol">${r.solfege}</span></td>
      <td class="wide">${glyph(stepOf(r.id))}</td>
      <td title="${sharpFlat(r.offStandard)} against A = 440 Hz, held within ${Math.max(1, Math.round(r.wobble))} cents">${bar(r.off)}</td>
      <td>${verdictWord(r.off)}</td>
      <td class="wide num-col">${r.hz.toFixed(1)}</td>
      <td class="num-col"><button class="quiet again" data-again="${r.id}" data-octave="low" aria-label="Measure ${r.label} again">Again</button></td>
    </tr>`).join("");

  box.innerHTML = `
    <h3 id="verdict">${headline(a)}</h3>
    <p id="key">${key}</p>
    <p id="overall">${overall(a.shift)}</p>
    ${advice(a.rows)}
    <table id="low-table">
      <colgroup><col style="width:20%"><col class="wide" style="width:17%"><col><col style="width:16%"><col class="wide" style="width:9%"><col style="width:12%"></colgroup>
      <thead><tr><th>Note</th><th class="wide">T and 1 to 8</th><th class="mid">Cents off, flat to sharp</th><th>Verdict</th><th class="wide num-col">Hz</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    ${renderUpper()}`;
}

function renderUpper() {
  const ids = UPPER_IDS.filter((id) => high.has(id));
  if (!ids.length) return "";
  const rows = ids.map((id) => ({ id, ...high.get(id), off: centsBetween(high.get(id).hz, low.get(id).hz) - 1200 }));
  const bad = rows.filter((r) => rate(r.off) === "bad").length;
  const body = [...rows].reverse().map((r) => {
    const n = nearestNote(r.hz);
    return `
    <tr data-id="${r.id}">
      <td><span class="big">${n.label}</span> <span class="sol">${n.solfege}</span></td>
      <td class="wide">${glyph(stepOf(r.id))}</td>
      <td>${bar(r.off)}</td>
      <td>${verdictWord(r.off)}</td>
      <td class="wide num-col">${r.hz.toFixed(1)}</td>
      <td class="num-col"><button class="quiet again" data-again="${r.id}" data-octave="high" aria-label="Measure ${n.label} again">Again</button></td>
    </tr>`;
  }).join("");
  return `
    <h3 class="upper">Upper octave: ${bad ? `${bad} of ${rows.length} notes off` : "it matches the lower one"}</h3>
    <p>Each note is compared with the same fingering one octave lower. A little sharp is normal, since you blow harder.</p>
    <table id="high-table">
      <colgroup><col style="width:20%"><col class="wide" style="width:17%"><col><col style="width:16%"><col class="wide" style="width:9%"><col style="width:12%"></colgroup>
      <thead><tr><th>Note</th><th class="wide">T and 1 to 8</th><th class="mid">Cents off a pure octave</th><th>Verdict</th><th class="wide num-col">Hz</th><th></th></tr></thead>
      <tbody>${body}</tbody>
    </table>`;
}

// ---------- the drawing ----------

function fluteView() {
  const id = run ? run.ids[run.i] : hovered ?? matched;
  const step = id ? stepOf(id) : steps[0];
  return {
    open: step.open,
    lift: run && run.octave === "low" && run.ids.length > 1 ? step.lift : null,
    thumbBelowHole1,
    horizontal: phone.matches,
    progress: !run && id ? 1 : 0,
  };
}

function renderFlute() {
  const view = fluteView();
  $("flute").innerHTML = drawFlute(view);
  setAir($("flute").firstElementChild, view);
}

// ---------- wiring ----------

document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b?.dataset.do) ACTIONS[b.dataset.do]();
  if (b?.dataset.again) start(b.dataset.octave, [b.dataset.again]);
});
$("mic").addEventListener("click", () => (mic ? closeMic() : openMic()));
$("stage").addEventListener("change", (e) => {
  if (e.target.name !== "thumb") return;
  thumbBelowHole1 = e.target.value === "below";
  steps = fingerings(thumbBelowHole1);
  renderFlute();
});

const hover = (e) => {
  const id = e.target.closest?.("tr[data-id]")?.dataset.id ?? null;
  if (id !== hovered) {
    hovered = id;
    if (!run) renderFlute();
  }
};
for (const type of ["pointerover", "pointerleave", "focusin", "click"]) $("report").addEventListener(type, hover);
phone.addEventListener("change", renderFlute);

const links = [...document.querySelectorAll("nav a")];
for (const a of links) a.addEventListener("click", () => ($(a.hash.slice(1)).open = true));
const seen = new Set();
const spy = new IntersectionObserver((entries) => {
  for (const e of entries) seen[e.isIntersecting ? "add" : "delete"](e.target.id);
  const first = links.find((a) => seen.has(a.hash.slice(1)));
  for (const a of links) a.classList.toggle("here", a === first);
}, { rootMargin: "-15% 0px -45% 0px" });
for (const a of links) spy.observe($(a.hash.slice(1)));

renderStage();
renderReport();
showNote(null);
