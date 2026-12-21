// Runs the built page in the installed Chrome with generated audio as the microphone.
// Run: npm run build && npm run test:page (~1 min, the scenarios run side by side)
// One scenario only: npm run test:page -- song
// Screenshots go to tests/output/.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { UNITS } from "../src/content/en.js";
import { EXERCISES } from "../src/content/exercises.js";
import { SONGS } from "../src/content/songs.js";
import { FAKE_SHVI, hzOf, render, toWav } from "./synth.mjs";

const out = fileURLToPath(new URL("output/", import.meta.url));
mkdirSync(out, { recursive: true });
const html = readFileSync(new URL("../docs/index.html", import.meta.url));
const server = createServer((_, res) => res.writeHead(200, { "content-type": "text/html" }).end(html));
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${server.address().port}/`;

const low = FAKE_SHVI.notes.map((n) => ({ hz: hzOf(n.semitone, FAKE_SHVI.shift + n.off), seconds: 2.0, gap: 0.5 }));
const lowHz = Object.fromEntries(FAKE_SHVI.notes.map((n, i) => [n.id, low[i].hz]));
const upperIds = ["8", "7", "6", "5", "4"];

// A learner whose C shvi is 30 cents sharp. The first note tells the app so.
const SHARP = 30;
const note = (semi, seconds, gap) => ({ hz: hzOf(72 + semi, SHARP), seconds, gap });
const matchShvi = async (page) => {
  await page.click("#match button");
  await page.waitForSelector("#match", { state: "detached", timeout: 15000 });
};

// Runs in the page before the app. notes: played 1 s after the microphone opens.
// onBeat: { notes, delay } played that long after the first click of the metronome.
function inPageFlute({ notes = [], onBeat = null, matchHz = null }) {
  if (matchHz && !localStorage.getItem("shvi-app")) {
    localStorage.setItem("shvi-app", JSON.stringify({ version: 1, lessons: {}, exercises: {}, songs: {}, days: [], matchHz }));
  }
  const start = OscillatorNode.prototype.start;
  let mic = null; // stands in for the microphone, in the app's own audio engine
  const playNotes = (list, from) => {
    const ctx = mic.context;
    let at = from;
    for (const n of list) {
      for (const [k, level] of [[1, 0.3], [2, 0.09], [3, 0.03]]) {
        const osc = new OscillatorNode(ctx, { frequency: n.hz * k });
        const gain = new GainNode(ctx, { gain: 0 });
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(level, at + 0.03);
        gain.gain.setValueAtTime(level, at + n.seconds - 0.03);
        gain.gain.linearRampToValueAtTime(0, at + n.seconds);
        osc.connect(gain).connect(mic);
        start.call(osc, at);
        osc.stop(at + n.seconds);
      }
      at += n.seconds + n.gap;
    }
  };
  navigator.mediaDevices.getUserMedia = async () => new AudioContext().createMediaStreamDestination().stream;
  AudioContext.prototype.createMediaStreamSource = function () {
    mic = new GainNode(this);
    playNotes(notes, this.currentTime + 1);
    return mic;
  };
  let waiting = onBeat;
  OscillatorNode.prototype.start = function (when = 0) {
    if (waiting && this.type === "square") {
      playNotes(waiting.notes, when + waiting.delay);
      waiting = null;
    }
    return start.call(this, when);
  };
}
const starsOf = (page) => page.$$eval(".result .stars i.on", (x) => x.length);

const began = Date.now();
const lap = (what) => console.log(`${((Date.now() - began) / 1000).toFixed(1).padStart(5)} s  ${what}`);

// One scenario plays a sound file through Chrome's real microphone path. The others share
// one browser and get a flute inside the page: less memory, and exact timing.
let shared = null;
async function open(name, { audio, flute, viewport, path = "#/tuner", script }) {
  let browser, context;
  if (audio) {
    const wav = `${out}${name}.wav`;
    writeFileSync(wav, toWav(audio));
    browser = await chromium.launch({
      channel: "chrome",
      args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-audio-capture=${wav}%noloop`],
    });
    context = await browser.newContext({ viewport });
  } else {
    shared ??= chromium.launch({ channel: "chrome", args: ["--autoplay-policy=no-user-gesture-required"] });
    context = await (await shared).newContext({ viewport, acceptDownloads: true });
  }
  const page = await context.newPage();
  if (flute) await page.addInitScript(inPageFlute, flute);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.url().split("#")[0] !== url && !/^(data|blob):/.test(r.url())) errors.push(`outside request: ${r.url()}`);
  });
  if (script) await page.addInitScript(script);
  await page.goto(url + path);
  const shot = (label, fullPage = false) => page.screenshot({ path: `${out}${name}_${label}.png`, fullPage });
  return { browser: { close: () => (browser ?? context).close() }, page, errors, shot };
}

