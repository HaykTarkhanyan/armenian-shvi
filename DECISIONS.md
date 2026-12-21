# Decisions

Newest at the top.

## 9. Songs come from published notation and move to where the shvi can play them

- **Date:** 2026-12-22, **status:** active. Sources chosen by Aik: Armenian, easy classics, Irish.
- **Why:** a melody written from memory can be wrong, and a learner would not notice. Every song has a link to its source (Wikipedia scores, The Session, John Chambers' archive at MIT). A song is shifted to the place that needs the fewest hard notes on the learner's own shvi.
- **Alternatives rejected:** fixed keys (a different shvi could not play them). Half-covered holes for missing notes (too hard for beginners), so Garoun, Laz Bar, The Sally Gardens and The Kesh are left out.
- **What would change this:** lessons on half-covered holes, or the "104 Armenian Folk Songs" PDF from IMSLP, which needs a person to pass its download check.

## 8. One long note is enough to start, the full tuning test comes in lesson 12

- **Date:** 2026-12-22, **status:** active
- **Why:** a beginner cannot play 10 notes. The pitch of one easy note (thumb, 1 and 2 covered) gives the key and the pitch of the others. The scale behind it was measured on one C shvi, because no published fingering chart was found. The full test replaces it with the learner's real notes.
- **Alternatives rejected:** asking for the key (a beginner does not know it), starting with the full test.
- **What would change this:** a shvi whose scale differs from the measured one. Then the test has to come earlier.

## 7. Progress is saved in the browser, with a file to move it

- **Date:** 2026-12-22, **status:** active. Chosen by Aik.
- **Why:** no login, no server, nothing to maintain.
- **Alternatives rejected:** accounts with sync (a service and a database to run), saving nothing.
- **What would change this:** learners who really switch between phone and laptop.

## 6. abcjs 6.7.3 for songs and sheet music

- **Date:** 2026-12-22, **status:** active
- **Why:** songs are available as ABC text. abcjs reads it into notes with times and also draws the sheet music, so one text is the only source for both.
- **Alternatives rejected:** VexFlow (draws well but does not read ABC), a separate list of notes per song (could differ from the sheet music).
- **What would change this:** page size. abcjs is most of the 0.7 MB.

## 5. Preact for the interface

- **Date:** 2026-12-22, **status:** active. Chosen by Aik.
- **Why:** many screens with live state got messy in plain JavaScript. Preact is small and works with esbuild, which was already in use.
- **Alternatives rejected:** Svelte (needs an extra build plugin), staying with plain JavaScript.
- **What would change this:** nothing foreseen. Switching means rewriting every screen.

## 4. The thumb hole opens after hole 2 and before hole 1

- **Date:** 2026-12-22, **status:** active
- **Why:** measured on photos of Aik's shvi. Counted in body widths from the open end, hole 2 is at 8.3, the thumb hole at 8.6 and hole 1 at 9.6. Light also shows through the thumb hole and hole 2 together.
- **Alternatives rejected:** thumb last, as on a recorder. On this shvi a lower hole would open after a higher one, which barely changes the note.
- **What would change this:** a shvi with the thumb hole above hole 1. The start screen already has that choice.

## 3. Errors are measured against the shvi's own best fit, with no expected scale

- **Date:** 2026-12-22, **status:** active
- **Why:** breath moves all notes together, so comparing each note with A = 440 Hz mixes up "blown softly" and "bad hole". The app finds the one shift with the smallest total absolute error, then reports what is left per note. The key comes from the measured notes: the low note from which the next five follow a major scale.
- **Alternatives rejected:** measuring from the home note only (one badly blown home note would make every other note look wrong). A built-in list of expected shvi notes (no reliable fingering chart was found).
- **What would change this:** a trusted fingering chart, or a shvi with a note more than 50 cents off. That note gets named as its neighbour.

## 2. Pitch detection with pitchy 4.1.0

- **Date:** 2026-12-22, **status:** active
- **Why:** small, MIT, made for tuners. On generated flute-like tones from 440 to 3136 Hz with breath noise, window 4096: average error under 1 cent, worst 2.2 cents, no octave mistakes in 320 readings.
- **Alternatives rejected:** pitchfinder (GPL v3, 7 times larger). Writing a detector by hand (nothing here needs it).
- **What would change this:** wrong octaves or missed notes on a real shvi.

## 1. One self-contained web page on GitHub Pages, plain JavaScript, English only

- **Date:** 2026-12-22, **status:** active, except plain JavaScript: superseded by #5. Chosen by Aik.
- **Why:** works on phone and laptop from a link. Phone browsers need https for the microphone, and GitHub Pages gives that for free. esbuild packs everything into `docs/index.html`, so the file can also be sent as it is.
- **Alternatives rejected:** a local HTML file only (no practical phone use), a Python program (laptop only, and a rewrite to move to the web later), Armenian or two-language text (can be added later).
- **What would change this:** needing saved results across devices, or heavier audio analysis than a browser handles.
