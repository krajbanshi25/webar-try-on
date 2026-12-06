# Try-On Studio

Try on glasses and hats with your phone's front camera or a laptop webcam. Four frames and two hats, each in three finishes, fitted to your face live. Turn your head and the arms of the glasses go behind your ears; the hat brim goes round the back of your head. Take a photo and save or share it.

**Live:** [webar-try-on-kr.netlify.app](https://webar-try-on-kr.netlify.app). Works on a phone or a laptop with a webcam.

<img src="docs/demo.gif" width="260" alt="Try-On Studio on an iPhone: aviators and a straw hat fitted live to a face" />

_Recorded on an iPhone 17 with the front camera._

## What it does

- **Face tracking in the browser.** MediaPipe's face landmarker (through MindAR's face controller) gives 468 points and a head pose in real centimetres, so a 14 cm frame looks 14 cm wide on every face.
- **Occlusion.** An invisible copy of your face, plus a head-shaped volume, hides whatever should be behind you: the temples past your ears, the back of a hat brim.
- **Frames modelled in code.** No downloaded 3D models. Each lens shape is a formula (superellipses for round and rectangular, a lifted corner for the cat-eye, a teardrop for the aviator), extruded into a rim with bevels. That keeps the whole catalogue under 10 KB and makes a new frame a few lines in `src/frames/catalog.ts`.
- **Materials that read as real.** Acetate with clearcoat, a procedural tortoiseshell texture, brushed metal, tinted sunglass lenses, ribbed knit and woven straw, lit by a small studio reflection map.
- **Photo.** The shutter combines the camera frame and the 3D layer at full camera resolution. On phones it opens the share sheet; everywhere else you get a download.
- **Clear errors.** Blocked camera, insecure page, no camera, camera in use: each has its own message.

## The catalogue

| Item | Shape | Finishes |
| --- | --- | --- |
| Harlow | Round, thin metal | Gold, silver, gunmetal |
| Bexley | Rectangular acetate | Black, tortoise, crystal grey |
| Mira | Cat-eye acetate | Cherry, black, milk |
| Sol | Aviator, double bridge, tinted lenses | Gold with G-15 green, silver with grey, black with brown |
| Fisherman | Ribbed beanie | Mustard, navy, rust |
| Panama | Straw hat with ribbon band | Natural with black, natural with navy, toasted with brown |

## Tech

| | |
| --- | --- |
| Rendering | three.js r187, physically based materials, ACES tone mapping |
| Tracking | MindAR 1.2 face controller on MediaPipe Face Landmarker (wasm + GPU) |
| Build | Vite 8, TypeScript 6 (strict), ESLint, Vitest |
| Hosting | Static. Netlify config included |

```
src/
  ar/         face-tracker.ts (camera, MindAR, mirroring, layout), camera-errors.ts
  frames/     catalog.ts, glasses.ts, hats.ts, textures.ts
  scene/      wearables.ts (fitting offsets, head occluder)
  lib/        outline.ts (lens shapes, unit tested)
  ui/         dom.ts, badge.ts (keeps controls clear of Netlify's badge)
```

Like the other two projects, this uses MindAR's controller directly with my own small three.js wrapper, because MindAR's bundled helper doesn't build with current three.js.

## How to check it

There's no target image for this one: the target is your face.

1. Open the site on a phone, or on a laptop with a webcam. Tap **Start camera** and allow access.
2. Face the camera in even light, about an arm's length away. The *Look at the camera* hint disappears once your face is found.
3. Pick items from the tray. Try the round **Harlow** first, then turn your head slowly left and right and watch the arms go behind your ears.
4. Try the **Panama**, then tilt your head: the brim should stay on and tip with you.
5. Press the shutter and check the photo matches what you saw.

What makes it worse: a bright window behind you, very low light, hair or hands covering the eyebrows, and turning more than about 45° away from the camera.

## Run it locally

Requires Node 22.12 or newer.

```bash
npm install
npm run dev
```

The dev server uses HTTPS with a self-signed certificate (browsers only allow the camera on secure pages). On a phone on the same Wi-Fi, open the **Network** URL Vite prints and accept the certificate warning.

```bash
npm run build      # typecheck + production build
npm run preview    # serve dist/
npm test           # unit tests (lens outlines, camera errors)
npm run lint
npm run assets:env # re-download and resize the studio reflection map
```

## Deploy to Netlify from GitHub

1. Push this folder to its own GitHub repository.
2. In Netlify: **Add new site → Import an existing project → GitHub**, and choose the repository.
3. `netlify.toml` sets everything: build `npm run build`, publish `dist`, Node 22. Click **Deploy**.
4. Pushes to `main` redeploy; pull requests get preview links.

HTTPS is on by default on Netlify, which the camera needs. The config adds a `Permissions-Policy` that allows the camera for this site only.

On the free plan Netlify adds a small "Powered by Netlify" badge to the bottom-right corner of every page. The page can't move or restyle it, so `src/ui/badge.ts` watches for it and moves up the controls that would sit underneath. On a paid plan you can turn the badge off under **Project configuration → General**, and the layout goes back to normal by itself.

CI on GitHub Actions runs typecheck, lint, tests and a build on every push.

## Performance and privacy

- The page itself is about 160 KB gzipped. The tracker (about 760 KB gzipped) loads when you tap *Start camera*, and MediaPipe's model and wasm (about 4 MB) come from Google's CDN the first time and are cached after that.
- The renderer draws at the camera's own resolution rather than the screen's, which keeps phones cool and matches the video pixel for pixel.
- Video never leaves the device. There's no server, no analytics, and the photo is only saved if you save it.

## Known limitations

- **Tested on:** an iPhone 17 in Safari and an Android phone in Chrome, with live face tracking. Before that, every item was rendered onto two portrait photos to check position, scale and hat fit; the whole flow ran in phone-sized Chrome with a photo standing in for the camera; and the layout was checked in Safari in the iOS Simulator. Tracking depends on light, so do a quick run in the room you'll demo in.
- Fit is based on the average face from MediaPipe's model. Very wide or narrow faces may see frames slightly off in width; the offsets are in `src/scene/wearables.ts`.
- Lenses don't refract. They're tinted and reflective, which reads fine at phone size.

## Licence

Code: MIT, see [LICENSE](LICENSE). Credits for the reflection map, font and libraries are in [CREDITS.md](CREDITS.md).
