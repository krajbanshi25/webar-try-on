import { BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicMaterial, PerspectiveCamera } from "three";
import { CameraError, classifyCameraError } from "./camera-errors";

// Replaces MindAR's MindARThree face wrapper, which can't be bundled with a
// current three.js (it imports the removed `sRGBEncoding`). MindAR's face
// controller still does the work: MediaPipe's face landmarker plus a metric
// pose estimate. Units out of it are centimetres.

interface FaceEstimate {
  metricLandmarks: number[][];
  faceMatrix: number[];
  faceScale: number;
}

interface FaceController {
  onUpdate: ((d: { hasFace: boolean; estimateResult?: FaceEstimate }) => void) | null;
  setup(flipFace: boolean): Promise<void>;
  onInputResized(input: HTMLVideoElement): void;
  getCameraParams(): { fov: number; aspect: number; near: number; far: number };
  dummyRun(input: HTMLVideoElement): Promise<void>;
  processVideo(input: HTMLVideoElement): void;
  stopProcessVideo(): void;
  createThreeFaceGeometry(three: { BufferGeometry: typeof BufferGeometry; BufferAttribute: typeof BufferAttribute }): BufferGeometry;
  getLandmarkMatrix(index: number): number[];
}

export interface FaceAnchor {
  readonly landmark: number;
  readonly group: Group;
}

export class FaceTracker {
  readonly camera = new PerspectiveCamera();
  readonly video: HTMLVideoElement;
  readonly anchors: FaceAnchor[] = [];
  /** Invisible copy of the face that hides whatever should be behind it (temples, the back of a hat). */
  occluder: Mesh | null = null;
  onFace: ((visible: boolean) => void) | null = null;

  private controller: FaceController | null = null;
  private readonly container: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private resizeObserver: ResizeObserver | null = null;
  private hasFace = false;

  constructor(container: HTMLElement, canvas: HTMLCanvasElement) {
    this.container = container;
    this.canvas = canvas;
    this.video = document.createElement("video");
    this.video.setAttribute("playsinline", "");
    this.video.muted = true;
    this.video.autoplay = true;
    this.video.className = "camera-feed";
    container.prepend(this.video);
  }

  addAnchor(landmark: number): FaceAnchor {
    const group = new Group();
    group.matrixAutoUpdate = false;
    group.visible = false;
    const anchor = { landmark, group };
    this.anchors.push(anchor);
    return anchor;
  }

  async openCamera(): Promise<void> {
    if (!window.isSecureContext) throw new CameraError("insecure");
    if (!navigator.mediaDevices?.getUserMedia) throw new CameraError("unsupported");
    try {
      this.video.srcObject = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
    } catch (err) {
      throw new CameraError(classifyCameraError(err), err);
    }
    await new Promise<void>((resolve) => {
      if (this.video.readyState >= 1) resolve();
      else this.video.addEventListener("loadedmetadata", () => resolve(), { once: true });
    });
    await this.video.play().catch(() => undefined);
  }

  /** Loads MediaPipe (wasm + model, ~4 MB the first time) and starts tracking. */
  async start(): Promise<void> {
    const { Controller } = (await import("mind-ar/dist/mindar-face.prod.js")) as unknown as {
      Controller: new (o: { filterMinCF?: number; filterBeta?: number }) => FaceController;
    };
    // MindAR's default One Euro filter settings work well for faces.
    const controller = new Controller({});
    this.controller = controller;

    this.occluder = new Mesh(
      controller.createThreeFaceGeometry({ BufferGeometry, BufferAttribute }),
      new MeshBasicMaterial({ colorWrite: false }),
    );
    this.occluder.matrixAutoUpdate = false;
    this.occluder.renderOrder = -1;
    this.occluder.frustumCulled = false;

    controller.onUpdate = ({ hasFace, estimateResult }) => {
      if (hasFace !== this.hasFace) {
        this.hasFace = hasFace;
        this.onFace?.(hasFace);
      }
      for (const a of this.anchors) a.group.visible = hasFace;
      if (this.occluder) this.occluder.visible = hasFace;
      if (!hasFace || !estimateResult) return;
      for (const a of this.anchors) {
        a.group.matrix.set(...(controller.getLandmarkMatrix(a.landmark) as Parameters<typeof a.group.matrix.set>));
        a.group.matrixWorldNeedsUpdate = true;
      }
      this.occluder?.matrix.set(...(estimateResult.faceMatrix as Parameters<Mesh["matrix"]["set"]>));
    };

    this.syncSize();
    await controller.setup(true); // mirror, because the selfie view is mirrored
    await controller.dummyRun(this.video);
    this.syncSize();
    controller.processVideo(this.video);

    this.resizeObserver = new ResizeObserver(() => this.layout());
    this.resizeObserver.observe(this.container);
    this.video.addEventListener("resize", () => this.syncSize());
  }

  stop() {
    this.controller?.stopProcessVideo();
    this.resizeObserver?.disconnect();
    (this.video.srcObject as MediaStream | null)?.getTracks().forEach((t) => t.stop());
    this.video.srcObject = null;
  }

  /** The renderer draws at the camera's resolution; CSS then scales both together. */
  get size() {
    return { width: this.video.videoWidth, height: this.video.videoHeight };
  }

  private syncSize() {
    const { video, controller, camera } = this;
    if (!controller || !video.videoWidth) return;
    video.width = video.videoWidth;
    video.height = video.videoHeight;
    controller.onInputResized(video);
    const p = controller.getCameraParams();
    camera.fov = p.fov;
    camera.aspect = p.aspect;
    camera.near = p.near;
    camera.far = p.far;
    camera.updateProjectionMatrix();
    this.layout();
  }

  /** object-fit: cover for the video, and the same box for the canvas. */
  private layout() {
    const { video, canvas, container } = this;
    if (!video.videoWidth) return;
    const cw = container.clientWidth, ch = container.clientHeight;
    const ratio = video.videoWidth / video.videoHeight;
    const vw = ratio > cw / ch ? ch * ratio : cw;
    const vh = ratio > cw / ch ? ch : cw / ratio;
    const box = { width: `${vw}px`, height: `${vh}px`, left: `${(cw - vw) / 2}px`, top: `${(ch - vh) / 2}px` };
    Object.assign(video.style, box, { transform: "scaleX(-1)" });
    Object.assign(canvas.style, box);
  }
}
