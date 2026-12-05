# Credits

The glasses and hats are modelled in code (`src/frames/`), so there are no third-party 3D models here.

## Lighting (CC0)

- [Studio Small 09](https://polyhaven.com/a/studio_small_09) by Sergej Majboroda, [Poly Haven](https://polyhaven.com), [CC0](https://polyhaven.com/license). Used as a small reflection map so the lenses and metal frames pick up highlights. Resized by `scripts/make-env.ts`.

## Fonts

- [Inter Tight](https://fonts.google.com/specimen/Inter+Tight) by Rasmus Andersson, SIL Open Font License 1.1, via Fontsource.

## Libraries and models loaded at runtime

- [three.js](https://threejs.org), MIT.
- [MindAR](https://github.com/hiukim/mind-ar-js) by HiuKim Yuen, MIT. The face controller and its pose estimate.
- [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) by Google, Apache 2.0. Its wasm runtime and model are downloaded from Google's CDN on first use.
