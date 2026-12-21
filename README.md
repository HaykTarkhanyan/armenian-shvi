# Shvi tuner

A web page that listens to a shvi (Armenian wooden flute) and says what key it is in and how well it is in tune.

**Open it:** https://hayktarkhanyan.github.io/armenian-shvi/

- **Tuning test:** play 10 notes, from all holes covered to all holes open. It takes about a minute. The result shows the key, how far the whole shvi is from standard pitch, and how many cents each note is off.
- **Upper octave:** 5 more notes, blown harder, compared with the lower octave.
- **Live tuner:** the note you play right now, and which holes it belongs to once the test is done.

The sound is analysed in the browser. Nothing is recorded or sent anywhere.

## Development

```
npm install
npm run build       # src/ -> docs/index.html, one self-contained file, under 1 s
npm test            # measuring logic on generated audio, ~6 s
npm run test:page   # the built page in Chrome with generated audio as the microphone, ~45 s
```

| File | What it holds |
|---|---|
| `src/core.js` | measuring: note names, steady-note detection, overall shift, key |
| `src/flute.js` | the drawing of the shvi |
| `src/app.js` | microphone, test flow, result |
| `docs/index.html` | the built page that GitHub Pages serves. Don't edit it by hand |

Why it is built this way: [DECISIONS.md](DECISIONS.md).
