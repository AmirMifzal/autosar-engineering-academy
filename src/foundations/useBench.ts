import { useState, useEffect } from "react";
import { defaults, initialState, capture, type Config } from "./model";

export function useBench(advanced: boolean, credit: (id: number) => void) {
  const [config, setConfig] = useState(defaults);
  const [from, setFrom] = useState(() => initialState(defaults));
  const [target, setTarget] = useState(true);
  const [pc, seek] = useState(0);
  const [running, play] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [breaks, setBreaks] = useState<number[]>([]);
  const [stopped, stop] = useState(false);
  const [visible, show] = useState(!document.hidden);
  const steps = capture(config, target, from);
  const last = steps.length * 2,
    complete = pc === last;
  const index = Math.max(0, Math.ceil(pc / 2) - 1);
  const current = pc ? steps[index] : undefined;
  const inside = !!(pc % 2);
  const values = steps[Math.floor(pc / 2) - 1]?.signals ?? from;
  const time = stopped ? steps[pc / 2].time : (current?.time ?? 0);
  function move(where: number) {
    play(false);
    stop(false);
    seek(Math.max(0, Math.min(last, where)));
  }
  function reset(next = config) {
    setConfig(next);
    setFrom(initialState(next));
    setTarget(true);
    move(0);
  }
  function start(
    next = config,
    on = true,
    previous = initialState(next),
    auto = true,
  ) {
    setConfig(next);
    setTarget(on);
    setFrom(previous);
    seek(0);
    stop(false);
    play(auto);
  }
  function inspect(c: Config) {
    reset(c);
    seek(capture(c, true).length * 2);
  }
  function toggle() {
    if (!pc && !running) start(config, !from.raw, from);
    else start(config, !target, values);
  }
  function resume() {
    if (running) {
      play(false);
      return;
    }
    if (complete) {
      seek(0);
    }
    if (stopped) {
      seek(pc + 1);
      stop(false);
    }
    play(true);
  }
  useEffect(() => {
    const change = () => show(!document.hidden);
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  useEffect(() => {
    if (!running || !visible) return;
    if (complete) {
      play(false);
      return;
    }
    if (advanced && !inside && breaks.includes(pc / 2)) {
      play(false);
      stop(true);
      credit(6);
      return;
    }
    const id = setTimeout(
      () => seek(Math.min(last, pc + (inside ? 1 : 2))),
      pc === 0 ? 50 : 620 / speed,
    );
    return () => clearTimeout(id);
  }, [pc, running, speed, visible, last, advanced, breaks, inside, complete]);
  useEffect(() => {
    if (
      complete &&
      !current?.stop &&
      values.lamp === target &&
      from.lamp !== values.lamp
    )
      credit(advanced ? 12 : 1);
  }, [complete, current?.stop, target, values.lamp]);
  return {
    steps,
    config,
    from,
    target,
    pc,
    complete,
    index,
    current,
    inside,
    values,
    time,
    speed,
    setSpeed,
    running,
    stopped,
    breaks,
    toggleBreak: (n: number) =>
      setBreaks((b) => (b.includes(n) ? b.filter((i) => i !== n) : [...b, n])),
    move,
    reset,
    start,
    inspect,
    toggle,
    resume,
    pause: () => play(false),
    next: () => move(pc + (inside ? 1 : 2)),
    back: () => move(pc - (inside ? 1 : 2)),
    into: () => {
      move(pc + 1);
      credit(6);
    },
    apply: (c: Config) => {
      reset(c);
      credit(5);
    },
  };
}
export type Bench = ReturnType<typeof useBench>;
