// Draws the shvi. Lengths are pixels in a photo of a real shvi, so the holes sit where they
// really are. "along" runs from the mouthpiece to the open end, "across" over the body.

const BODY = 130;
const END = 2375;
const WINDOW_AT = 270;
const HOLES = { 1: 1150, 2: 1318, 3: 1463, 4: 1638, 5: 1790, 6: 1898, 7: 2092, 8: 2283 };
const thumbAt = (belowHole1) => (belowHole1 ? 1285 : 1065);

// Where the air column ends: the open hole nearest to the mouthpiece.
export function soundingEnd(open, thumbBelowHole1) {
  const at = open.map((h) => (h === "T" ? thumbAt(thumbBelowHole1) : HOLES[h]));
  return at.length ? Math.min(...at) : END;
}

export function drawFlute({ open, lift = null, thumbBelowHole1, horizontal }) {
  const p = (along, across) => (horizontal ? `${along} ${across}` : `${across} ${along}`);
  const xy = (along, across) => {
    const [x, y] = p(along, across).split(" ");
    return { x, y };
  };
  const poly = (points) => points.map(([a, c]) => p(a, c)).join(" ");

  const hole = (id, along, across) => {
    const { x, y } = xy(along, across);
    const covered = !open.includes(id);
    const next = id === lift;
    const n = xy(along, id === "T" ? across - (horizontal ? 78 : 86) : BODY + (horizontal ? 62 : 58));
    const size = horizontal ? 78 : 60;
    return `
      <circle cx="${x}" cy="${y}" r="31" class="hole"/>
      ${covered ? `<circle cx="${x}" cy="${y}" r="42" class="finger"/>` : ""}
      ${next ? `<circle cx="${x}" cy="${y}" r="56" class="lift"/>` : ""}
      <text x="${n.x}" y="${n.y}" font-size="${size}" class="${next ? "num next" : "num"}">${id}</text>`;
  };

  const flecks = Array.from({ length: 34 }, (_, i) => {
    const a = 90 + ((i * 389) % 2230);
    const c = 12 + ((i * 47) % 100);
    return `M${p(a, c)}L${p(a + 26, c + 5)}`;
  }).join("");

  const thumb = thumbAt(thumbBelowHole1);
  const box = horizontal ? "-10 -190 2400 420" : "-190 -10 420 2400";
  const wood = horizontal ? 'x1="0" y1="0" x2="0" y2="1"' : 'x1="0" y1="0" x2="1" y2="0"';
  const covered = [1, 2, 3, 4, 5, 6, 7, 8].filter((h) => !open.includes(h));
  const label =
    `Shvi. Front holes covered: ${covered.join(", ") || "none"}. ` +
    `Thumb hole ${open.includes("T") ? "open" : "covered"}.`;

  return `
  <svg viewBox="${box}" role="img" aria-label="${label}">
    <defs><linearGradient id="wood" ${wood}>
      <stop offset="0" stop-color="#8f5526"/><stop offset=".3" stop-color="#c98d50"/>
      <stop offset=".55" stop-color="#c08146"/><stop offset="1" stop-color="#7f4a20"/>
    </linearGradient></defs>
    <polygon points="${poly([
      [70, 0], [0, 22], [0, 108], [70, 130], [END - 22, 130], [END, 112], [END, 18], [END - 22, 0],
    ])}" fill="url(#wood)"/>
    <path d="${flecks}" class="fleck"/>
    <polygon points="${poly([[300, 38], [300, 92], [365, 84], [365, 46]])}" fill="#dcae78"/>
    <polygon points="${poly([[240, 38], [240, 92], [302, 92], [302, 38]])}" class="hole"/>
    <line id="air" x1="${xy(WINDOW_AT, 65).x}" y1="${xy(WINDOW_AT, 65).y}"
      x2="${xy(WINDOW_AT, 65).x}" y2="${xy(WINDOW_AT, 65).y}"/>
    ${Object.entries(HOLES).map(([id, at]) => hole(Number(id), at, 65)).join("")}
    ${hole("T", thumb, -62)}
  </svg>`;
}

// Fills the air column from the window down to the first open hole.
export function setAir(svg, { open, thumbBelowHole1, horizontal, progress }) {
  const air = svg.querySelector("#air");
  const to = WINDOW_AT + (soundingEnd(open, thumbBelowHole1) - WINDOW_AT) * progress;
  air.setAttribute(horizontal ? "x2" : "y2", to);
  air.classList.toggle("on", progress > 0);
}
