# Decisions

Newest at the top.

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

- **Date:** 2026-12-22, **status:** active. Chosen by Aik.
- **Why:** works on phone and laptop from a link. Phone browsers need https for the microphone, and GitHub Pages gives that for free. esbuild packs everything into `docs/index.html`, so the file can also be sent as it is.
- **Alternatives rejected:** a local HTML file only (no practical phone use), a Python program (laptop only, and a rewrite to move to the web later), Armenian or two-language text (can be added later).
- **What would change this:** needing saved results across devices, or heavier audio analysis than a browser handles.
