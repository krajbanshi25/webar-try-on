import "@fontsource-variable/inter-tight";
import "./style.css";
import {
  ACESFilmicToneMapping,
  AmbientLight,
  DirectionalLight,
  EquirectangularReflectionMapping,
  PMREMGenerator,
  SRGBColorSpace,
  Scene,
  TextureLoader,
  WebGLRenderer,
} from "three";
import { CAMERA_HELP, CameraError } from "./ar/camera-errors";
import { FaceTracker } from "./ar/face-tracker";
import { CATALOG, type Item } from "./frames/catalog";
import { silhouettePath } from "./lib/outline";
import { Wearables } from "./scene/wearables";
import { watchNetlifyBadge } from "./ui/badge";
import { $ } from "./ui/dom";

watchNetlifyBadge();

const SCREENS = ["intro", "loading", "studio", "photo", "error"] as const;
function show(id: (typeof SCREENS)[number]) {
  for (const s of SCREENS) $(s).hidden = s !== id;
}

const HAT_ICONS: Record<string, string> = {
  beanie: "M10 23h44M12 23c0-12 9-19 20-19s20 7 20 19M11 23v3h42v-3",
  panama: "M4 22c8 4 48 4 56 0M16 21c0-6 2-14 16-14s16 8 16 14M17 17h30",
};

function iconFor(item: Item): string {
  const d = item.kind === "glasses" ? silhouettePath(item.shape, item.lens, item.bridge) : HAT_ICONS[item.style]!;
  return `<svg viewBox="0 0 64 28" aria-hidden="true"><path d="${d}"/></svg>`;
}

function swatchStyle(item: Item, i: number): string {
  if (item.kind === "hat") return `background:${item.finishes[i]!.main}`;
  const f = item.finishes[i]!;
  if (f.frame === "tortoise") return "background:radial-gradient(circle at 30% 30%,#c98a43,#5a2f12 70%)";
  return f.lensOpacity > 0.5 ? `background:linear-gradient(135deg,${f.frame} 50%,${f.lens} 50%)` : `background:${f.frame}`;
}

// ---------- studio ----------

let selected = 1; // Bexley: the most obviously "glasses" frame to start with
const finishFor = new Map<string, number>();

function setProgress(label: string, f: number) {
  $("loading-label").textContent = label;
  $("loading-bar").style.width = `${Math.round(f * 100)}%`;
}

function showError(title: string, body: string) {
  $("error-title").textContent = title;
  $("error-body").textContent = body;
  show("error");
}

let stopSession: (() => void) | null = null;

async function start() {
  show("loading");
  setProgress("Opening the camera…", 0.05);
  const stage = $("stage");
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(1); // the canvas is drawn at camera resolution
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setClearColor(0, 0);
  stage.append(renderer.domElement);
  const tracker = new FaceTracker(stage, renderer.domElement);

  try {
    await tracker.openCamera();
    setProgress("Loading face tracking…", 0.3);

    const scene = new Scene();
    const env = await new TextureLoader().loadAsync("/env/studio.jpg");
    env.mapping = EquirectangularReflectionMapping;
    env.colorSpace = SRGBColorSpace;
    const pmrem = new PMREMGenerator(renderer);
    scene.environment = pmrem.fromEquirectangular(env).texture;
    env.dispose();
    pmrem.dispose();
    scene.add(new AmbientLight(0xffffff, 0.3));
    const key = new DirectionalLight(0xffffff, 1.2);
    key.position.set(0.3, 1, 1);
    scene.add(key);

    await tracker.start();
    setProgress("Ready", 1);

    const anchor = tracker.addAnchor(168);
    const wearables = new Wearables();
    anchor.group.add(wearables.root);
    scene.add(anchor.group);
    if (tracker.occluder) scene.add(tracker.occluder);

    const resize = () => {
      const { width, height } = tracker.size;
      if (width) renderer.setSize(width, height, false);
    };
    tracker.video.addEventListener("resize", resize);
    resize();

    const hint = $("face-hint");
    tracker.onFace = (visible) => (hint.hidden = visible);

    // ----- picker -----
    const itemsEl = $("items");
    const finishesEl = $("finishes");
    itemsEl.innerHTML = "";
    const select = (index: number) => {
      selected = index;
      const item = CATALOG[index]!;
      const finish = finishFor.get(item.id) ?? 0;
      wearables.wear(item, finish);
      [...itemsEl.children].forEach((el, i) => el.setAttribute("aria-checked", String(i === index)));
      $("item-name").innerHTML = `${item.name}<small>${item.finishes[finish]!.name}</small>`;
      finishesEl.innerHTML = "";
      item.finishes.forEach((f, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "swatch";
        b.setAttribute("role", "radio");
        b.setAttribute("aria-checked", String(i === finish));
        b.setAttribute("aria-label", f.name);
        b.style.cssText = swatchStyle(item, i);
        b.onclick = () => {
          finishFor.set(item.id, i);
          select(index);
        };
        finishesEl.append(b);
      });
    };
    CATALOG.forEach((item, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "item";
      b.setAttribute("role", "radio");
      b.innerHTML = `${iconFor(item)}${item.name}`;
      b.title = item.blurb;
      b.onclick = () => select(i);
      itemsEl.append(b);
    });
    select(selected);

    renderer.setAnimationLoop(() => renderer.render(scene, tracker.camera));

    // ----- photo -----
    let photoUrl = "";
    $("shutter").onclick = async () => {
      const { width, height } = tracker.size;
      const out = document.createElement("canvas");
      out.width = width;
      out.height = height;
      const ctx = out.getContext("2d")!;
      ctx.save();
      ctx.scale(-1, 1); // match the mirrored preview
      ctx.drawImage(tracker.video, -width, 0, width, height);
      ctx.restore();
      renderer.render(scene, tracker.camera); // so the drawing buffer is current
      ctx.drawImage(renderer.domElement, 0, 0, width, height);
      const blob = await new Promise<Blob | null>((r) => out.toBlob(r, "image/jpeg", 0.92));
      if (!blob) return;
      URL.revokeObjectURL(photoUrl);
      photoUrl = URL.createObjectURL(blob);
      $<HTMLImageElement>("photo-img").src = photoUrl;
      $<HTMLAnchorElement>("photo-save").href = photoUrl;
      const file = new File([blob], `try-on-${CATALOG[selected]!.id}.jpg`, { type: "image/jpeg" });
      const share = $("photo-share");
      share.hidden = !navigator.canShare?.({ files: [file] });
      share.onclick = () => navigator.share({ files: [file], title: "Try-On Studio" }).catch(() => undefined);
      show("photo");
    };
    $("photo-back").onclick = () => show("studio");

    show("studio");
    stopSession = () => {
      renderer.setAnimationLoop(null);
      tracker.stop();
      tracker.video.remove();
      renderer.dispose();
      renderer.domElement.remove();
    };
  } catch (err) {
    tracker.stop();
    tracker.video.remove();
    renderer.dispose();
    renderer.domElement.remove();
    if (err instanceof CameraError) {
      const help = CAMERA_HELP[err.problem];
      showError(help.title, help.body);
    } else {
      console.error(err);
      showError(
        "Face tracking didn't load",
        "The tracking model is downloaded from Google's CDN the first time. Check your connection and try again.",
      );
    }
  }
}

$("start").addEventListener("click", () => void start());
$("error-retry").addEventListener("click", () => void start());
$("close").addEventListener("click", () => {
  stopSession?.();
  stopSession = null;
  show("intro");
});
