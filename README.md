# Shvi school

A web page for learning the shvi, the Armenian wooden flute. It listens through the microphone and answers.

**Open it:** https://hayktarkhanyan.github.io/armenian-shvi/

- **Course:** 23 short lessons from the first sound to real songs, with theory you can hear and try.
- **Practice:** 30 exercises for breath, fingers, scales, tonguing and ear. Most of them listen and give stars.
- **Songs:** Armenian, Irish and easy classics. Listen, play while the song waits for you, or play in tempo.
- **Tuner:** a live tuner, and a test that finds the key of the shvi and shows which notes are off.

The app learns how your shvi sounds, so names, fingerings and songs fit a shvi in any key. The sound is analysed in the browser and never recorded. Progress is saved in the browser and can be moved with a file.

## Development

```
npm install
npm run build       # src/ -> docs/index.html, one self-contained file, under 1 s
npm test            # logic on generated audio, ~4 s
npm run test:page   # the built page in Chrome with generated flute sound as the microphone, ~1 min
npm run test:page -- song   # only the scenarios with "song" in their name
```

| Place | What it holds |
|---|---|
| `src/content/` | all texts and lessons (`en.js`), exercises, songs in ABC notation with their sources |
| `src/lib/` | logic: measuring (`core.js`), notes and scores (`listen.js`), the learner's shvi (`shvi.js`), sound (`audio.js`), saved progress (`store.js`) |
| `src/screens/` | course, exercises, songs, tuner |
| `docs/index.html` | the built page that GitHub Pages serves. Don't edit it by hand |

**Add a song:** put its ABC text and source into `src/content/songs.js`. `npm test` says whether a shvi can play it.

**Add a language:** copy `src/content/en.js` and translate it.

Why it is built this way: [DECISIONS.md](DECISIONS.md).
