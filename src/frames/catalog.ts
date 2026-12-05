import type { LensShape } from "../lib/outline";

export interface Finish {
  name: string;
  /** Frame colour (hex) or "tortoise" for the generated tortoiseshell pattern. */
  frame: string;
  lens: string;
  /** 0 = clear prescription lens, 1 = fully opaque. */
  lensOpacity: number;
}

export interface GlassesItem {
  kind: "glasses";
  id: string;
  name: string;
  blurb: string;
  shape: LensShape;
  material: "acetate" | "metal";
  lens: { width: number; height: number };
  bridge: number;
  /** Rim thickness, cm. */
  rim: number;
  /** Front depth, cm. */
  depth: number;
  doubleBridge?: boolean;
  finishes: Finish[];
}

export interface HatItem {
  kind: "hat";
  id: string;
  name: string;
  blurb: string;
  style: "beanie" | "panama";
  finishes: { name: string; main: string; accent: string }[];
}

export type Item = GlassesItem | HatItem;

// Sizes follow real frames: a 50-52 mm lens, 18-21 mm bridge.
export const CATALOG: Item[] = [
  {
    kind: "glasses",
    id: "harlow",
    name: "Harlow",
    blurb: "Thin round wire frame",
    shape: "round",
    material: "metal",
    lens: { width: 4.7, height: 4.5 },
    bridge: 2.0,
    rim: 0.16,
    depth: 0.16,
    finishes: [
      { name: "Gold", frame: "#c9a25c", lens: "#ffffff", lensOpacity: 0.08 },
      { name: "Silver", frame: "#c7c9cc", lens: "#ffffff", lensOpacity: 0.08 },
      { name: "Gunmetal", frame: "#4a4c50", lens: "#ffffff", lensOpacity: 0.08 },
    ],
  },
  {
    kind: "glasses",
    id: "bexley",
    name: "Bexley",
    blurb: "Chunky rectangle, acetate",
    shape: "rectangle",
    material: "acetate",
    lens: { width: 5.2, height: 3.9 },
    bridge: 1.9,
    rim: 0.62,
    depth: 0.5,
    finishes: [
      { name: "Black", frame: "#141414", lens: "#ffffff", lensOpacity: 0.08 },
      { name: "Tortoise", frame: "tortoise", lens: "#ffffff", lensOpacity: 0.08 },
      { name: "Crystal grey", frame: "#9aa0a4", lens: "#ffffff", lensOpacity: 0.08 },
    ],
  },
  {
    kind: "glasses",
    id: "mira",
    name: "Mira",
    blurb: "Cat-eye, acetate",
    shape: "cateye",
    material: "acetate",
    lens: { width: 5.1, height: 3.8 },
    bridge: 1.8,
    rim: 0.55,
    depth: 0.45,
    finishes: [
      { name: "Cherry", frame: "#7d1b22", lens: "#ffffff", lensOpacity: 0.08 },
      { name: "Black", frame: "#141414", lens: "#ffffff", lensOpacity: 0.08 },
      { name: "Milk", frame: "#e9d8cf", lens: "#ffffff", lensOpacity: 0.08 },
    ],
  },
  {
    kind: "glasses",
    id: "sol",
    name: "Sol",
    blurb: "Aviator sunglasses",
    shape: "aviator",
    material: "metal",
    lens: { width: 5.8, height: 5.0 },
    bridge: 1.5,
    rim: 0.14,
    depth: 0.14,
    doubleBridge: true,
    finishes: [
      { name: "Gold / G-15", frame: "#c9a25c", lens: "#2f3b2c", lensOpacity: 0.82 },
      { name: "Silver / grey", frame: "#c7c9cc", lens: "#2a2b2e", lensOpacity: 0.85 },
      { name: "Black / brown", frame: "#26231f", lens: "#4a3424", lensOpacity: 0.8 },
    ],
  },
  {
    kind: "hat",
    id: "beanie",
    name: "Fisherman",
    blurb: "Rib-knit beanie",
    style: "beanie",
    finishes: [
      { name: "Mustard", main: "#c48a2c", accent: "#c48a2c" },
      { name: "Navy", main: "#1f2a44", accent: "#1f2a44" },
      { name: "Rust", main: "#9a4a2b", accent: "#9a4a2b" },
    ],
  },
  {
    kind: "hat",
    id: "panama",
    name: "Panama",
    blurb: "Straw hat, ribbon band",
    style: "panama",
    finishes: [
      { name: "Natural / black", main: "#e3d3ab", accent: "#1b1b1b" },
      { name: "Natural / navy", main: "#e3d3ab", accent: "#22304f" },
      { name: "Toasted / brown", main: "#c9a873", accent: "#3b2a1c" },
    ],
  },
];
