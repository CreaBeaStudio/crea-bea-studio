// Save this file as lib/swatchShapes.ts
//
// [crea-bea-studio]
//
// Swatch shapes for the PAID download. Each shape replaces the small swatch
// rectangle; (0,0) is the punch hole. 1 unit = half of the swatch height.

export type SwatchShape = "rectangle" | "heart" | "star" | "cloud" | "flower" | "butterfly" | "cat";

export const SWATCH_SHAPES: SwatchShape[] = ["rectangle", "heart", "star", "cloud", "flower", "butterfly", "cat"];
export const SHAPE_SURCHARGE_EUR = 0.5;

type P = [number, number];
type Seg = P[]; // 1 point = straight line, 3 points = curve
type Path = { start: P; segs: Seg[] };

function mirrored(start: P, right: P[][]): Path {
  // right half from top to bottom; the left half is its mirror image
  const points: P[] = [start, ...right.map((s) => s[s.length - 1])];
  const left: Seg[] = [];
  for (let i = right.length - 1; i >= 0; i--) {
    const s = right[i];
    const m = (p: P): P => [-p[0], p[1]];
    left.push(s.length === 3 ? [m(s[1]), m(s[0]), m(points[i])] : [m(points[i])]);
  }
  return { start, segs: [...right, ...left] };
}

function polar(r: number, deg: number): P {
  const a = (deg * Math.PI) / 180;
  return [r * Math.cos(a), r * Math.sin(a)];
}

function paths(shape: SwatchShape): Path[] {
  if (shape === "heart") {
    return [mirrored([0, -0.55], [
      [[0.2, -1.05], [1.15, -1.15], [1.15, -0.3]],
      [[1.15, 0.3], [0.45, 0.7], [0, 1]],
    ])];
  }
  if (shape === "star") {
    const pts = Array.from({ length: 10 }, (_, i) => polar(i % 2 ? 0.55 : 1.08, -90 + i * 36));
    return [{ start: pts[0], segs: pts.slice(1).map((p) => [p]) }];
  }
  if (shape === "cloud") {
    return [{ start: [-0.7, 0.7], segs: [
      [[-1.35, 0.7], [-1.4, -0.2], [-0.8, -0.25]],
      [[-0.9, -0.9], [-0.1, -1.05], [0.15, -0.6]],
      [[0.45, -0.95], [1.05, -0.7], [0.9, -0.2]],
      [[1.4, -0.15], [1.35, 0.7], [0.7, 0.7]],
      [[-0.7, 0.7]],
    ] }];
  }
  if (shape === "flower") {
    return [0, 1, 2, 3, 4, 5].map((i) => {
      const a = -90 + i * 60;
      return { start: polar(0.31, a - 30), segs: [
        [polar(1.38, a - 30), polar(1.38, a + 30), polar(0.31, a + 30)],
      ] };
    });
  }
  if (shape === "butterfly") {
    return [mirrored([0, -0.45], [
      [[0.35, -1.15], [1.35, -1.15], [1.2, -0.45]],
      [[1.15, -0.05], [0.9, 0.1], [0.55, 0.15]],
      [[1.15, 0.35], [0.95, 1], [0.5, 0.95]],
      [[0.25, 0.9], [0.1, 0.7], [0, 0.5]],
    ])];
  }
  // cat face, outline only
  return [mirrored([0, -0.65], [
    [[0.2, -0.65], [0.35, -0.62], [0.48, -0.57]],
    [[0.95, -1]],
    [[1.05, -0.75], [1.05, -0.45], [1, -0.25]],
    [[1.15, 0], [1.2, 0.15], [1.2, 0.3]],
    [[1.2, 0.75], [0.7, 0.95], [0, 0.95]],
  ])];
}

type ShapeDoc = {
  rect(x: number, y: number, w: number, h: number): unknown;
  moveTo(x: number, y: number): unknown;
  lineTo(x: number, y: number): unknown;
  curveTo(a: number, b: number, c: number, d: number, e: number, f: number): unknown;
  close(): unknown;
  stroke(): unknown;
};

export function drawSwatchShape(doc: ShapeDoc, shape: SwatchShape, x: number, y: number, w: number, h: number) {
  if (shape === "rectangle") {
    doc.rect(x, y, w, h);
    return;
  }
  const cx = x + w / 2;
  const cy = y + h / 2;
  const u = Math.min(w / 2.5, h / 2.1);
  const X = (p: P) => cx + p[0] * u;
  const Y = (p: P) => cy + p[1] * u;
  for (const path of paths(shape)) {
    doc.moveTo(X(path.start), Y(path.start));
    for (const s of path.segs) {
      if (s.length === 1) doc.lineTo(X(s[0]), Y(s[0]));
      else doc.curveTo(X(s[0]), Y(s[0]), X(s[1]), Y(s[1]), X(s[2]), Y(s[2]));
    }
    if (shape !== "flower") doc.close();
    doc.stroke();
  }
}
