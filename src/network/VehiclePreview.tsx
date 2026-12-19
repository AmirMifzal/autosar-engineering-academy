import type { Telemetry } from "../obdService";
import { monitorCanvas, pixelRatio } from "./lifecycle";
import "./poster.css";
import { memo, useEffect, useRef, useState } from "react";
import { Rotate3D } from "lucide-react";
import * as T from "three";
import { vehicle } from "./VehicleModel";
import { cables } from "./WiringHarness";
import { nodes } from "./Scenarios";
import { studio, disposeScene } from "./Studio";
import "./preview.css";

type View = "dashboard" | "lighting" | "drive" | "foundations";
type Props = {
  view: View;
  telemetry?: Telemetry;
  lamp?: boolean;
  brake?: boolean;
  pins?: boolean;
  nav?: (page: number) => void;
};
type Pin = {
  id: string;
  label: string;
  x: number;
  y: number;
  title?: string;
  page?: number;
};
const overview: Pin[] = [
  { id: "esc", label: "ABS", x: 68, y: 91 },
  { id: "adas", label: "ADAS", x: 182, y: 35 },
  { id: "screen", label: "Infotainment", x: 374, y: 35 },
  { id: "bcm", label: "BCM", x: 563, y: 60 },
  { id: "gw", label: "Gateway", x: 406, y: 300 },
];
const lighting: Pin[] = [
  {
    id: "flm",
    label: "FLM",
    x: 115,
    y: 52,
    title: "Front lighting module · inspect events",
    page: 4,
  },
  {
    id: "bcm",
    label: "BCM",
    x: 490,
    y: 52,
    title: "Body control module · inspect path",
    page: 1,
  },
];

// One small radial texture for the two headlamps and two rear lamps.
// Depth testing lets the body occlude the far lamp when the camera moves.
function lampEffects(car: T.Group) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  const glow = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  glow.addColorStop(0, "#fff");
  glow.addColorStop(0.12, "#ffff");
  glow.addColorStop(0.24, "#b9eaffdd");
  glow.addColorStop(0.48, "#71cfff66");
  glow.addColorStop(1, "#46bfff00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 96, 96);
  const map = new T.CanvasTexture(canvas);
  const front = new T.Group(),
    rear = new T.Group();
  car.add(front, rear);
  for (const side of [-1, 1]) {
    for (const back of [false, true]) {
      const light = new T.Sprite(
        new T.SpriteMaterial({
          map,
          depthWrite: false,
          color: back ? 0xff2638 : 0xffffff,
        }),
      );
      light.position.set(
        back ? 2.64 : -2.7,
        back ? 0.89 : 0.69,
        side * (back ? 0.68 : 0.74),
      );
      light.scale.setScalar(back ? 0.88 : 1.18);
      light.renderOrder = 6;
      (back ? rear : front).add(light);
    }
  }
  return { front, rear, map };
}

