// Register after WebGLRenderer so Three restores its GL state first.
export function monitorCanvas(
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  active: (value: boolean) => void,
  restore: () => void,
) {
  let inView = false,
    lost = false;
  function sync() {
    active(inView && !document.hidden && !lost);
  }
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  });
  function loss(e: Event) {
    e.preventDefault();
    lost = true;
    host.classList.remove("webglReady");
    sync();
  }
  function restored() {
    restore();
    lost = false;
    sync();
  }
  observer.observe(host);
  document.addEventListener("visibilitychange", sync);
  canvas.addEventListener("webglcontextlost", loss);
  canvas.addEventListener("webglcontextrestored", restored);
  return () => {
    observer.disconnect();
    document.removeEventListener("visibilitychange", sync);
    canvas.removeEventListener("webglcontextlost", loss);
    canvas.removeEventListener("webglcontextrestored", restored);
  };
}
export function pixelRatio() {
  return Math.min(
    window.devicePixelRatio,
    matchMedia("(pointer: coarse), (max-width: 920px)").matches ? 1.5 : 2,
  );
}
