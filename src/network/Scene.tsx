import { monitorCanvas, pixelRatio } from "./lifecycle";
import "./poster.css";
import { studio, disposeScene } from "./Studio";
import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { harness } from "./WiringHarness";
import { vehicle } from "./VehicleModel";
import {
  ecus,
  connections,
  colors,
  messages,
  type Filter,
  type Stage,
  type Bus,
} from "./Scenarios";
import { LoaderCircle, MonitorX } from "lucide-react";

export const presets = [
  "Overview",
  "Cockpit / Infotainment",
  "Powertrain & Brakes",
];
type Props = {
  stage: Stage;
  filter: Filter;
  selected: string;
  xray: number;
  preset: number;
  revision: number;
  running: boolean;
  progress: { current: number };
  onNext: () => void;
  onPick: (id: string, packet: boolean) => void;
};
type Status = "loading" | "ready" | "unavailable";
export function Scene(props: Props) {
  const host = useRef<HTMLDivElement>(null),
    engine = useRef<ReturnType<typeof createScene> | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const state = useRef(props);
  useEffect(() => {
    const root = host.current!;
    const id = requestAnimationFrame(() => {
      try {
        engine.current = createScene(root, state);
        setStatus("ready");
      } catch (error) {
        console.warn("3D view unavailable", error);
        setStatus("unavailable");
      }
    });
    return () => {
      cancelAnimationFrame(id);
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);
  useEffect(() => {
    state.current = props;
    engine.current?.refresh();
  }, [props]);
  useEffect(() => {
    if (status !== "unavailable" || !props.running) return;
    const timer = window.setInterval(() => {
      const p = state.current;
      if (document.hidden) return;
      p.progress.current += 100 / p.stage.duration;
      if (p.progress.current >= 1) {
        clearInterval(timer);
        p.onNext();
      }
    }, 100);
    return () => clearInterval(timer);
  }, [status, props.running, props.stage]);
  return (
    <div className="netViewport" ref={host}>
      {status !== "ready" && (
        <div className="netMessage" role="status">
          {status === "loading" ? (
            <>
              <LoaderCircle /> Loading 3D model…
            </>
          ) : (
            <>
              <MonitorX />
              3D view unavailable. Enable WebGL 2 or follow the signal in the
              inspector.
            </>
          )}
        </div>
      )}
    </div>
  );
}

function createScene(host: HTMLDivElement, state: { current: Props }) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute(
    "aria-label",
    "3D vehicle. Drag to orbit, pinch or scroll to zoom. Choose an ECU from the inspector for keyboard access.",
  );
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) throw Error("WebGL 2 absent");
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(pixelRatio());
  const scene = new T.Scene(),
    car = new T.Group();
  scene.add(car);
  const texture = studio(scene),
    fade = vehicle(car),
    network = harness(car);
  const camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 80);
  const controls = new OrbitControls(camera, host);
  controls.enableDamping = true;
  controls.dampingFactor = 0.15;
  controls.maxPolarAngle = Math.PI * 0.488;
  controls.minPolarAngle = 0.12;
  controls.minZoom = 0.58;
  controls.maxZoom = 4;
  controls.enablePan = false;
  const pins = document.createElement("div");
  pins.className = "netPins";
  host.append(canvas, pins);
  const blips = network.hits
    .filter((h) => h.packet)
    .map((hit) => {
      const ring = document.createElement("span");
      ring.className = "netPacket";
      ring.hidden = true;
      pins.append(ring);
      return { hit, ring };
    });
  const labels = network.markers.map((hit, i) => {
    const n = ecus[i],
      dot = document.createElement("span"),
      tag = document.createElement("button"),
      stem = document.createElement("i");
    dot.className = "netDot";
    stem.className = "netStem";
    tag.type = "button";
    tag.textContent = n.tag;
    tag.setAttribute("aria-label", "Inspect " + n.name);
    tag.onclick = (e) => {
      if (e.detail === 0) state.current.onPick(n.id, false);
    };
    pins.append(stem, dot, tag);
    return { hit, n, dot, tag, stem };
  });
  let width = 0,
    height = 0,
    currentPreset = -1,
    revision = -1,
    raf = 0,
    last = 0,
    visible = false,
    disposed = false;
  const projected = new T.Vector3();
  function frame(reset: boolean) {
    const k = state.current.preset,
      aspect = width / height;
    const center =
      k === 1 ? [-0.52, 0.94, 0] : k === 2 ? [-1.62, 0.72, 0] : [0, 0.72, 0];
    if (reset) {
      controls.enableDamping = false;
      controls.update();
      controls.enableDamping = true;
      controls.target.fromArray(center);
      const angle =
        aspect < 0.85
          ? 1.05
          : aspect < 1.25
            ? 0.79
            : aspect < 1.7
              ? 0.56
              : 0.41;
      const dir =
        k === 1
          ? [1.6, 0.92, 1.02]
          : k === 2
            ? [-1, 1.35, 1.18]
            : [
                -Math.sin(angle),
                aspect < 0.85 ? 1.22 : aspect > 1.7 ? 0.6 : 0.78,
                Math.cos(angle),
              ];
      camera.position
        .fromArray(dir)
        .normalize()
        .multiplyScalar(12)
        .add(controls.target);
      camera.zoom = 1;
      controls.update();
    }
    camera.updateMatrixWorld();
    let half = 0;
    const bounds =
      k === 1
        ? [0.76, 0.59, 1.17]
        : k === 2
          ? [1.12, 0.7, 1.1]
          : [2.64, 0.84, 1.15];
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        for (const c of [-1, 1]) {
          const v = new T.Vector3(a * bounds[0], b * bounds[1], c * bounds[2])
            .add(controls.target)
            .applyMatrix4(camera.matrixWorldInverse);
          half = Math.max(half, Math.abs(v.y), Math.abs(v.x) / aspect);
        }
    half *= k === 0 ? 1.025 : 1.015;
    camera.top = half;
    camera.bottom = -half;
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.updateProjectionMatrix();
  }
  function layout() {
    const { filter, selected, stage } = state.current,
      m = messages[stage.frame];
    const loc = labels
      .map((l) => {
        const { n, hit, dot, tag, stem } = l;
        projected.copy(hit.mesh.position).project(camera);
        const x = ((projected.x + 1) * width) / 2,
          y = ((1 - projected.y) * height) / 2;
        const active = hit.mesh.userData.active;
        const receiving = stage.phase === "Rx" && m.to.includes(n.id);
        dot.classList.toggle("receiving", receiving);
        const bus =
          filter !== "All" && active
            ? filter
            : connections(n.id).includes(m.bus as Bus)
              ? (m.bus as Bus)
              : connections(n.id)[0];
        const chosen = n.id === selected;
        dot.style.cssText =
          "left:" +
          x +
          "px;top:" +
          y +
          "px;--pin:" +
          (bus === "CAN" ? "#00873e" : colors[bus]) +
          ";opacity:" +
          (active ? 1 : 0.22);
        dot.classList.toggle("selected", chosen);
        tag.classList.toggle("chosenPin", chosen);
        tag.hidden = stem.hidden = true;
        dot.dataset.ecu = n.id;
        const priority = chosen
          ? 20
          : state.current.preset === 2 &&
              ["engine", "gear", "esc"].includes(n.id)
            ? 17
            : state.current.preset === 1 &&
                ["cluster", "screen", "sas"].includes(n.id)
              ? 17
              : n.id === m.from || m.to.includes(n.id)
                ? 10
                : n.id === "gw"
                  ? 9
                  : ["engine", "screen", "door", "lamp", "sas"].includes(n.id)
                    ? 4
                    : 1;
        return { ...l, x, y, priority };
      })
      .sort((a, b) => b.priority - a.priority);
    const boxes: number[][] = [];
    for (const { x, y, tag, stem, hit, n } of loc) {
      if (
        !hit.mesh.userData.active ||
        x < 0 ||
        x > width ||
        y < 0 ||
        y > height ||
        boxes.length >= (width < 460 ? 5 : 8)
      )
        continue;
      const w = Math.max(44, 17 + n.tag.length * 7),
        h = matchMedia("(pointer: coarse), (max-width:767px)").matches
          ? 44
          : 24;
      const top = y < height * 0.49,
        side = x < width * 0.5 ? -1 : 1;
      for (const [dx, dy] of [
        [side * 32, top ? -62 : 60],
        [side * 64, top ? -32 : 35],
        [0, top ? -83 : 83],
        [-side * 31, top ? -44 : 47],
        [side * 56, top ? 39 : -39],
        [0, top ? 63 : -63],
      ]) {
        const cx = T.MathUtils.clamp(x + dx, w / 2 + 6, width - w / 2 - 6),
          cy = T.MathUtils.clamp(y + dy, h / 2 + 6, height - h / 2 - 6);
        if (
          boxes.some(
            ([bx, by, bw]) =>
              Math.abs(cx - bx) < (bw + w) / 2 + 8 && Math.abs(cy - by) < h + 7,
          )
        )
          continue;
        if (
          loc.some(
            (p) =>
              Math.abs(p.x - cx) < w / 2 + 10 && Math.abs(p.y - cy) < h / 2 + 9,
          )
        )
          continue;
        boxes.push([cx, cy, w]);
        tag.hidden = stem.hidden = false;
        tag.style.left = cx + "px";
        tag.style.top = cy + "px";
        stem.style.cssText =
          "left:" +
          x +
          "px;top:" +
          y +
          "px;width:" +
          Math.hypot(cx - x, cy - y) +
          "px;transform:rotate(" +
          Math.atan2(cy - y, cx - x) +
          "rad)";
        break;
      }
    }
  }
  let dirty = true,
    finished = false;
  function draw(now: number) {
    raf = 0;
    if (!visible || disposed || !width || !height) return;
    const p = state.current;
    if (p.running && !finished) {
      if (last)
        p.progress.current = Math.min(
          1,
          p.progress.current + Math.min(now - last, 150) / p.stage.duration,
        );
      last = now;
      if (p.progress.current >= 1) {
        finished = true;
        p.onNext();
      }
    } else last = 0;

    const moved = controls.update();
    network.update(
      p.stage,
      p.progress.current,
      (camera.top - camera.bottom) / (camera.zoom * height),
    );
    for (const { hit, ring } of blips) {
      ring.hidden = !hit.mesh.userData.active;
      if (ring.hidden) continue;
      const v = projected.copy(hit.mesh.position).project(camera);
      ring.style.left = ((v.x + 1) * width) / 2 + "px";
      ring.style.top = ((1 - v.y) * height) / 2 + "px";
    }
    if (dirty || moved) {
      layout();
      dirty = false;
    }
    renderer.render(scene, camera);
    if (!host.classList.contains("webglReady"))
      host.classList.add("webglReady");
    if (moved || (p.running && !finished)) invalidate();
  }
  function invalidate() {
    if (!raf && !disposed && visible) raf = requestAnimationFrame(draw);
  }
  function change() {
    dirty = true;
    invalidate();
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const portraitChanged = width < height !== w < h;
    width = w;
    height = h;
    renderer.setSize(w, h, false);
    frame(portraitChanged || currentPreset < 0);
    change();
  }
  function refresh() {
    const p = state.current;
    if (currentPreset !== p.preset || revision !== p.revision) {
      currentPreset = p.preset;
      revision = p.revision;
      if (width && height) frame(true);
    }
    fade(p.xray);
    network.refresh(p.stage, p.filter, p.xray);
    finished = false;
    last = 0;
    change();
  }
  const ray = new T.Raycaster(),
    start = new T.Vector2(),
    fingers = new Set<number>();
  let dragged = false;
  function down(e: PointerEvent) {
    fingers.add(e.pointerId);
    dragged = fingers.size > 1;
    start.set(e.clientX, e.clientY);
  }
  function move(e: PointerEvent) {
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6)
      dragged = true;
  }
  function up(e: PointerEvent) {
    fingers.delete(e.pointerId);
    if (dragged || e.type === "pointercancel" || e.button !== 0) return;
    const r = canvas.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    ray.setFromCamera(
      new T.Vector2((x / width) * 2 - 1, 1 - (y / height) * 2),
      camera,
    );
    let distance = Infinity,
      chosen: (typeof network.hits)[number] | undefined;
    for (const h of network.hits) {
      if (!h.mesh.userData.active || !ray.intersectObject(h.mesh, false).length)
        continue;
      const p = projected.copy(h.mesh.position).project(camera);
      const d =
        Math.hypot(((p.x + 1) * width) / 2 - x, ((1 - p.y) * height) / 2 - y) -
        (h.packet ? 10 : 0);
      if (d < distance) {
        distance = d;
        chosen = h;
      }
    }
    // The common viewport receives touches on both labels and canvas.
    // Keep the DOM buttons keyboard-operable and resolve taps here after orbit detection.
    if (!chosen?.packet) {
      for (const { tag, n } of labels) {
        if (tag.hidden) continue;
        const box = tag.getBoundingClientRect();
        if (
          e.clientX >= box.left &&
          e.clientX <= box.right &&
          e.clientY >= box.top &&
          e.clientY <= box.bottom
        ) {
          state.current.onPick(n.id, false);
          return;
        }
      }
    }
    if (chosen) state.current.onPick(chosen.id, chosen.packet);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const disconnect = monitorCanvas(
    host,
    canvas,
    (active) => {
      visible = active;
      last = 0;
      if (!active) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else invalidate();
    },
    () => {
      texture.needsUpdate = true;
      dirty = true;
    },
  );
  controls.addEventListener("change", change);
  host.addEventListener("pointerdown", down);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerup", up);
  host.addEventListener("pointercancel", up);

  resize();
  refresh();
  return {
    refresh,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      disconnect();
      controls.removeEventListener("change", change);
      controls.dispose();

      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", up);
      disposeScene(scene);
      texture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      pins.remove();
    },
  };
}
