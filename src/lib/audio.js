// Microphone and sound output. One AudioContext, so both share one clock.
import { PitchDetector } from "pitchy";
import { MAX_HZ, MIN_HZ } from "./core.js";

const WINDOW = 2048;
const IDLE_MS = 30000; // the microphone turns off this long after the last listener left

let ctx = null;
let mic = null;
let opening = null;
let idleTimer = null;
const listeners = new Set();
const watchers = new Set(); // told when the microphone turns on or off

export function audioContext() {
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
export const nowMs = () => audioContext().currentTime * 1000;

// ---------- microphone ----------

export class MicError extends Error {
  constructor(kind, detail) {
    super(detail);
    this.kind = kind; // a key of text.mic
  }
}

const KINDS = { NotAllowedError: "blocked", NotFoundError: "missing", NotReadableError: "busy" };

export const micIsOn = () => mic !== null;
export function watchMic(fn) {
  watchers.add(fn);
  return () => watchers.delete(fn);
}
const announce = (error = null) => watchers.forEach((fn) => fn(mic !== null, error));

export async function openMic() {
  if (mic) return;
  opening ??= start().finally(() => (opening = null));
  await opening;
}

async function start() {
  const context = audioContext();
  if (!navigator.mediaDevices?.getUserMedia) throw new MicError("unsupported", "no mediaDevices");
  let stream;
  try {
    // Voice processing would treat a steady flute note as background hum and remove it.
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (err) {
    console.error("getUserMedia failed", err);
    throw new MicError(KINDS[err.name] ?? "other", `${err.name}: ${err.message}`);
  }
  const analyser = new AnalyserNode(context, { fftSize: WINDOW });
  const source = context.createMediaStreamSource(stream);
  source.connect(analyser);
  const detector = PitchDetector.forFloat32Array(WINDOW);
  detector.minVolumeAbsolute = 0.003;
  mic = { stream, source, analyser, detector, data: new Float32Array(WINDOW) };
  stream.getAudioTracks()[0].addEventListener("ended", () => {
    closeMic();
    announce(new MicError("lost", "track ended"));
  });
  requestAnimationFrame(frame);
  announce();
}

export function closeMic() {
  if (!mic) return;
  mic.stream.getTracks().forEach((t) => t.stop());
  mic.source.disconnect();
  mic = null;
  announce();
}

// fn gets { t, hz, rms }. hz is null when no clear tone is heard.
export function listen(fn) {
  listeners.add(fn);
  clearTimeout(idleTimer);
  return () => {
    listeners.delete(fn);
    if (!listeners.size) idleTimer = setTimeout(closeMic, IDLE_MS);
  };
}

function frame() {
  if (!mic) return;
  mic.analyser.getFloatTimeDomainData(mic.data);
  const [pitch, clarity] = mic.detector.findPitch(mic.data, ctx.sampleRate);
  const hz = clarity >= 0.9 && pitch >= MIN_HZ && pitch <= MAX_HZ ? pitch : null;
  let sum = 0;
  for (let i = WINDOW - 512; i < WINDOW; i++) sum += mic.data[i] ** 2; // the newest 10 ms
  const reading = { t: ctx.currentTime * 1000, hz, rms: Math.sqrt(sum / 512) };
  for (const fn of [...listeners]) fn(reading);
  requestAnimationFrame(frame);
}

// ---------- sound output ----------

let wave = null;
function fluteWave(c) {
  wave ??= c.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0, 0]), new Float32Array([0, 1, 0.32, 0.12, 0.05, 0.02]));
  return wave;
}

function voice(c, out, hz, at, dur, level = 0.22) {
  const osc = new OscillatorNode(c, { type: "custom", periodicWave: fluteWave(c), frequency: hz });
  const gain = new GainNode(c, { gain: 0 });
  const end = at + Math.max(dur, 0.08);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + 0.03);
  gain.gain.setValueAtTime(level, end - 0.05);
  gain.gain.linearRampToValueAtTime(0, end);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(end + 0.02);
}

function click(c, out, at, strong) {
  const osc = new OscillatorNode(c, { type: "square", frequency: strong ? 1900 : 1300 });
  const gain = new GainNode(c, { gain: 0 });
  gain.gain.setValueAtTime(strong ? 0.16 : 0.09, at);
  gain.gain.exponentialRampToValueAtTime(0.0005, at + 0.025);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + 0.03);
}

// notes: [{ hz, at, dur }], clicks: [{ at, strong }], all in seconds from the start.
// Returns { startMs, done, stop }. done resolves to true, or false when stopped.
export function play({ notes = [], clicks = [], delay = 0.12 }) {
  const c = audioContext();
  const out = new GainNode(c, { gain: 1 });
  out.connect(c.destination);
  const start = c.currentTime + delay;
  for (const n of notes) voice(c, out, n.hz, start + n.at, n.dur);
  for (const k of clicks) click(c, out, start + k.at, k.strong);
  const length = Math.max(0, ...notes.map((n) => n.at + n.dur), ...clicks.map((k) => k.at + 0.05));
  let finish;
  const done = new Promise((r) => (finish = r));
  const timer = setTimeout(() => finish(true), (delay + length) * 1000 + 60);
  return {
    startMs: start * 1000,
    done,
    stop() {
      clearTimeout(timer);
      out.disconnect();
      finish(false);
    },
  };
}

// A held low note to play over, like the second duduk that keeps the dam.
export function startDrone(hz) {
  const c = audioContext();
  const out = new GainNode(c, { gain: 0 });
  const soft = new BiquadFilterNode(c, { type: "lowpass", frequency: hz * 5 });
  for (const [ratio, level] of [[1, 0.5], [1.003, 0.35], [2, 0.12]]) {
    const osc = new OscillatorNode(c, { type: "sawtooth", frequency: hz * ratio });
    osc.connect(new GainNode(c, { gain: level })).connect(soft);
    osc.start();
  }
  soft.connect(out).connect(c.destination);
  out.gain.linearRampToValueAtTime(0.12, c.currentTime + 0.6);
  return () => {
    out.gain.cancelScheduledValues(c.currentTime);
    out.gain.setTargetAtTime(0, c.currentTime, 0.12);
    setTimeout(() => out.disconnect(), 800);
  };
}

// Two steady tones at once, for hearing the beating between them.
export function startPair(hz, cents) {
  const c = audioContext();
  const out = new GainNode(c, { gain: 0.16 });
  out.connect(c.destination);
  const oscs = [hz, hz * 2 ** (cents / 1200)].map(
    (f) => new OscillatorNode(c, { type: "custom", periodicWave: fluteWave(c), frequency: f }),
  );
  oscs.forEach((o) => {
    o.connect(out);
    o.start();
  });
  return {
    detune: (next) => oscs[1].frequency.setTargetAtTime(hz * 2 ** (next / 1200), c.currentTime, 0.02),
    stop: () => out.disconnect(),
  };
}
