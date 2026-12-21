// Songs in ABC notation, taken from published notation (source in each entry), never
// from memory. Repeats and ornaments are left out. The app moves every song to where
// the learner's shvi can play it, so the key here does not matter.
// level: 1 a few easy notes, 2 one octave, 3 wide range or fast.

const WIKI = (page) => `https://en.wikipedia.org/wiki/${page}`;
const SESSION = (tune, setting) => `https://thesession.org/tunes/${tune}#setting${setting}`;

export const SONGS = [
  {
    id: "hot-cross-buns", title: "Hot Cross Buns", group: "easy", level: 1, bpm: 84,
    source: WIKI("Hot_Cross_Buns_(song)"),
    abc: `M:4/4
L:1/4
K:G
BAG2|BAG2|G/G/G/G/ A/A/A/A/|BAG2|]`,
  },
  {
    id: "row-your-boat", title: "Row, Row, Row Your Boat", group: "easy", level: 2, bpm: 66,
    source: WIKI("Row,_Row,_Row_Your_Boat"),
    abc: `M:6/8
L:1/8
K:C
C3 C3|C2D E3|E2D E2F|G6|ccc GGG|EEE CCC|G2F E2D|C6|]`,
  },
  {
    id: "frere-jacques", title: "Frère Jacques", group: "easy", level: 2, bpm: 88,
    source: WIKI("Frère_Jacques"),
    abc: `M:4/4
L:1/4
K:F
FGAF|FGAF|ABc2|ABc2|c/d/c/B/ AF|c/d/c/B/ AF|FCF2|FCF2|]`,
  },
  {
    id: "twinkle", title: "Twinkle, Twinkle, Little Star", group: "easy", level: 1, bpm: 88,
    source: WIKI("Twinkle,_Twinkle,_Little_Star"),
    abc: `M:4/4
L:1/4
K:C
CCGG|AAG2|FFEE|DDC2|GGFF|EED2|GGFF|EED2|CCGG|AAG2|FFEE|DDC2|]`,
  },
  {
    id: "london-bridge", title: "London Bridge Is Falling Down", group: "easy", level: 2, bpm: 80,
    source: WIKI("London_Bridge_Is_Falling_Down"),
    abc: `M:2/4
L:1/8
K:F
c>d cB|AB c2|GA B2|AB c2|c>d cB|AB c2|G2 c2|AF3|]`,
  },
  {
    id: "ode-to-joy", title: "Ode to Joy", group: "easy", level: 2, bpm: 96,
    source: WIKI("Ode_to_Joy"),
    abc: `M:4/4
L:1/4
K:G
BBcd|dcBA|GGAB|B3/2A/A2|BBcd|dcBA|GGAB|A3/2G/G2|AABG|AB/c/BG|AB/c/BA|GADB-|BBcd|dcBA|GGAB|A3/2G/G2|]`,
  },
  {
    id: "auld-lang-syne", title: "Auld Lang Syne", group: "easy", level: 3, bpm: 84,
    source: WIKI("Auld_Lang_Syne"),
    abc: `M:4/4
L:1/4
K:F
C|F3/2F/FA|G3/2F/GA|F3/2F/Ac|d3d|c3/2A/AF|G3/2F/GA|F3/2D/DC|F3d|c3/2A/AF|G3/2F/Gd|c3/2A/Ac|d3d|c3/2A/AF|G3/2F/GA|F3/2D/DC|F3|]`,
  },
  {
    id: "amazing-grace", title: "Amazing Grace", group: "easy", level: 3, bpm: 72,
    source: WIKI("Amazing_Grace"),
    abc: `M:3/4
L:1/4
K:G
D|G2B/G/|B2A|G2E|D2D|G2B/G/|B2A|d2B|d3/2B/d/B/|G2D|E3/2G/G/E/|D2D|G2B/G/|B2A|G3|]`,
  },
  {
    id: "scarborough-fair", title: "Scarborough Fair", group: "easy", level: 3, bpm: 96,
    source: WIKI("Scarborough_Fair_(ballad)"),
    abc: `M:3/4
L:1/4
K:Ddor
D2D|A/A3/2A|E3/2F/E|D3|zAc|d2c|ABG|A2d|d2d|c2A|AGF|E3|D2A|G2F|EDC|D3|]`,
  },
  {
    id: "karsi-bar", title: "Karsi Bar", group: "armenian", level: 1, bpm: 88,
    source: "http://trillian.mit.edu/~jc/music/abc/Armenia/KarsiBar.abc", note: "A line dance from Kars, on only five notes. Give every beat weight.",
    abc: `M:2/4
L:1/8
K:GDor
c2d2|d2cB|c2d2|d2-d2|B2c2|dcB2|ABG2|G4|BAG2|BAG2|ABcB|c2-c2|ABcB|c2AB|G2G2|G4|B2c2|c2BA|B2c2|c2-c2|B2c2|dcB2|ABG2|G4|]`,
  },
  {
    id: "sirun-akhchik", title: "Sirun Akhchik (Sweet Girl)", group: "armenian", level: 3, bpm: 84,
    source: "http://trillian.mit.edu/~jc/music/abc/Armenia/SirunAkhchik2.abc", note: "A dance song. The tune starts just after the beat.",
    abc: `M:2/4
L:1/8
K:Ddor
z2EF|G4|AGAF|G4|GFAF|FEGE|EDFE|D4|z2Bc|d4|c2Bc|A4|GFEF|F2G2|F2EF|D4|]`,
  },
  {
    id: "dawning-of-the-day", title: "The Dawning of the Day", group: "irish", level: 2, bpm: 72,
    source: SESSION(21371, 42656), note: "First part only. A slow march.",
    abc: `M:4/4
L:1/8
K:G
D|G>AGFE2D2|d>edcB2AB/A/|GDGAB2ge/c/|B2A2G2|]`,
  },
  {
    id: "inisheer", title: "Inisheer", group: "irish", level: 3, bpm: 96,
    source: SESSION(211, 12879), note: "A gentle waltz, named after an island.",
    abc: `M:3/4
L:1/8
K:G
DGA|B3AB<d|B3AB<d|E3cBG|A3DGA|B3AB<d|B3AB<d|D3BA/G/F|G3ABd|e3fed|B3ABd|e3dBd|e3fgf|e3fed|B3ABd|D3BA/G/F|G3|]`,
  },
  {
    id: "egans-polka", title: "Egan's Polka", group: "irish", level: 2, bpm: 72,
    source: SESSION(39, 39), note: "Bouncy. Tongue the first note of each beat.",
    abc: `M:2/4
L:1/8
K:D
fABA|fABA|d2e>f|edBA|fABA|fABA|d2e>f|edd2|faf>e|edBA|d2e>f|edBA|faf>e|edBA|d2e>f|edd2|]`,
  },
  {
    id: "britches", title: "The Britches Full of Stitches", group: "irish", level: 2, bpm: 72,
    source: SESSION(1075, 1075), note: "A polka on only five different notes and their octave.",
    abc: `M:2/4
L:1/8
K:D
d>efd|edfd|d>efd|edB2|d>efd|edfa|d>edB|BAA2|a2af|edef|a2af|edB2|a2af|edef|d>edB|BAA2|]`,
  },
  {
    id: "maggie", title: "Maggie in the Woods", group: "irish", level: 3, bpm: 66,
    source: SESSION(291, 291), note: "Another polka, with quick runs.",
    abc: `M:2/4
L:1/8
K:G
B/A/|GDGA|Bee/f/g/e/|dBB/A/G/A/|BAA/c/B/A/|GDGA|Bee/f/g/e/|dBAB/A/|G2Gd|g>fed|efg>e|dBB/A/G/A/|BAA>d|g>fed|efg>e|dBAB|G2G2|]`,
  },
  {
    id: "south-wind", title: "The South Wind", group: "irish", level: 3, bpm: 108,
    source: SESSION(601, 601), note: "A waltz. Feel one strong beat in every three.",
    abc: `M:3/4
L:1/8
K:G
dc|B3AG2|B3cd2|A4B2|A4dc|B3AG2|E3DE2|G6-|G2z2dc|B3AG2|B3cd2|A4B2|A4dc|B3AG2|E3DE2|G6|]`,
  },
  {
    id: "star-county-down", title: "The Star of the County Down", group: "irish", level: 3, bpm: 104,
    source: SESSION(4320, 4320), note: "In a minor key, so it sounds darker.",
    abc: `M:4/4
L:1/8
K:Em
B,D|E2E2E2DE|G2G2A2GA|B2AGE2DB,|D6B,D|E2E2E2DE|G2G2A2GA|B2AGE2E2|E6Bc|d2B2B2AG|A2A2A2GA|B2AGE2DB,|D6B,D|E2E2E2DE|G2G2A2GA|B2AGE2E2|E6|]`,
  },
];
