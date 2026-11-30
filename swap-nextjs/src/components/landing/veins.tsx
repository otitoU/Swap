/**
 * Clean marble line art, inspired by the veins in a black marble floor.
 *
 * Parallel bands flow across the box and bend around a few "eddies", the way
 * veins bunch up and curl around harder stone. Inside each eddy a few loose
 * rings are drawn. One band can be filled with the pool blue.
 *
 * Everything is computed from a seed at render time, so the output is the same
 * on the server and in the browser, and there is no image to load.
 */

type Eddy = { x: number; y: number; r: number }; // fractions of width / height / height

type VeinsProps = {
  width?: number;
  height?: number;
  lines?: number;
  eddies?: Eddy[];
  /** Index of the band (between line i and i+1) to fill with pool blue */
  pool?: number;
  seed?: number;
  className?: string;
};

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Pt = [number, number];

/** Catmull-Rom spline through the points, written as cubic Bezier segments. */
function smooth(pts: Pt[], closed = false): string {
  const n = pts.length;
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return closed ? d + "Z" : d;
}

export function Veins({
  width = 1200,
  height = 700,
  lines = 16,
  eddies = [
    { x: 0.68, y: 0.42, r: 0.11 },
    { x: 0.22, y: 0.78, r: 0.07 },
  ],
  pool,
  seed = 7,
  className,
}: VeinsProps) {
  const rand = rng(seed);
  const W = width, H = height;
  const step = 16;
  const pad = H * 0.15; // let bands run past the top and bottom edges
  const gap = (H + pad * 2) / lines;

  // Gentle shared waviness, with a small drift between neighbours
  const waves = [0, 1, 2].map(() => ({
    amp: H * (0.012 + rand() * 0.022),
    freq: (Math.PI * 2 * (0.6 + rand() * 1.4)) / W,
    phase: rand() * Math.PI * 2,
  }));
  const E = eddies.map((e) => ({ cx: e.x * W, cy: e.y * H, R: e.r * H }));

  const ys = (y0: number, x: number, k: number) => {
    let y = y0;
    for (const w of waves) y += w.amp * Math.sin(x * w.freq + w.phase + k * 0.09);
    for (const { cx, cy, R } of E) {
      const d = y0 - cy;
      const L = R * 2.6; // falloff; R / L < 1 keeps lines from crossing
      const along = Math.exp(-(((x - cx) / (R * 2.4)) ** 2));
      y += Math.sign(d || 1) * R * 0.95 * along * Math.exp(-Math.abs(d) / L);
    }
    return y;
  };

  const bands: Pt[][] = [];
  for (let k = 0; k <= lines; k++) {
    const y0 = -pad + gap * k + gap * 0.5;
    const pts: Pt[] = [];
    for (let x = -step; x <= W + step; x += step) pts.push([x, ys(y0, x, k)]);
    bands.push(pts);
  }

  // Loose rings inside each eddy, slightly wobbly so they read as stone
  const rings: string[] = [];
  for (const { cx, cy, R } of E) {
    for (const s of [0.32, 0.58, 0.84]) {
      const pts: Pt[] = [];
      const wob = rand() * Math.PI * 2;
      for (let i = 0; i < 18; i++) {
        const t = (i / 18) * Math.PI * 2;
        const j = 1 + 0.08 * Math.sin(t * 3 + wob);
        pts.push([cx + Math.cos(t) * R * 1.9 * s * j, cy + Math.sin(t) * R * 0.62 * s * j]);
      }
      rings.push(smooth(pts, true));
    }
  }

  let poolPath: string | null = null;
  if (pool !== undefined && bands[pool] && bands[pool + 1]) {
    const top = bands[pool];
    const bottom = [...bands[pool + 1]].reverse();
    poolPath = smooth(top) + "L" + smooth(bottom).slice(1) + "Z";
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {poolPath && <path d={poolPath} fill="var(--pool)" />}
      <g fill="none" stroke="var(--vein)" strokeWidth="1.25" vectorEffect="non-scaling-stroke">
        {bands.map((b, i) => (
          <path key={i} d={smooth(b)} opacity={i % 4 === 0 ? 0.95 : 0.55} />
        ))}
        {rings.map((d, i) => (
          <path key={`r${i}`} d={d} opacity={0.7} />
        ))}
      </g>
    </svg>
  );
}

/** A single vein drawn as a divider, for quieter sections */
export function VeinRule({ variant = 0, className = "" }: { variant?: number; className?: string }) {
  const paths = [
    "M0 7 C 60 1, 110 13, 170 7 S 260 0, 300 6",
    "M0 5 C 40 12, 120 0, 170 6 S 250 13, 300 7",
    "M0 8 C 70 13, 120 1, 190 5 S 270 11, 300 4",
  ];
  return (
    <svg viewBox="0 0 300 14" preserveAspectRatio="none" className={`h-3.5 w-full ${className}`} aria-hidden="true">
      <path d={paths[variant % paths.length]} fill="none" stroke="var(--vein)" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