// Update on each PID sample. The preview stays idle between replies.
function instruments(car: T.Group) {
  const group = new T.Group();
  car.add(group);
  group.visible = false;
  const engine = new T.Mesh(
    new T.SphereGeometry(0.42, 18, 12),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
  );
  engine.position.set(-1.62, 0.75, 0);
  engine.renderOrder = 5;
  group.add(engine);
  const rings = new T.InstancedMesh(
    new T.TorusGeometry(0.3, 0.031, 7, 32),
    new T.MeshBasicMaterial({
      color: 0x00c98c,
      transparent: true,
      depthWrite: false,
    }),
    4,
  );
  let i = 0;
  for (const x of [-1.68, 1.68])
    for (const z of [-1.15, 1.15])
      rings.setMatrixAt(i++, new T.Matrix4().makeTranslation(x, 0.395, z));
  rings.renderOrder = 5;
  group.add(rings);
  let angle = 0;
  return (values?: Telemetry) => {
    group.visible = !!values;
    if (!values) return;
    const rpm = values["010C"] ?? 0,
      speed = values["010D"] ?? 0;
    angle += 0.8;
    const pulse = 1 + Math.sin(angle) * 0.18;
    engine.visible =
      values["010C"] !== undefined || values["0105"] !== undefined;
    engine.scale.setScalar(0.7 + Math.min(1, rpm / 4500) * pulse);
    engine.material.color.setHSL(
      0.55 * (1 - T.MathUtils.clamp(((values["0105"] ?? 40) - 40) / 70, 0, 1)),
      0.91,
      0.55,
    );
    rings.visible = speed > 0;
    rings.material.opacity = Math.min(1, 0.24 + speed / 120) * pulse;
  };
}
function createPreview(
  host: HTMLDivElement,
  view: View,
  markers: Pin[],
  failed: () => void,
) {
  const canvas = host.querySelector("canvas")!;
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) {
    failed();
    return;
  }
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
  const shadow = studio(scene, false);
  const fade = vehicle(car);
  const cutaway = view === "dashboard";
  fade(cutaway ? 31 : 0);
  if (cutaway) {
    for (const { pair } of cables(car)) {
      pair[0].opacity = 0.96;
      pair[1].opacity = 0.18;
    }
  }
  const signals = view === "drive" ? instruments(car) : null;
  const lamps = lampEffects(car);
  const camera = new T.OrthographicCamera(-3, 3, 2, -2, 0.1, 60);
  const initial =
    view === "foundations" ? -90 : view === "lighting" ? -47 : -35;
  const pitch = cutaway ? 0.43 : view === "foundations" ? 0.11 : 0.28;
  const target = new T.Vector3(0, view === "lighting" ? 0.92 : 0.78, 0);
  const groups = host.querySelectorAll<SVGGElement>(".previewPins svg > g");
  const anchors = markers.map(({ id, x, y }, i) => {
    const group = groups[i];
    return {
      p: new T.Vector3().fromArray(
        id === "flm" ? [-2.28, 0.86, 0.67] : nodes[id].p,
      ),
      id,
      paths: group.querySelectorAll("path"),
      dot: group.querySelector("g")!,
      x,
      y,
    };
  });
  let angle = initial,
    pending = 0,
    visible = false;
  function draw() {
    pending = 0;
    if (!visible) return;
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    if (
      canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
      canvas.height !== Math.floor(h * renderer.getPixelRatio())
    )
      renderer.setSize(w, h, false);
    const a = T.MathUtils.degToRad(angle);
    const side = Math.abs(Math.cos(a)),
      front = Math.abs(Math.sin(a));
    // Maintain clearance for the label rows as the long side swings into view.
    const width = Math.max(3.1, 5.32 * side + 1.82 * front);
    const depth = 4.3 * front + 1.8 * side;
    const height = 1.52 + pitch * depth * 0.78;
    const scale = Math.max(
      width / (cutaway ? 0.87 : 0.91),
      (height * w) / h / (cutaway || view === "lighting" ? 0.76 : 0.83),
    );
    camera.left = -scale / 2;
    camera.right = scale / 2;
    camera.top = (scale * h) / w / 2;
    camera.bottom = -camera.top;
    camera.position
      .set(Math.sin(a) * 10, 10 * pitch, Math.cos(a) * 10)
      .add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    if (!host.classList.contains("webglReady"))
      host.classList.add("webglReady");
    for (const { id, p, paths, dot, x, y } of anchors) {
      const v = p.clone().project(camera);
      const u = (1 + v.x) * 310,
        t = (1 - v.y) * 170;
      const elbow = t + (y - t) * 0.54;
      // Separate the head unit leader from the nearby windscreen sensor.
      const bend =
        id === "screen"
          ? " L" + (u + (x - u) * 0.64) + " " + elbow
          : " V" + elbow;
      paths.forEach((path) =>
        path.setAttribute("d", "M" + u + " " + t + bend + "L" + x + " " + y),
      );
      dot.setAttribute("transform", "translate(" + u + " " + t + ")");
    }
  }
  function redraw() {
    if (visible && !pending) pending = requestAnimationFrame(draw);
  }
  const ro = new ResizeObserver(redraw);
  ro.observe(host);
  const disconnect = monitorCanvas(
    host,
    canvas,
    (active) => {
      visible = active;
      if (!active) {
        cancelAnimationFrame(pending);
        pending = 0;
      } else redraw();
    },
    () => {
      shadow.needsUpdate = true;
      lamps.map.needsUpdate = true;
    },
  );

  return {
    orient(delta?: number) {
      angle = delta === undefined ? initial : angle + delta;
      redraw();
    },
    update(lamp: boolean, brake: boolean, values?: Telemetry) {
      if (signals) {
        fade(values ? 37 : 0);
        signals(values);
      }
      lamps.front.visible = lamp;
      lamps.rear.visible = brake;
      redraw();
    },
    dispose() {
      visible = false;
      cancelAnimationFrame(pending);
      ro.disconnect();
      disconnect();

      disposeScene(scene);
      shadow.dispose();
      lamps.map.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export const VehiclePreview = memo(function VehiclePreview({
  view,
  lamp = false,
  brake = false,
  pins = true,
  nav,
  telemetry,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const preview = useRef<ReturnType<typeof createPreview>>(undefined);
  const last = useRef(0);
  const [failed, setFailed] = useState(false);
  const markers =
    view === "dashboard" ? overview : view === "lighting" ? lighting : null;
  useEffect(() => {
    if (failed) return;
    try {
      preview.current = createPreview(host.current!, view, markers ?? [], () =>
        setFailed(true),
      );
    } catch (error) {
      console.warn("3D preview unavailable", error);
      setFailed(true);
    }
    return () => {
      preview.current?.dispose();
      preview.current = undefined;
    };
  }, [view, markers, failed]);
  useEffect(
    () => preview.current?.update(lamp, brake, telemetry),
    [view, lamp, brake, telemetry],
  );
  const hint =
    "Drag to rotate. Use the arrow keys to turn. Double-click or press Home to reset.";
  return (
    <div className={"vehiclePreview preview-" + view} ref={host}>
      {failed ? (
        <div className="previewUnavailable">
          3D view requires WebGL 2.
          {view !== "dashboard" && (
            <strong>Headlights {lamp ? "on" : "off"}</strong>
          )}
        </div>
      ) : (
        <>
          <canvas
            tabIndex={0}
            aria-label={
              "3D vehicle. " +
              hint +
              (view !== "dashboard"
                ? " Headlights " + (lamp ? "on" : "off") + "."
                : "")
            }
            title={hint}
            onPointerDown={(e) => {
              if (e.isPrimary) {
                e.currentTarget.setPointerCapture(e.pointerId);
                last.current = e.clientX;
              }
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                preview.current?.orient(
                  ((last.current - e.clientX) * 260) /
                    e.currentTarget.clientWidth,
                );
                last.current = e.clientX;
              }
            }}
            onDoubleClick={() => preview.current?.orient()}
            onKeyDown={(e) => {
              if (!["ArrowLeft", "ArrowRight", "Home"].includes(e.key)) return;
              e.preventDefault();
              preview.current?.orient(
                e.key === "Home" ? undefined : e.key === "ArrowLeft" ? -15 : 15,
              );
            }}
          />
          <button
            type="button"
            className="previewTurn"
            title="Rotate vehicle by 45°"
            onClick={() => preview.current?.orient(45)}
          >
            <Rotate3D size={18} />
          </button>
        </>
      )}
      {markers && (
        <div className="previewPins" hidden={!pins}>
          {!failed && (
            <svg
              viewBox="0 0 620 340"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {markers.map((m) => (
                <g
                  key={m.id}
                  style={{
                    color: m.id === "flm" ? "var(--blue)" : "var(--brand)",
                  }}
                >
                  <path className="wireBack" />
                  <path />
                  <g>
                    <circle
                      r="10"
                      fill="var(--panel)"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <circle r="5" fill="currentColor" />
                  </g>
                </g>
              ))}
            </svg>
          )}
          {markers.map((m) => {
            const style = {
              left: (100 * m.x) / 620 + "%",
              top: (100 * m.y) / 340 + "%",
            };
            return m.page !== undefined ? (
              <button
                className={"pin " + m.id}
                key={m.id}
                title={m.title}
                style={style}
                onClick={() => nav?.(m.page!)}
              >
                {m.label}
              </button>
            ) : (
              <span key={m.id} style={style}>
                {m.label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
});
