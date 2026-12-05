// Lens outlines as plain 2D point lists, in centimetres, for the lens on the
// +x side, centred on the lens. +x is towards the temple, +y up; the other lens
// is the mirror image. The same points drive the 3D frame and the little
// silhouettes in the picker, so they always match.

export type Pt = [number, number];
export type LensShape = "round" | "rectangle" | "cateye" | "aviator";

export interface LensSize {
  width: number;
  height: number;
}

const TAU = Math.PI * 2;

/** Superellipse |x/a|^n + |y/b|^n = 1. n = 2 is an ellipse; larger n is squarer. */
function superellipse(a: number, b: number, n: number, steps: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * TAU;
    const c = Math.cos(t), s = Math.sin(t);
    pts.push([a * Math.sign(c) * Math.abs(c) ** (2 / n), b * Math.sign(s) * Math.abs(s) ** (2 / n)]);
  }
  return pts;
}

export function lensOutline(shape: LensShape, { width, height }: LensSize, steps = 96): Pt[] {
  const a = width / 2, b = height / 2;
  switch (shape) {
    case "round":
      return superellipse(a, b, 2, steps);
    case "rectangle":
      return superellipse(a, b, 4.2, steps);
    case "cateye":
      // A soft rectangle, skewed so it rises towards the temple, with the
      // upper outer corner drawn out into a point.
      return superellipse(a, b, 2.8, steps).map(([x, y]) => {
        const corner = Math.max(0, x / a) ** 3 * Math.max(0, y / b) ** 2;
        return [x + corner * 0.18 * a, y + 0.16 * b * (x / a) + corner * 0.32 * b];
      });
    case "aviator":
      // Teardrop: flat-ish brow, deep rounded bottom that sags towards the nose.
      return superellipse(a, b, 2.4, steps).map(([x, y]) => {
        const bottom = Math.max(0, -y / b);
        const towardsNose = (1 - x / a) / 2;
        const top = Math.max(0, y / b);
        return [x, y * (1 - top * 0.18) - bottom * towardsNose * 0.35 * b];
      });
  }
}

/** Pushes each point out along its normal: turns a lens outline into the outer edge of the rim. */
export function offsetOutline(pts: Pt[], distance: number): Pt[] {
  const n = pts.length;
  return pts.map((p, i) => {
    const prev = pts[(i - 1 + n) % n]!;
    const next = pts[(i + 1) % n]!;
    const tx = next[0] - prev[0], ty = next[1] - prev[1];
    const len = Math.hypot(tx, ty) || 1;
    // Points run counter-clockwise, so the outward normal is (ty, -tx).
    return [p[0] + (ty / len) * distance, p[1] - (tx / len) * distance];
  });
}

export function bounds(pts: Pt[]) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}

/** Signed area; positive means counter-clockwise. */
export function signedArea(pts: Pt[]): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i]!;
    const [x2, y2] = pts[(i + 1) % pts.length]!;
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}

/** SVG path for the picker icon: both lenses, fitted to a 64x28 box. */
export function silhouettePath(shape: LensShape, size: LensSize, bridge: number): string {
  const lens = lensOutline(shape, size, 48);
  const b = bounds(lens);
  const total = 2 * b.width + bridge;
  const k = 60 / Math.max(total, (b.height * 60) / 24);
  const cx = bridge / 2 - b.minX; // distance from the middle to the centre of a lens
  const toSvg = ([x, y]: Pt, side: 1 | -1) => `${(32 + side * (cx + x) * k).toFixed(1)},${(14 - y * k).toFixed(1)}`;
  const ring = (side: 1 | -1) => "M" + lens.map((p) => toSvg(p, side)).join("L") + "Z";
  return `${ring(1)}${ring(-1)}`;
}
