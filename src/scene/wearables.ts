import { Group, Mesh, MeshBasicMaterial, SphereGeometry } from "three";
import type { Item } from "../frames/catalog";
import { buildGlasses } from "../frames/glasses";
import { buildHat } from "../frames/hats";

// Where things sit relative to MindAR landmark 168 (the bridge of the nose,
// between the eyes), in the canonical face's centimetres.
const GLASSES_OFFSET = { x: 0, y: -0.3, z: 0.75 };
const HAT_OFFSET = { x: 0, y: 1.6, z: -10.3 };
const HAT_TILT = -0.2; // radians; hats sit further back than straight up

// MindAR's landmark anchors are scaled by the estimated face size, so one unit
// is roughly one face width (about 16 cm on an average adult) rather than a
// centimetre. Dividing by that keeps everything here in real centimetres, while
// still growing and shrinking with the face in front of the camera.
const ANCHOR_UNITS_PER_CM = 1 / 16;

/**
 * Holds whatever is being worn, attached to the nose-bridge anchor, plus a
 * rough invisible head shape so the far side of a hat brim and the ends of
 * the temples disappear behind the head instead of floating in front of it.
 */
export class Wearables {
  readonly root = new Group();
  private current: { group: Group; dispose(): void } | null = null;

  constructor() {
    this.root.scale.setScalar(ANCHOR_UNITS_PER_CM);
    const head = new Mesh(new SphereGeometry(1, 32, 24), new MeshBasicMaterial({ colorWrite: false }));
    // Sized to fill the hat opening, but with its front kept behind the
    // lenses (which sit 0.75 cm in front of the bridge of the nose).
    head.scale.set(8.0, 9.8, 10.2);
    head.position.set(0, 0.5, -10.5);
    head.renderOrder = -1;
    this.root.add(head);
  }

  wear(item: Item, finishIndex: number) {
    this.current?.dispose();
    if (this.current) this.root.remove(this.current.group);
    if (item.kind === "glasses") {
      const built = buildGlasses(item, item.finishes[finishIndex]!);
      built.group.position.set(GLASSES_OFFSET.x, GLASSES_OFFSET.y, GLASSES_OFFSET.z);
      this.current = built;
    } else {
      const built = buildHat(item, item.finishes[finishIndex]!);
      built.group.position.set(HAT_OFFSET.x, HAT_OFFSET.y, HAT_OFFSET.z);
      built.group.rotation.x = HAT_TILT;
      this.current = built;
    }
    this.root.add(this.current.group);
  }
}
