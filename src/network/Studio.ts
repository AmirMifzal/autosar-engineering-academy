import * as T from "three";
export function studio(scene: T.Scene, withGrid = true) {
  const hemi = new T.HemisphereLight(0xe7f3ff, 0x77879e, 1.65);
  const sun = new T.DirectionalLight(0xfffcf6, 2.25);
  sun.position.set(-4, 6, 3);
  const edge = new T.DirectionalLight(0xaddfff, 1.7);
  edge.position.set(2, 4, -5);
  scene.add(hemi, sun, edge);
  if (withGrid) {
    const grid = new T.GridHelper(25, 50, 0x708897, 0x708897);
    grid.material.transparent = true;
    grid.material.opacity = 0.16;
    grid.material.depthWrite = false;
    grid.position.y = -0.04;
    scene.add(grid);
  }
  const pad = document.createElement("canvas");
  pad.width = pad.height = 128;
  const ctx = pad.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 63);
  grad.addColorStop(0, "#000c");
  grad.addColorStop(0.56, "#0009");
  grad.addColorStop(1, "#0000");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new T.CanvasTexture(pad);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(8, 4),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  if (!withGrid) {
    shadow.scale.set(0.88, 0.88, 1);
    shadow.material.opacity = 0.73;
  }
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = -1;
  scene.add(shadow);
  return texture;
}

export function disposeScene(scene: T.Scene) {
  const resources = new Set<T.Material | T.BufferGeometry>();
  scene.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Sprite) {
      if (o instanceof T.InstancedMesh) o.dispose();
      resources.add(o.geometry);
      resources.add(o.material);
    }
  });
  resources.forEach((r) => r.dispose());
}
