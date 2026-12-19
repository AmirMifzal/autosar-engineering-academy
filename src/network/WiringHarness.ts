import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import config from "./network.json" with { type: "json" };
import {
  ecus,
  edges,
  buses,
  connections,
  colors,
  route,
  messages,
  type Bus,
  type Filter,
  type Stage,
} from "./Scenarios";

const coords: Record<string, number[]> = {
  ...config.junctions,
  ...Object.fromEntries(ecus.map((n) => [n.id, n.p])),
};
const vector = (p: number[]) => new T.Vector3().fromArray(p);
const curves = edges.map(
  (e) =>
    new T.CatmullRomCurve3([coords[e.a], ...e.via, coords[e.b]].map(vector)),
);
const tracks = Object.fromEntries(
  Object.entries(messages).map(([key, m]) => [
    key,
    m.to.map((id) => {
      const segments = route(m.bus, m.from, id).map((h) => ({
        ...h,
        length: curves[h.index].getLength(),
      }));
      const length = segments.reduce((sum, h) => sum + h.length, 0);
      return (f: number, out: T.Vector3) => {
        let d = length * f;
        for (const h of segments) {
          if (d <= h.length || h === segments.at(-1)) {
            const t = T.MathUtils.clamp(d / h.length, 0, 1);
            return curves[h.index].getPointAt(h.reverse ? 1 - t : t, out);
          }
          d -= h.length;
        }
        return out;
      };
    }),
  ]),
);
export type Hit = { id: string; packet: boolean; mesh: T.Mesh };
export function cables(parent: T.Group) {
  return buses.map((bus) => {
    const pair = [0.015, 0.043].map((radius, i) => {
      const pieces = curves.flatMap((c, j) =>
        edges[j].bus === bus
          ? [new T.TubeGeometry(c, 26, radius, 6, false)]
          : [],
      );
      const merged = mergeGeometries(pieces);
      pieces.forEach((g) => g.dispose());
      const material = new T.MeshBasicMaterial({
        color: colors[bus],
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      if (bus === "CAN" && !i) material.color.set("#3aee90");
      const mesh = new T.Mesh(merged, material);
      mesh.renderOrder = i ? 4 : 5;
      parent.add(mesh);
      return material;
    });
    return { bus, pair };
  });
}
export function harness(parent: T.Group) {
  const lines = cables(parent);
  const hits: Hit[] = [];
  const target = new T.SphereGeometry(1, 10, 7),
    invisible = new T.MeshBasicMaterial({ visible: false });
  function hit(id: string, p: T.Vector3, packet = false) {
    const mesh = new T.Mesh(target, invisible);
    mesh.position.copy(p);
    mesh.visible = false;
    parent.add(mesh);
    const h = { id, packet, mesh };
    hits.push(h);
    return h;
  }
  const markers = ecus.map((n) => hit(n.id, vector(n.p)));
  const createOrb = (radius: number, order: number, opacity = 1) => {
    const mat = new T.MeshBasicMaterial({
      transparent: true,
      opacity,
      depthTest: false,
      depthWrite: false,
    });
    const ball = new T.Mesh(new T.SphereGeometry(radius, 12, 8), mat);
    ball.renderOrder = order;
    parent.add(ball);
    return ball;
  };
  const packets = Array.from(
    { length: Math.max(...Object.values(messages).map((m) => m.to.length)) },
    () => ({
      target: hit("", new T.Vector3(), true),
      core: createOrb(0.049, 9),
      rim: createOrb(0.078, 8),
      halo: createOrb(0.137, 7, 0.29),
    }),
  );
  const rear = [-1, 1].map((s) => {
    const light = createOrb(0.083, 6);
    light.position.set(2.51, 0.9, 0.76 * s);
    light.material.color.set(0xe61e2a);
    return light;
  });
  function refresh(stage: Stage, filter: Filter, xray: number) {
    const m = messages[stage.frame];
    for (const { bus, pair } of lines) {
      const shown = filter === "All" || filter === bus;
      pair[0].opacity = shown ? 0.16 + 0.84 * Math.min(1, xray / 30) : 0.055;
      pair[1].opacity = shown ? 0.23 * Math.min(1, xray / 30) : 0;
    }
    for (const h of markers)
      h.mesh.userData.active =
        filter === "All" || connections(h.id).includes(filter);
    const braking =
      stage.frame === "light" && stage.phase === "Rx" && stage.layer === "SWC";
    rear.forEach((l) => (l.visible = braking));
    packets.forEach(({ target, core, rim, halo }, i) => {
      const visible =
        stage.phase === "Bus" &&
        !!m.to[i] &&
        (filter === "All" || filter === m.bus);
      core.visible = rim.visible = halo.visible = visible;
      target.mesh.userData.active = visible;
      target.id = m.from;
      const color =
        stage.frame === "brake" || stage.frame === "light"
          ? "#e61e2a"
          : colors[m.bus as Bus];
      core.material.color.set(color);
      rim.material.color.set("#ffffff");
      halo.material.color.set("#ffffff");
    });
  }
  function update(stage: Stage, f: number, scale: number) {
    for (const h of hits) h.mesh.scale.setScalar(scale * (h.packet ? 24 : 22));
    packets.forEach(({ core, rim, halo, target }, i) => {
      if (!core.visible) return;
      tracks[stage.frame][i](f, core.position);
      const size = Math.max(1, scale * 115);
      for (const orb of [core, rim, halo]) {
        orb.position.copy(core.position);
        orb.scale.setScalar(size);
      }
      target.mesh.position.copy(core.position);
    });
  }
  return { hits, markers, refresh, update };
}
