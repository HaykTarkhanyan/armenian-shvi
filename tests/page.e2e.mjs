// Runs the built page in the installed Chrome with generated audio as the microphone.
// Run: npm run build && npm run test:page (~45 s, the scenarios run side by side)
// Screenshots go to tests/output/.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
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

const began = Date.now();
const lap = (what) => console.log(`${((Date.now() - began) / 1000).toFixed(1).padStart(5)} s  ${what}`);

async function open(name, { audio, viewport }) {
  const args = ["--use-fake-device-for-media-stream"];
  if (audio) {
    const wav = `${out}${name}.wav`;
    writeFileSync(wav, toWav(audio));
    args.push("--use-fake-ui-for-media-stream", `--use-file-for-fake-audio-capture=${wav}%noloop`);
  }
  const browser = await chromium.launch({ channel: "chrome", args });
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.url() !== url && !r.url().startsWith("data:")) errors.push(`outside request: ${r.url()}`);
  });
  await page.goto(url);
  const shot = (label, fullPage = false) => page.screenshot({ path: `${out}${name}_${label}.png`, fullPage });
  return { browser, page, errors, shot };
}

const readTable = (page, id) =>
  page.$$eval(`#${id} tbody tr`, (trs) =>
    Object.fromEntries(trs.map((tr) => [tr.dataset.id, {
      note: tr.querySelector(".big").textContent,
      off: Number(tr.querySelector(".bar b").textContent),
      verdict: tr.children[3].textContent,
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
    const audio = render([low[0], over, low[1], low[2]], { lead: 1 });
    const { browser, page, errors, shot } = await open("phone", { audio, viewport: { width: 390, height: 844 } });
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
    const audio = render([...low.slice(0, 3), { ...low[3], gap: 1.5 }, low[5], low[6]], { lead: 1 });
    const { browser, page, errors, shot } = await open("partial", { audio, viewport: { width: 1280, height: 860 } });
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

const results = await Promise.allSettled(Object.values(scenarios).map((run) => run()));
results.forEach((r, i) => {
  console.log(`${r.status === "fulfilled" ? "PASS" : "FAIL"}  ${Object.keys(scenarios)[i]}`);
  if (r.status === "rejected") console.error(r.reason);
});
console.log(`${((Date.now() - began) / 1000).toFixed(0)} s`);
server.close();
process.exit(results.some((r) => r.status === "rejected") ? 1 : 0);
