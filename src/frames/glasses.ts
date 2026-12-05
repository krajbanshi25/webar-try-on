import {
  CatmullRomCurve3,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  Shape,
  ShapeGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
} from "three";
import { bounds, lensOutline, offsetOutline, type Pt } from "../lib/outline";
import type { Finish, GlassesItem } from "./catalog";
import { tortoiseTexture } from "./textures";

// Frames are built in centimetres in "frame space": origin at the centre of
// the bridge, x across the face, y up, z towards the camera. Temples run back
// along -z to the ears.

const toVec = (pts: Pt[], mirror: boolean, dx: number) => pts.map(([x, y]) => new Vector2(mirror ? -x - dx : x + dx, y));

function frameMaterial(item: GlassesItem, finish: Finish): Material {
  if (item.material === "metal") {
    return new MeshStandardMaterial({ color: finish.frame, metalness: 1, roughness: 0.28 });
  }
  const tortoise = finish.frame === "tortoise";
  return new MeshPhysicalMaterial({
    color: tortoise ? "#ffffff" : finish.frame,
    map: tortoise ? tortoiseTexture() : null,
    roughness: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });
}

function lensMaterial(finish: Finish) {
  return new MeshPhysicalMaterial({
    color: finish.lens,
    transparent: true,
    opacity: finish.lensOpacity,
    roughness: 0.04,
    metalness: 0,
    clearcoat: 1,
    envMapIntensity: 1.6,
    depthWrite: false,
  });
}

export interface BuiltGlasses {
  group: Group;
  /** Half the overall width, for placing the temples. */
  halfWidth: number;
  dispose(): void;
}

export function buildGlasses(item: GlassesItem, finish: Finish): BuiltGlasses {
  const group = new Group();
  const frameMat = frameMaterial(item, finish);
  const lensMat = lensMaterial(finish);

  const lens = lensOutline(item.shape, item.lens);
  const lb = bounds(lens);
  // Shift so the inner edge of each lens sits half a bridge from the middle.
  const dx = item.bridge / 2 - lb.minX;
  const outer = offsetOutline(lens, item.rim);
  const ob = bounds(outer);

  const bevel = item.material === "acetate" ? Math.min(0.12, item.rim * 0.3) : item.rim * 0.45;
  for (const mirror of [false, true]) {
    // Rim: the outer outline with the lens cut out of it.
    const rimShape = new Shape(toVec(outer, mirror, dx));
    rimShape.holes.push(new Path(toVec(lens, mirror, dx)));
    const rimGeo = new ExtrudeGeometry(rimShape, {
      depth: Math.max(0.01, item.depth - 2 * bevel),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.8,
      bevelSegments: 3,
      curveSegments: 1,
    });
    rimGeo.translate(0, 0, -item.depth / 2 + bevel);
    group.add(new Mesh(rimGeo, frameMat));

    const lensGeo = new ShapeGeometry(new Shape(toVec(lens, mirror, dx)));
    const lensMesh = new Mesh(lensGeo, lensMat);
    lensMesh.position.z = -0.02;
    lensMesh.renderOrder = 5;
    group.add(lensMesh);
  }

  // Bridge between the two rims.
  const top = lb.maxY;
  const bridgeY = item.material === "acetate" ? top - 0.9 : top - 1.2;
  if (item.material === "acetate") {
    const w = item.bridge + 0.8;
    const s = new Shape();
    s.moveTo(-w / 2, bridgeY - 0.25);
    s.quadraticCurveTo(0, bridgeY + 0.15, w / 2, bridgeY - 0.25);
    s.lineTo(w / 2, bridgeY + 0.45);
    s.quadraticCurveTo(0, bridgeY + 0.75, -w / 2, bridgeY + 0.45);
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: item.depth * 0.8, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
    g.translate(0, 0, -item.depth * 0.4);
    group.add(new Mesh(g, frameMat));
  } else {
    const r = item.rim * 0.5;
    const arch = new CatmullRomCurve3([
      new Vector3(-item.bridge / 2 - 0.1, bridgeY, 0),
      new Vector3(0, bridgeY + 0.35, 0.05),
      new Vector3(item.bridge / 2 + 0.1, bridgeY, 0),
    ]);
    group.add(new Mesh(new TubeGeometry(arch, 24, r, 8), frameMat));
    if (item.doubleBridge) {
      const browY = top + item.rim * 0.2;
      const brow = new CatmullRomCurve3([
        new Vector3(-dx * 0.7, browY - 0.1, 0),
        new Vector3(0, browY + 0.05, 0.02),
        new Vector3(dx * 0.7, browY - 0.1, 0),
      ]);
      group.add(new Mesh(new TubeGeometry(brow, 32, r, 8), frameMat));
    }
    // Nose pads.
    for (const side of [-1, 1]) {
      const pad = new Mesh(new TubeGeometry(new CatmullRomCurve3([
        new Vector3(side * (item.bridge / 2 + 0.1), bridgeY - 0.2, -0.05),
        new Vector3(side * (item.bridge / 2 - 0.15), bridgeY - 0.9, -0.5),
      ]), 6, r * 0.6, 6), frameMat);
      group.add(pad);
    }
  }

  // Temples: from the hinge at the outer top of each rim back to behind the ear.
  const halfWidth = dx + ob.maxX;
  const hingeY = ob.maxY - (ob.maxY - ob.minY) * 0.28;
  for (const side of [-1, 1]) {
    const path = new CatmullRomCurve3([
      new Vector3(side * (halfWidth - 0.15), hingeY, -0.05),
      new Vector3(side * (halfWidth + 0.15), hingeY - 0.1, -1.2),
      new Vector3(side * (halfWidth + 0.35), hingeY - 0.6, -5),
      new Vector3(side * (halfWidth + 0.35), hingeY - 1.3, -8.6),
      new Vector3(side * (halfWidth + 0.1), hingeY - 2.6, -10),
    ]);
    if (item.material === "acetate") {
      const profile = new Shape();
      const tw = 0.22, th = 0.55;
      profile.moveTo(-tw / 2, -th / 2).lineTo(tw / 2, -th / 2).lineTo(tw / 2, th / 2).lineTo(-tw / 2, th / 2).closePath();
      group.add(new Mesh(new ExtrudeGeometry(profile, { steps: 48, bevelEnabled: false, extrudePath: path }), frameMat));
      // Hinge block, so the temple doesn't just poke out of the rim.
      const block = new Mesh(new ExtrudeGeometry(
        new Shape().moveTo(-0.3, -0.35).lineTo(0.3, -0.35).lineTo(0.3, 0.35).lineTo(-0.3, 0.35).closePath(),
        { depth: 0.7, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 },
      ), frameMat);
      block.position.set(side * (halfWidth - 0.25), hingeY, -0.7);
      group.add(block);
    } else {
      group.add(new Mesh(new TubeGeometry(path, 64, item.rim * 0.42, 8), frameMat));
    }
  }

  return {
    group,
    halfWidth,
    dispose() {
      group.traverse((o) => (o as Mesh).geometry?.dispose());
      frameMat.dispose();
      lensMat.dispose();
    },
  };
}
