import { create } from "zustand";
import {
  BleAdapter,
  DemoAdapter,
  deadline,
  decode,
  pids,
  setup,
  type Command,
  type PID,
  type Source,
  type Telemetry,
  type Adapter,
} from "./obdService";

type State = {
  source: Source | null;
  ready: boolean;
  paused: boolean;
  values: Telemetry;
  codes?: string[];
  action?: "03" | "04";
  traceMode: "01" | "03";
  message: string;
  log: { tx: boolean; raw: string; text: string }[];
};
const initial: State = {
  source: null,
  ready: false,
  paused: false,
  values: {},
  traceMode: "01",
  message: "",
  log: [],
  codes: undefined,
  action: undefined,
};
export const useObd = create<State>(() => initial);
const { setState: set, getState: get } = useObd;
const ids = Object.keys(pids) as PID[];
let session: Adapter | undefined;
let timer: number | undefined;
let busy = false,
  index = 0;
function log(tx: boolean, raw: string, text = "") {
  set((s) => ({ log: [{ tx, raw, text }, ...s.log].slice(0, 160) }));
}
export function disconnect(message = "Disconnected") {
  const current = session;
  session = undefined;
  clearTimeout(timer);
  busy = false;
  current?.close();
  set({ ...initial, message, log: get().log });
}
function fail(e: unknown) {
  disconnect(e instanceof Error ? e.message : "Adapter unavailable");
}
async function run(adapter: Adapter, command: Command) {
  log(true, command);
  let raw: string;
  try {
    raw = await deadline(
      adapter.exchange(command),
      command === "ATZ" ? 6000 : 12000,
      command,
    );
  } catch (e) {
    if (adapter === session) {
      log(false, "—", e instanceof Error ? e.message : "Transport error");
      fail(e);
    }
    return false;
  }
  if (adapter !== session) return false;
  try {
    const result = decode(command, raw);
    log(false, raw, result.text);
    if (result.value !== undefined)
      set((s) => ({ values: { ...s.values, [command]: result.value } }));
    if (command === "03" || command === "04")
      set({ codes: result.codes, action: undefined, message: result.text });
  } catch (e) {
    const reason = e instanceof Error ? e.message : "Invalid response";
    log(false, raw, reason);
    if (command.startsWith("AT") || reason === "UNABLE TO CONNECT") {
      disconnect(reason + " · Check ignition and reconnect.");
      return false;
    }
    if (command === "03" || command === "04")
      set({ message: reason, action: undefined, codes: undefined });
    else set((s) => ({ values: { ...s.values, [command]: undefined } }));
  }
  return true;
}
function schedule(delay = 0) {
  clearTimeout(timer);
  if (!session || busy || !get().ready || get().paused || document.hidden)
    return;
  timer = window.setTimeout(async () => {
    const adapter = session;
    if (!adapter || document.hidden || get().paused) return;
    const command = get().action ?? ids[index++ % ids.length];
    busy = true;
    await run(adapter, command);
    if (session !== adapter) return;
    busy = false;
    schedule(get().action ? 0 : 260);
  }, delay);
}
export async function connect(source: Source) {
  if (session) return;
  const adapter = (session =
    source === "Demo" ? new DemoAdapter() : new BleAdapter());
  set({ ...initial, source });
  index = 0;
  try {
    await adapter.connect(() => {
      if (session === adapter)
        disconnect("Bluetooth connection lost. Reconnect to resume.");
    });
    if (session !== adapter) return;
    for (const c of setup) if (!(await run(adapter, c))) return;
    set({ ready: true });
    schedule();
  } catch (e) {
    if (session === adapter) fail(e);
  }
}
export function setTraceMode(traceMode: "01" | "03") {
  set({ traceMode });
}
export function request(mode: "03" | "04") {
  if (!get().ready || get().action || get().paused || document.hidden) return;
  set({ action: mode, traceMode: "03", message: "" });
  schedule();
}
export function pause(paused: boolean) {
  if (paused && get().action)
    set({ action: undefined, message: "Request cancelled" });
  set({ paused });
  schedule();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden && get().action)
    set({ action: undefined, message: "Check the console before retrying." });
  schedule();
});
window.addEventListener("pagehide", () => {
  if (session) disconnect();
});
