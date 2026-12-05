import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { mulberry32 } from "../lib/random";

// Small procedural textures, so there are no image files to license.

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
}

/** Tortoiseshell: amber base with soft dark blotches. */
export function tortoiseTexture(): CanvasTexture {
  const { c, ctx } = canvas(512, 512);
  const rand = mulberry32(42);
  ctx.fillStyle = "#9a5a22";
  ctx.fillRect(0, 0, 512, 512);
  const blobs: [number, string][] = [[90, "rgba(60,25,8,0.55)"], [160, "rgba(30,12,4,0.5)"], [60, "rgba(190,120,50,0.35)"]];
  for (const [count, color] of blobs) {
    for (let i = 0; i < count; i++) {
      const x = rand() * 512, y = rand() * 512, r = 6 + rand() * 38;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, r * (0.6 + rand()), r, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(0.25, 0.25); // geometry UVs are in cm
  return t;
}

/** Vertical ribs for the knit, used as a bump map. */
export function ribBump(): CanvasTexture {
  const { c, ctx } = canvas(256, 64);
  for (let x = 0; x < 256; x++) {
    const v = 0.5 + 0.5 * Math.cos((x / 256) * Math.PI * 2 * 16);
    ctx.fillStyle = `rgb(${v * 255},${v * 255},${v * 255})`;
    ctx.fillRect(x, 0, 1, 64);
  }
  // Stitch rows.
  ctx.globalAlpha = 0.25;
  for (let y = 0; y < 64; y += 4) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, y, 256, 1);
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(4, 10);
  return t;
}

/** Basket weave for straw, as colour variation and bump in one. */
export function strawTexture(base: string): CanvasTexture {
  const { c, ctx } = canvas(256, 256);
  const rand = mulberry32(7);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  const cell = 16;
  for (let y = 0; y < 256; y += cell) {
    for (let x = 0; x < 256; x += cell) {
      const horizontal = ((x + y) / cell) % 2 === 0;
      for (let k = 0; k < 4; k++) {
        const shade = 0.75 + rand() * 0.35;
        ctx.fillStyle = `rgba(${shade > 1 ? 255 : 0},${shade > 1 ? 240 : 0},${shade > 1 ? 200 : 0},${Math.abs(1 - shade) * 0.6})`;
        if (horizontal) ctx.fillRect(x, y + k * 4, cell, 3);
        else ctx.fillRect(x + k * 4, y, 3, cell);
      }
      ctx.strokeStyle = "rgba(60,40,10,0.25)";
      ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
    }
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(6, 3);
  return t;
}
