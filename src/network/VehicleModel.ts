import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { ecus } from "./Scenarios";
type V = [number, number, number];
const pi = Math.PI;
const rubber = 0x182028,
  alloy = 0xb1c4d2,
  dark = 0x374650,
  slate = 0x627582,
  white = 0xe7f2fc,
  body = 0xaebfca,
  trim = 0x23303c;

// Bake transforms and per-part colors once. Each finish renders in a single draw.
class Parts {
  pieces: T.BufferGeometry[] = [];
  put(
    g: T.BufferGeometry,
    color: number,
    p: V = [0, 0, 0],
    rotation: V = [0, 0, 0],
  ) {
    if (g.index) {
      const flat = g.toNonIndexed();
      g.dispose();
      g = flat;
    }
    g.deleteAttribute("uv");
    g.applyQuaternion(
      new T.Quaternion().setFromEuler(new T.Euler(...rotation)),
    ).translate(...p);
    g.computeVertexNormals();
    const n = g.attributes.position.count,
      colors = new Float32Array(n * 3),
      c = new T.Color(color);
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    this.pieces.push(g);
  }
  box(p: V, size: V, c: number, r?: V) {
    this.put(new T.BoxGeometry(...size), c, p, r);
  }
  cylinder(
    p: V,
    r: number,
    h: number,
    c: number,
    rotation: V = [0, 0, 0],
    n = 16,
  ) {
    this.put(new T.CylinderGeometry(r, r, h, n), c, p, rotation);
  }
  ring(p: V, r: number, t: number, c: number, rotation: V = [0, 0, 0]) {
    this.put(new T.TorusGeometry(r, t, 6, 36), c, p, rotation);
  }
  tube(points: V[], r: number, c: number) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    this.put(
      new T.TubeGeometry(path, Math.max(5, points.length * 3), r, 6, false),
      c,
    );
  }
  quad(a: V, b: V, c: V, d: V, color: number) {
    const g = new T.BufferGeometry();
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3),
    );
    this.put(g, color);
  }
  build(parent: T.Group, material: T.Material) {
    const geo = mergeGeometries(this.pieces);
    this.pieces.forEach((p) => p.dispose());
    this.pieces = [];
    const mesh = new T.Mesh(geo, material);
    parent.add(mesh);
    return mesh;
  }
}
function wheel(parts: Parts, x: number, s: number) {
  const center: V = [x, 0.395, s * 0.954],
    axis: V = [pi / 2, 0, 0];
  parts.cylinder(center, 0.385, 0.265, rubber, axis, 36);
  for (const dz of [-0.1, -0.05, 0, 0.05, 0.1])
    parts.ring([x, 0.395, s * (0.954 + dz)], 0.383, 0.012, trim);
  parts.ring([x, 0.395, s * 1.08], 0.333, 0.053, rubber);
  parts.cylinder([x, 0.395, s * 1.09], 0.298, 0.015, dark, axis, 32);
  parts.cylinder([x, 0.395, s * 1.1], 0.21, 0.014, slate, axis, 28);
  parts.box([x + 0.16, 0.395, s * 1.117], [0.077, 0.19, 0.025], 0xa54b27);
  parts.ring([x, 0.395, s * 1.124], 0.29, 0.013, alloy);
  for (let j = 0; j < 10; j++) {
    const a = (j * pi) / 5;
    parts.box(
      [x + 0.165 * Math.cos(a), 0.395 + 0.165 * Math.sin(a), s * 1.125],
      [0.253, 0.035, 0.033],
      j % 2 ? slate : alloy,
      [0, 0, a + 0.17],
    );
  }
  parts.cylinder([x, 0.395, s * 1.15], 0.077, 0.025, trim, axis);
  parts.cylinder([x, 0.395, s * 1.166], 0.042, 0.012, white, axis);
}
function internals(p: Parts, lit: Parts) {
  p.box([0, 0.265, 0], [4.64, 0.11, 1.57], trim);
  for (const s of [-1, 1]) {
    p.box([0, 0.385, 0.85 * s], [4.95, 0.155, 0.112], slate);
    p.box([0.08, 0.33, s * 0.96], [2.68, 0.1, 0.09], alloy);
    p.box([0.13, 0.43, s * 0.82], [2.37, 0.056, 0.045], white);
    for (const x of [-1.68, 1.68]) {
      wheel(p, x, s);
      p.cylinder([x, 0.47, 0], 0.051, 1.8, slate, [pi / 2, 0, 0]);
      p.cylinder([x, 0.59, s * 0.8], 0.071, 0.37, alloy);
      for (let i = 0; i < 6; i++)
        p.ring([x, 0.48 + i * 0.045, s * 0.8], 0.086, 0.013, slate, [
          pi / 2,
          0,
          0,
        ]);
    }
    for (const x of [0.12, 1.15]) {
      p.box([x, 0.51, s * 0.46], [0.59, 0.18, 0.56], dark);
      p.box(
        [x + 0.26, 0.79, s * 0.46],
        [0.16, 0.59, 0.56],
        dark,
        [0, 0, -0.16],
      );
      p.box([x + 0.17, 0.8, s * 0.46], [0.06, 0.5, 0.41], slate, [0, 0, -0.16]);
      p.box([x + 0.32, 1.16, s * 0.46], [0.145, 0.19, 0.32], trim);
      for (const z of [-0.19, 0.19])
        p.box([x, 0.6, s * 0.46 + z], [0.59, 0.08, 0.07], slate);
    }
  }
  for (const x of [-2.38, -1.05, 0.83, 1.66, 2.35])
    p.box([x, 0.34, 0], [0.084, 0.14, 1.82], slate);
  // Radiator, engine cover, four intake runners and transmission.
  p.box([-2.27, 0.59, 0], [0.105, 0.49, 1.41], dark);
  for (let i = 0; i < 17; i++)
    p.box([-2.33, 0.59, -0.65 + i * 0.08], [0.04, 0.41, 0.025], slate);
  p.box([-1.64, 0.55, 0], [0.83, 0.42, 1.1], slate);
  p.box([-1.62, 0.805, -0.065], [0.51, 0.13, 0.9], trim);
  for (let j = 0; j < 4; j++) {
    const z = -0.33 + j * 0.18;
    p.tube(
      [
        [-1.75, 0.82, z],
        [-1.66, 0.908, z],
        [-1.46, 0.918, z],
        [-1.28, 0.78, z],
        [-1.25, 0.63, z],
      ],
      0.052,
      alloy,
    );
  }
  p.box([-1.86, 0.884, -0.08], [0.048, 0.024, 0.72], 0x70b2c1);
  for (let i = 0; i < 8; i++)
    p.cylinder(
      [-1.23 + i * 0.055, 0.49, -0.38],
      0.214 - i * 0.012,
      0.045,
      i % 2 ? slate : alloy,
      [0, 0, pi / 2],
    );
  p.box([-0.85, 0.83, 0], [0.32, 0.21, 1.71], dark);
  p.box([-0.86, 1.04, 0.465], [0.133, 0.233, 0.47], trim, [0, 0, -0.24]);
  lit.box([-0.786, 1.065, 0.465], [0.01, 0.16, 0.423], 0x79d7ff, [0, 0, -0.24]);
  p.box([-0.68, 1, -0.07], [0.092, 0.31, 0.44], rubber, [0, 0, -0.26]);
  lit.box(
    [-0.622, 1.008, -0.07],
    [0.014, 0.256, 0.387],
    0x49c5f5,
    [0, 0, -0.26],
  );
  p.tube(
    [
      [-1.28, 0.4, 0.53],
      [-0.95, 0.74, 0.53],
      [-0.445, 1, 0.53],
    ],
    0.044,
    alloy,
  );
  p.ring([-0.435, 1, 0.53], 0.197, 0.024, rubber, [0, 1.21, 0]);
  p.box([-0.433, 1, 0.53], [0.05, 0.05, 0.37], alloy);
  p.cylinder([-0.411, 1, 0.53], 0.08, 0.063, trim, [0, 0, 1.21]);
  p.box([0.07, 0.623, 0], [0.85, 0.13, 0.236], dark);
  p.box([1.936, 0.51, 0], [0.56, 0.25, 1.09], slate);
  for (const n of ecus) {
    const [x, y, z] = n.p as V;
    const size = ["gw", "bcm", "esc"].includes(n.id) ? 0.226 : 0.154;
    p.box([x, y - 0.005, z], [size, 0.08, size * 0.84], rubber);
    p.box([x, y + 0.04, z], [size * 0.91, 0.022, size * 0.78], alloy);
    for (let i = -2; i <= 2; i++)
      p.box(
        [x + i * size * 0.14, y + 0.058, z],
        [0.011, 0.021, size * 0.69],
        dark,
      );
    p.box([x + size * 0.55, y, z], [0.046, 0.048, size * 0.56], 0xcea468);
  }
}
// Longitudinal stations [x, half width, hood/belt, roof, half roof width, sill].
// Raise the lower edge around the tyres to leave wheel arches in the shell.
const profile = [
  [-2.63, 0.74, 0.68, 0.72, 0.57, 0.29],
  [-2.54, 0.934, 0.755, 0.798, 0.69, 0.215],
  [-2.265, 1.014, 0.826, 0.87, 0.79, 0.21],
  [-2.14, 1.045, 0.85, 0.9, 0.81, 0.5],
  [-2.015, 1.06, 0.889, 0.93, 0.812, 0.719],
  [-1.84, 1.07, 0.915, 0.962, 0.814, 0.828],
  [-1.68, 1.07, 0.94, 0.98, 0.82, 0.855],
  [-1.5, 1.06, 0.95, 0.995, 0.82, 0.818],
  [-1.34, 1.05, 0.968, 1.01, 0.84, 0.708],
  [-1.215, 1.04, 0.98, 1.025, 0.844, 0.51],
  [-1.14, 1.025, 0.98, 1.032, 0.85, 0.216],
  [-0.99, 1.015, 0.981, 1.042, 0.854, 0.204],
  [-0.34, 1.003, 1.008, 1.49, 0.77, 0.202],
  [-0.105, 1, 1.017, 1.567, 0.742, 0.2],
  [0.45, 1, 1.031, 1.582, 0.735, 0.2],
  [0.98, 1.01, 1.045, 1.529, 0.74, 0.214],
  [1.14, 1.03, 1.05, 1.48, 0.747, 0.22],
  [1.215, 1.045, 1.052, 1.45, 0.752, 0.51],
  [1.34, 1.057, 1.056, 1.396, 0.756, 0.71],
  [1.5, 1.065, 1.06, 1.32, 0.76, 0.82],
  [1.68, 1.07, 1.064, 1.239, 0.77, 0.855],
  [1.84, 1.068, 1.064, 1.167, 0.78, 0.824],
  [2.015, 1.05, 1.055, 1.11, 0.8, 0.71],
  [2.14, 1.02, 1.054, 1.09, 0.806, 0.51],
  [2.25, 1.01, 1.05, 1.078, 0.8, 0.244],
  [2.51, 0.94, 1.02, 1.055, 0.755, 0.283],
  [2.57, 0.89, 0.948, 0.985, 0.721, 0.345],
];
function shell(p: Parts, glass: Parts, lights: Parts) {
  for (const s of [-1, 1]) {
    const rows = profile.map(([x, w, h, r, z, b]): V[] => [
      [x, b, s * (w - 0.04)],
      [x, b + (h - b) * 0.39, s * w],
      [x, h - 0.055, s * w],
      [x, h, s * (w - 0.056)],
      [x, r - 0.032, z * s],
      [x, r, z * 0.8 * s],
      [x, r + 0.017, 0],
    ]);
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1],
        b = rows[i];
      for (let j = 0; j < 6; j++) {
        const isGlass =
          (j === 3 && i >= 12 && i <= 21) ||
          (j >= 4 && (i === 12 || i === 13 || (i >= 16 && i <= 22)));
        const mat = isGlass ? glass : p;
        mat.quad(
          a[j],
          a[j + 1],
          b[j + 1],
          b[j],
          isGlass ? 0x42627a : j === 0 ? 0x788998 : j === 2 ? 0xdde9f3 : body,
        );
      }
    }
    for (const i of [0, rows.length - 1]) {
      const [x, , , , , y] = profile[i],
        a = rows[i];
      for (let j = 0; j < 6; j++)
        p.quad([x, y, 0], a[j], a[j + 1], [x, y, 0], j < 2 ? dark : body);
    }
    for (const j of [0, 2, 3])
      p.tube(
        rows.map((r) => r[j]),
        j === 0 ? 0.017 : 0.009,
        j === 2 ? white : slate,
      );
    p.tube(
      rows.slice(11, 23).map((r) => r[4]),
      0.025,
      alloy,
    );
    for (const i of [11, 14, 21])
      p.tube([rows[i][3], rows[i][4]], i === 14 ? 0.04 : 0.025, trim);
    for (const i of [11, 14, 16]) p.tube(rows[i].slice(0, 4), 0.007, trim);
    for (const x of [0.24, 1.04])
      p.box([x, 0.91, 1.013 * s], [0.175, 0.033, 0.023], trim);
    p.tube(
      [
        [-0.89, 1, 0.934 * s],
        [-0.78, 1.05, 1.17 * s],
      ],
      0.035,
      trim,
    );
    p.box([-0.75, 1.073, 1.17 * s], [0.175, 0.105, 0.176], alloy, [
      0,
      0.24 * s,
      0,
    ]);
    const strip: V[] = [
      [-2.644, 0.64, 0.402 * s],
      [-2.572, 0.707, 0.817 * s],
      [-2.394, 0.747, 0.975 * s],
    ];
    p.tube(strip, 0.066, trim);
    lights.tube(
      strip.map(([x, y, z]): V => [x - 0.035, y + 0.015, z + 0.037 * s]),
      0.024,
      0xc0efff,
    );
    lights.tube(
      [
        [-2.585, 0.54, s * 0.857],
        [-2.58, 0.36, s * 0.87],
      ],
      0.019,
      white,
    );
    lights.tube(
      [
        [2.58, 0.887, 0.337 * s],
        [2.57, 0.894, 0.79 * s],
        [2.39, 0.909, 0.97 * s],
      ],
      0.03,
      0xeb4851,
    );
  }
  p.box([-2.637, 0.422, 0], [0.067, 0.224, 1.268], trim);
  for (let i = 0; i < 4; i++)
    p.box([-2.678, 0.336 + 0.052 * i, 0], [0.014, 0.014, 1.22], slate);
  p.box([-2.68, 0.589, 0], [0.035, 0.058, 0.16], white);
  p.box([2.569, 0.515, 0], [0.073, 0.162, 1.33], trim);
}
export function vehicle(parent: T.Group) {
  const inside = new Parts(),
    lit = new Parts(),
    paint = new Parts(),
    glass = new Parts(),
    lamps = new Parts();
  internals(inside, lit);
  shell(paint, glass, lamps);
  inside.build(
    parent,
    new T.MeshPhongMaterial({ vertexColors: true, shininess: 21 }),
  );
  lit.build(parent, new T.MeshBasicMaterial({ vertexColors: true }));
  const coat = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    shininess: 48,
    forceSinglePass: true,
  });
  const windowMat = coat.clone();
  const skins = paint.build(parent, coat);
  glass.build(parent, windowMat).renderOrder = 2;
  const drl = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  lamps.build(parent, drl).renderOrder = 3;
  const outline = new T.LineSegments(
    new T.EdgesGeometry(skins.geometry, 32),
    new T.LineBasicMaterial({
      color: 0xc8e4ff,
      transparent: true,
      depthWrite: false,
    }),
  );
  const wire = new T.LineSegments(
    new T.WireframeGeometry(skins.geometry),
    new T.LineBasicMaterial({
      color: 0x9dc8ea,
      transparent: true,
      depthWrite: false,
    }),
  );
  parent.add(outline, wire);
  return (amount: number) => {
    const f = amount / 100;
    coat.opacity = (1 - f) ** 2;
    coat.depthWrite = f < 0.08;
    windowMat.opacity = 0.86 * (1 - f) ** 2;
    outline.material.opacity = f * 0.38;
    wire.material.opacity = Math.max(0, (f - 0.72) / 0.28) * 0.44;
    wire.visible = f > 0.72;
    drl.opacity = 1 - f * 0.64;
  };
}
