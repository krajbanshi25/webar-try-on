// Downloads a Poly Haven studio panorama (CC0) and shrinks it to the 1024x512
// JPEG the app uses for reflections on the frames and lenses.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ID = "studio_small_09";
const headers = { "User-Agent": "try-on-studio-asset-script" };

const files = (await (await fetch(`https://api.polyhaven.com/files/${ID}`, { headers })).json()) as {
  tonemapped: { url: string };
};
const src = Buffer.from(await (await fetch(files.tonemapped.url, { headers })).arrayBuffer());
const out = path.join(ROOT, "public", "env", "studio.jpg");
await fs.mkdir(path.dirname(out), { recursive: true });
await sharp(src, { limitInputPixels: false }).resize(1024, 512).jpeg({ quality: 85, mozjpeg: true }).toFile(out);
console.log("wrote", path.relative(ROOT, out));