const readTable = (page, id) =>
  page.$$eval(`#${id} tbody tr`, (trs) =>
    Object.fromEntries(trs.map((tr) => [tr.dataset.id, {
      note: tr.querySelector(".big").textContent,
      off: Number(tr.querySelector(".bar b").textContent),
      verdict: tr.children[3].firstChild.textContent,
    }])));

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: page says ${a}, truth is ${b}`);

const scenarios = {
  async "full test on a laptop"() {
    const upper = upperIds.map((id) => ({
      hz: lowHz[id] * 2 ** (1 + FAKE_SHVI.upper[id] / 1200), seconds: 2.0, gap: 0.5,
    }));
    const lastLow = { ...low.at(-1), gap: 3 };
    const audio = render([...low.slice(0, -1), lastLow, ...upper], { lead: 1 });
    const { browser, page, errors, shot } = await open("laptop", { audio, viewport: { width: 1280, height: 860 } });
    await shot("1_start");
    await page.click('[data-do="start"]');
    await page.waitForFunction(() => document.querySelector(".step")?.textContent.startsWith("Note 5"), null, { timeout: 25000 });
    await page.waitForFunction(() => parseFloat(document.querySelector("#hold-fill")?.style.width) > 40, null, { timeout: 5000 });
    await shot("2_playing");
    await page.waitForSelector("#verdict", { timeout: 30000 });
    lap("laptop: lower octave measured");
    await page.click('[data-do="upper"]');

    const t = await readTable(page, "low-table");
    for (const n of FAKE_SHVI.notes) near(t[n.id].off, n.off, 3, `hole ${n.id}`);
    assert.equal(t["8"].note, "D5");
    assert.equal(t["5"].verdict, "sharp");
    assert.equal(t["3"].verdict, "slightly flat");
    assert.equal(t["6"].verdict, "in tune");
    assert.match(await page.textContent("#key"), /shvi in D \(re\)/);
    assert.match(await page.textContent("#overall"), /1[2-6] cents flat/);

    await page.waitForSelector("#high-table", { timeout: 30000 });
    await page.waitForFunction(() => document.querySelectorAll("#high-table tbody tr").length === 5, null, { timeout: 30000 });
    lap("laptop: upper octave measured");
    const h = await readTable(page, "high-table");
    for (const id of upperIds) near(h[id].off, FAKE_SHVI.upper[id], 3, `upper octave, hole ${id}`);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("shvi-app")).profile);
    assert.deepEqual([Object.keys(saved.low).length, Object.keys(saved.high).length], [10, 5]);
    await page.hover('#low-table tr[data-id="5"]');
    assert.match(await page.getAttribute("#flute svg", "aria-label"), /covered: 1, 2, 3, 4\./);
    await shot("3_result");
    await shot("4_whole_page", true);
    lap("laptop: done");
    assert.deepEqual(errors, []);
    await browser.close();
  },

  async "a mistake on a phone"() {
    const over = { hz: lowHz["8"] * 2, seconds: 2.0, gap: 2 };
    const flute = { notes: [low[0], over, low[1], low[2]] };
    const { browser, page, errors, shot } = await open("phone", { flute, viewport: { width: 390, height: 844 } });
    await shot("1_start");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 0, `page is ${overflow} px too wide for a phone`);
    await page.click('[data-do="start"]');
    await page.waitForSelector('[data-do="retry"]', { timeout: 20000 });
    assert.match(await page.textContent(".do"), /jumped up an octave/);
    await shot("2_problem");
    await page.click('[data-do="retry"]');
    await page.waitForFunction(() => document.querySelector(".step")?.textContent.startsWith("Note 3"), null, { timeout: 15000 });
    assert.match(await page.textContent(".step"), /Got D5/);
    await page.waitForFunction(() => document.querySelector("#t-note").textContent === "E5", null, { timeout: 10000 });
    await shot("3_playing");
    await page.click('[data-do="stop"]');
    assert.match(await page.textContent("#stage"), /stopped after [23] of 10/);
    lap("phone: done");
    assert.deepEqual(errors, []);
    await browser.close();
  },

  async "skipping a note and stopping early"() {
    const flute = { notes: [...low.slice(0, 3), { ...low[3], gap: 1.5 }, low[5], low[6]] };
    const { browser, page, errors, shot } = await open("partial", { flute, viewport: { width: 1280, height: 860 } });
    const waitForNote = (n) =>
      page.waitForFunction((n) => document.querySelector(".step")?.textContent.startsWith(`Note ${n} `), n, { timeout: 20000 });
    await page.click('[data-do="start"]');
    await waitForNote(5);
    await page.click('[data-do="skip"]');
    await waitForNote(8);
    assert.match(await page.textContent("#report"), /^6 of 10 notes measured/);
    await page.click('[data-do="stop"]');
    assert.match(await page.textContent("#stage"), /6 of 10 notes are measured/);
    assert.match(await page.textContent("#key"), /shvi in D \(re\)/);
    const t = await readTable(page, "low-table");
    assert.deepEqual(Object.keys(t).sort(), ["3", "4", "6", "7", "8", "all"]);
    near(t["3"].off, -15, 3, "hole 3");
    await shot("1_result");
    lap("partial: done");
    assert.deepEqual(errors, []);
    await browser.close();
  },

  async "exercises: first note, long note, scale"() {
    const scale = [9, 7, 5, 7, 9, 7, 5, 7, 9].map((n) => note(n, 0.5, 0.06));
    const flute = { notes: [note(9, 2.1, 1.6), note(9, 4.8, 2), ...scale] };
    const { browser, page, errors, shot } = await open("exercise", { flute, viewport: { width: 1280, height: 860 }, path: "#/exercise/long-first" });
    await matchShvi(page);
    await page.click('[data-do="start"]');
    await page.waitForTimeout(3600);
    await shot("1_long");
    await page.waitForSelector(".result", { timeout: 15000 });
    assert.equal(await starsOf(page), 3);
    await page.evaluate(() => (location.hash = "#/exercise/scale-three"));
    await page.click('[data-exercise="scale-three"] [data-do="start"]');
    await page.waitForSelector(".result", { timeout: 20000 });
    assert.match(await page.textContent(".result"), /No wrong notes/);
    assert.equal(await starsOf(page), 3);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("shvi-app")));
    assert.ok(Math.abs(1200 * Math.log2(saved.matchHz / hzOf(81, SHARP))) < 3);
    assert.deepEqual(Object.keys(saved.exercises), ["long-first", "scale-three"]);
    assert.equal(saved.days.length, 1);
    lap("exercises: done");
    assert.deepEqual(errors, []);
    await browser.close();
  },

  async "tonguing on the beat"() {
    // 16 notes, one per second, 100 ms behind the clicks. Number 6 comes another 120 ms late.
    const beats = Array.from({ length: 16 }, () => note(7, 0.7, 0.3));
    beats[4] = note(7, 0.7, 0.42);
    beats[5] = note(7, 0.7, 0.18);
    const { browser, page, errors, shot } = await open("beat", { viewport: { width: 1280, height: 860 }, path: "#/exercise/beat-60", flute: { matchHz: hzOf(81, SHARP), onBeat: { notes: beats, delay: 4.1 } } });
    await page.click('[data-do="start"]');
    await page.waitForSelector(".result", { timeout: 35000 });
    const text = `${await page.textContent(".result > p")} (delay ${await page.getAttribute(".beats", "data-lag")} ms)`;
    lap(`beat: ${text}`);
    await shot("1_result");
    lap(`beat: ${await page.$$eval(".beats .col b", (x) => x.map((b) => b.textContent).join(" "))}`);
    assert.doesNotMatch(text, /missed/, text);
    assert.ok((await starsOf(page)) >= 2, text);
    const cols = await page.$$eval(".beats .col b", (x) => x.map((b) => Number(b.textContent)));
    assert.equal(cols.length, 16);
    assert.ok(cols[5] > 80 && cols[5] < 160, `the late note shows ${cols[5]} ms`);
    await shot("1_result");
    assert.deepEqual(errors, []);
    await browser.close();
  },

  async "song that waits"() {
    const buns = [4, 2, 0, 4, 2, 0, 0, 0, 0, 0, 2, 2, 2, 2, 4, 2, 0];
    const flute = { notes: [note(9, 2, 1.8), ...buns.map((n) => note(n, 0.36, 0.06))] };
    const { browser, page, errors, shot } = await open("wait", { flute, viewport: { width: 390, height: 844 }, path: "#/song/hot-cross-buns" });
    await matchShvi(page);
    await page.click('[data-mode="wait"]');
    await page.click('[data-do="start"]');
    await page.waitForFunction(() => document.querySelectorAll(".block.ok").length >= 6, null, { timeout: 15000 });
    await shot("1_playing");
    await page.waitForSelector(".result", { timeout: 20000 });
    assert.match(await page.textContent(".result"), /without a wrong note/);
    lap("song that waits: done");
    assert.deepEqual(errors, []);
    await browser.close();
  },

  async "song in tempo"() {
    const buns = [4, 2, 0, 4, 2, 0, 0, 0, 0, 0, 2, 2, 2, 2, 4, 2, 0];
    const lens = [1, 1, 2, 1, 1, 2, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1, 1, 2];
    const beat = 60 / 84;
    // the third note is wrong
    const tempo = buns.map((n, i) => note(i === 2 ? 5 : n, lens[i] * beat - 0.06, 0.06));
    const { browser, page, errors, shot } = await open("song", { viewport: { width: 1280, height: 860 }, path: "#/song/hot-cross-buns", flute: { matchHz: hzOf(81, SHARP), onBeat: { notes: tempo, delay: 0.1 + 4 * beat } } });
    await page.click('[data-mode="tempo"]');
    await page.selectOption("select", "1");
    await page.click('[data-do="start"]');
    await page.waitForTimeout(8000);
    await shot("1_tempo");
    await page.waitForSelector(".result", { timeout: 25000 });
    assert.match(await page.textContent(".result"), /16 of 17 notes were right/);
    assert.equal(await page.$$eval(".block.miss", (x) => x.length), 1);
    await page.check("input[type=checkbox]");
    await page.waitForSelector(".sheet svg");
    await shot("2_result", true);
    lap("song: done");
    assert.deepEqual(errors, []);
    await browser.close();
  },

  async "echo: hear it, play it"() {
    // With this random number every phrase is 7 then 9. Round 2 is answered wrong once.
    const answer = (a, b) => [note(a, 0.45, 0.05), note(b, 0.45, 2.75)];
    const flute = { notes: [note(9, 2, 3.2), ...answer(7, 9), note(5, 0.45, 3.2), ...answer(7, 9), ...answer(7, 9), ...answer(7, 9), ...answer(7, 9)] };
    const { browser, page, errors, shot } = await open("echo", { flute, viewport: { width: 1280, height: 860 }, path: "#/exercise/echo-two", script: "Math.random = () => 0.5" });
    await matchShvi(page);
    await page.click('[data-do="start"]');
    await page.waitForFunction(() => document.querySelector(".hint")?.textContent.startsWith("Not quite"), null, { timeout: 20000 });
    await shot("1_wrong");
    await page.waitForSelector(".result", { timeout: 35000 });
    assert.match(await page.textContent(".result"), /4 of 5 right/);
    lap("echo: done");
    assert.deepEqual(errors, []);
    await browser.close();
  },

  async "every page on laptop and phone"() {
    const { browser, page, errors, shot } = await open("pages", { viewport: { width: 1280, height: 860 }, path: "" });
    const lessons = UNITS.flatMap((u) => u.lessons.map((l) => `lesson/${l.id}`));
    const routes = ["course", ...lessons, "practice", ...EXERCISES.map((e) => `exercise/${e.id}`), "songs", ...SONGS.map((x) => `song/${x.id}`), "tuner", "shvi"];
    await shot("course_new");
    await page.click("#continue");
    await page.waitForSelector(".lesson");
    await page.click("#finish");
    await page.click("text=All lessons");
    await page.waitForSelector("text=Today's practice");
    assert.match(await page.textContent("#continue"), /Continue: Your first note/);
    await page.evaluate(() => {
      const x = JSON.parse(localStorage.getItem("shvi-app"));
      localStorage.setItem("shvi-app", JSON.stringify({ ...x, matchHz: 895 }));
    });
    await page.reload();
    for (const [size, viewport] of [["laptop", { width: 1280, height: 860 }], ["phone", { width: 390, height: 844 }]]) {
      await page.setViewportSize(viewport);
      for (const r of routes) {
        await page.evaluate((h) => (location.hash = h), `#/${r}`);
        await page.waitForFunction(() => document.querySelector("main h1, main h3"), null, { timeout: 5000 });
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.ok(wide <= 0, `${r} is ${wide} px too wide on a ${size}`);
        const raw = await page.evaluate(() => document.querySelector("main").innerText.match(/\[\d+\]|undefined|NaN|\[object/)?.[0]);
        assert.equal(raw, undefined, `${r} shows ${raw}`);
        if (["course", "lesson/three-notes", "lesson/staff", "lesson/beat", "practice", "songs", "song/karsi-bar", "shvi"].includes(r)) await shot(`${size}_${r.replace("/", "_")}`, true);
      }
    }
    // a quiz without a microphone
    await page.evaluate(() => (location.hash = "#/exercise/hear-distance"));
    await page.click('[data-exercise="hear-distance"] [data-do="start"]');
    for (let i = 0; i < 8; i++) {
      await page.click('.options [data-right="1"]');
      await page.click('[data-do="next"]');
    }
    assert.match(await page.textContent(".result"), /8 of 8 right/);
    // save, delete, load
    await page.evaluate(() => (location.hash = "#/shvi"));
    const [file] = await Promise.all([page.waitForEvent("download"), page.click("text=Save to a file")]);
    const path = `${out}progress.json`;
    await file.saveAs(path);
    await page.click("text=Delete all progress");
    await page.click("text=Yes, delete");
    assert.equal(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("shvi-app")).lessons).length), 0);
    await page.setInputFiles("#import", path);
    await page.waitForSelector("text=Your progress is loaded.");
    assert.equal(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("shvi-app")).lessons).length), 1);
    writeFileSync(path, '{"version":1}');
    await page.setInputFiles("#import", path);
    await page.waitForSelector("text=could not be read");
    lap(`pages: ${routes.length} pages in two sizes done`);
    assert.deepEqual(errors, []);
    await browser.close();
  },

  async "microphone refused"() {
    const { browser, page, errors, shot } = await open("refused", { viewport: { width: 1280, height: 860 } });
    await page.click('[data-do="start"]');
    await page.waitForSelector("#alert:not([hidden])", { timeout: 10000 });
    assert.match(await page.textContent("#alert"), /microphone is blocked/);
    assert.ok(await page.isVisible('[data-do="start"]'));
    await shot("1");
    assert.deepEqual(errors, []);
    await browser.close();
  },
};

const wanted = process.argv[2] ?? "";
// The longest first. The two that run on a clock start late, when the computer is less busy:
// with everything at once the page stalls for over half a second and notes get lost.
const slow = ["full test", "echo", "every page", "exercises", "skipping", "song in tempo", "tonguing"];
const place = (n) => (slow.findIndex((s) => n.startsWith(s)) + 1 || 99);
const queue = Object.keys(scenarios).filter((n) => n.includes(wanted)).sort((a, b) => place(a) - place(b));
const failures = [];
await Promise.all(Array.from({ length: 5 }, async () => {
  while (queue.length) {
    const name = queue.shift();
    try {
      await scenarios[name]();
      console.log(`PASS  ${name}`);
    } catch (err) {
      failures.push(name);
      console.error(`FAIL  ${name}\n${err.stack.split("\n").slice(0, 14).join("\n")}`);
    }
  }
}));
console.log(`${failures.length ? `${failures.length} failed` : "all passed"}, ${((Date.now() - began) / 1000).toFixed(0)} s`);
if (shared) await (await shared).close();
server.close();
process.exit(failures.length ? 1 : 0);
