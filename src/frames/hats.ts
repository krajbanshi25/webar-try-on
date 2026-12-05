import {
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  RingGeometry,
  Vector2,
} from "three";
import type { HatItem } from "./catalog";
import { ribBump, strawTexture } from "./textures";

// Hats are lathe-turned profiles, then squashed to a head's oval
// (narrower side to side than front to back). Origin is the centre of the
// hat's opening, y up. Units are centimetres.

const HEAD_X = 8.1; // half-width of the opening
const HEAD_Z = 10.2; // half-depth of the opening

function oval<T extends Mesh>(mesh: T, r: number): T {
  mesh.scale.set(HEAD_X / r, 1, HEAD_Z / r);
  return mesh;
}

export interface BuiltHat {
  group: Group;
  dispose(): void;
}

export function buildHat(item: HatItem, finish: HatItem["finishes"][number]): BuiltHat {
  const group = new Group();
  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  if (item.style === "beanie") {
    const bump = keep(ribBump());
    const knit = keep(new MeshStandardMaterial({ color: finish.main, roughness: 0.95, bumpMap: bump, bumpScale: 1.2, side: DoubleSide }));
    const R = 9;
    // Body: from the bottom of the turn-up to the crown.
    const body: Vector2[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const angle = t * Math.PI * 0.5;
      body.push(new Vector2(R * Math.cos(angle) * (1 - 0.03 * t), 4.2 + 8.2 * Math.sin(angle)));
    }
    body.unshift(new Vector2(R, 0));
    group.add(oval(new Mesh(keep(new LatheGeometry(body, 64)), knit), R));
    // Turn-up cuff, a little proud of the body.
    const cuff = [new Vector2(R + 0.15, -0.3), new Vector2(R + 0.6, 0.2), new Vector2(R + 0.65, 4.6), new Vector2(R + 0.1, 5.0)];
    group.add(oval(new Mesh(keep(new LatheGeometry(cuff, 64)), knit), R));
  } else {
    const straw = keep(strawTexture(finish.main));
    const strawMat = keep(new MeshStandardMaterial({ color: "#ffffff", map: straw, bumpMap: straw, bumpScale: 0.6, roughness: 0.9, side: DoubleSide }));
    const ribbon = keep(new MeshStandardMaterial({ color: finish.accent, roughness: 0.55 }));
    const R = 9;
    // Crown with a centre dent.
    const crown = [
      new Vector2(R, 0),
      new Vector2(R - 0.3, 5),
      new Vector2(R - 0.9, 9.2),
      new Vector2(R - 2.2, 10.4),
      new Vector2(4.5, 10.6),
      new Vector2(3, 9.6),
      new Vector2(0.01, 9.4),
    ];
    group.add(oval(new Mesh(keep(new LatheGeometry(crown, 64)), strawMat), R));
    const band = oval(new Mesh(keep(new CylinderGeometry(R - 0.05, R + 0.02, 2.4, 64, 1, true)), ribbon), R);
    band.position.y = 1.5;
    group.add(band);
    // Brim: a flat ring that tips down a touch at the front and back.
    const brim = new Mesh(keep(new RingGeometry(R - 0.2, R + 6.5, 72, 4)), strawMat);
    brim.rotation.x = -Math.PI / 2;
    brim.scale.set(HEAD_X / R, HEAD_Z / R, 1);
    brim.position.y = 0.1;
    const pos = brim.geometry.attributes.position!;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const r = Math.hypot(x, y);
      const out = Math.max(0, r - R) / 6.5;
      // In ring space y becomes -z after the rotation, so |y| is front/back.
      pos.setZ(i, -out * out * (0.6 + 1.6 * Math.abs(y / r)));
    }
    pos.needsUpdate = true;
    brim.geometry.computeVertexNormals();
    group.add(brim);
  }

  return {
    group,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
