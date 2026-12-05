import { describe, expect, it } from "vitest";
import { bounds, lensOutline, offsetOutline, signedArea, silhouettePath, type LensShape } from "../src/lib/outline";

const SHAPES: LensShape[] = ["round", "rectangle", "cateye", "aviator"];
const size = { width: 5, height: 4 };

describe("lensOutline", () => {
  it.each(SHAPES)("%s runs counter-clockwise and stays close to the requested size", (shape) => {
    const pts = lensOutline(shape, size);
    expect(signedArea(pts)).toBeGreaterThan(0);
    const b = bounds(pts);
    expect(b.width).toBeGreaterThan(4.5);
    expect(b.width).toBeLessThan(6);
    expect(b.height).toBeGreaterThan(3.6);
    expect(b.height).toBeLessThan(4.8);
  });

  it("round is an ellipse", () => {
    for (const [x, y] of lensOutline("round", size)) {
      expect((x / 2.5) ** 2 + (y / 2) ** 2).toBeCloseTo(1, 5);
    }
  });

  it("cat-eye lifts the outer top corner", () => {
    const pts = lensOutline("cateye", size);
    const outerTop = Math.max(...pts.filter(([x]) => x > 1.5).map(([, y]) => y));
    const innerTop = Math.max(...pts.filter(([x]) => x < -1.5).map(([, y]) => y));
    expect(outerTop).toBeGreaterThan(innerTop);
  });

  it("aviator drops lower on the nose side", () => {
    const pts = lensOutline("aviator", size);
    const innerBottom = Math.min(...pts.filter(([x]) => x < -0.5).map(([, y]) => y));
    const outerBottom = Math.min(...pts.filter(([x]) => x > 0.5).map(([, y]) => y));
    expect(innerBottom).toBeLessThan(outerBottom);
  });
});

describe("offsetOutline", () => {
  it("grows a circle by the offset", () => {
    const grown = offsetOutline(lensOutline("round", { width: 4, height: 4 }), 0.5);
    for (const [x, y] of grown) expect(Math.hypot(x, y)).toBeCloseTo(2.5, 2);
  });
});

describe("silhouettePath", () => {
  it("draws two closed rings inside the 64x28 icon", () => {
    const d = silhouettePath("rectangle", size, 1.8);
    expect(d.match(/Z/g)).toHaveLength(2);
    const nums = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
    const xs = nums.filter((_, i) => i % 2 === 0), ys = nums.filter((_, i) => i % 2 === 1);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThanOrEqual(64);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(28);
  });
});
