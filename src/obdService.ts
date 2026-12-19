// Only these commands cross the adapter boundary. The simulated UDS terminal
// never shares this transport. ELM responses are ASCII, terminated by '>'.
export const pids = {
  "010C": {
    name: "Engine",
    unit: "rpm",
    convert: (a: number, b: number) => (a * 256 + b) / 4,
  },
  "010D": { name: "Speed", unit: "km/h", convert: (a: number) => a },
  "0105": { name: "Coolant", unit: "°C", convert: (a: number) => a - 40 },
  "0111": {
    name: "Throttle",
    unit: "%",
    convert: (a: number) => (a * 100) / 255,
  },
};
export type PID = keyof typeof pids;
export type Telemetry = Partial<Record<PID, number>>;
export const setup = ["ATZ", "ATE0", "ATL0", "ATSP0"] as const;
export type Command = (typeof setup)[number] | PID | "03" | "04";
export type Source = "BLE" | "Demo";
export interface Adapter {
  connect(lost: () => void): Promise<void>;
  exchange(command: Command): Promise<string>;
  close(): void;
}
const hex = (n: number) => n.toString(16).toUpperCase().padStart(2, "0");
export function decode(
  command: Command,
  raw: string,
): { text: string; value?: number; codes?: string[] } {
  const lines = raw
    .toUpperCase()
    .replace(/SEARCHING\.*|BUS INIT:?\s*OK/g, "")
    .split(/[\r\n>]+/)
    .map((s) => s.trim())
    .filter((s) => s && s.replace(/\s/g, "") !== command);
  const error = lines
    .join(" ")
    .match(
      /NO DATA|UNABLE TO CONNECT|CAN ERROR|BUS ERROR|STOPPED|BUFFER FULL|ERROR|\?/,
    );
  if (error) throw Error(error[0]);
  if (command.startsWith("AT")) {
    if (!lines.length || (command !== "ATZ" && !lines.includes("OK")))
      throw Error("Adapter rejected " + command);
    return { text: command === "ATZ" ? "Adapter reset" : "OK" };
  }
  // Default headers off. ELM CAN long replies include a length line
  // followed by 0:, 1: ... fragments. Preserve separate ECU responses.
  const replies: string[] = [];
  let seq = -1;
  for (const line of lines) {
    const match = line.match(/^([0-9A-F]):/);
    const data = line.replace(/^[0-9A-F]:/, "").replace(/\s/g, "");
    if (!match && data.length === 3) continue;
    if (!/^(?:[0-9A-F]{2})+$/.test(data)) continue;
    if (match && match[1] !== "0") {
      if (parseInt(match[1], 16) !== seq + 1)
        throw Error("Missing response fragment");
      replies[replies.length - 1] += data;
      seq++;
    } else {
      replies.push(data);
      seq = match ? 0 : -1;
    }
  }
  if (command === "03") {
    const codes = new Set<string>();
    const dtcs = replies.filter((r) => r.startsWith("43"));
    if (!dtcs.length) throw Error("No Mode 03 reply");
    for (const r of dtcs) {
      let bytes = r.slice(2);
      // CAN includes a count byte. Legacy replies contain only byte pairs.
      if (bytes.length % 4 === 2) {
        const count = parseInt(bytes.slice(0, 2), 16);
        if (bytes.length < 2 + count * 4) throw Error("Incomplete DTC reply");
        bytes = bytes.slice(2, 2 + count * 4);
      }
      for (let i = 0; i < bytes.length; i += 4) {
        const word = parseInt(bytes.slice(i, i + 4), 16);
        if (word)
          codes.add(
            "PCBU"[word >>> 14] +
              ((word >>> 12) & 3) +
              bytes.slice(i + 1, i + 4),
          );
      }
    }
    return {
      codes: [...codes],
      text: [...codes].join(" · ") || "No stored DTCs",
    };
  }
  if (command === "04") {
    if (!replies.some((r) => r === "44" || r === "4400"))
      throw Error("Clear not confirmed");
    return { text: "Clear acknowledged. Read again to verify." };
  }
  const pid = command as PID;
  const line = replies.find((r) => r.startsWith("41" + pid.slice(2)));
  if (!line || line.length < (pid === "010C" ? 8 : 6))
    throw Error("Missing or incomplete PID");
  const value = pids[pid].convert(
    parseInt(line.slice(4, 6), 16),
    parseInt(line.slice(6, 8), 16),
  );
  return {
    value,
    text:
      pids[pid].name + " " + Number(value.toFixed(2)) + " " + pids[pid].unit,
  };
}
export class DemoAdapter implements Adapter {
  private start = 0;
  private cleared = false;
  async connect() {
    this.start = Date.now();
  }
  async exchange(c: Command) {
    await new Promise((r) => setTimeout(r, 90));
    if (c === "ATZ") return "ATZ\rELM327 DEMO\r>";
    if (c.startsWith("AT")) return "OK\r>";
    if (c === "03")
      return this.cleared
        ? "43 00\r>"
        : "00A\r0: 43 04 01 33 03 01\r1: 41 23 C1 00\r>";
    if (c === "04") {
      this.cleared = true;
      return "44\r>";
    }
    const t = (Date.now() - this.start) / 1000;
    const speed = Math.max(0, Math.round(43 - 49 * Math.cos(t / 10)));
    const rpm =
      Math.round(
        780 +
          (speed * 40) / (1 + Math.floor(speed / 29) * 0.42) +
          35 * Math.sin(t * 2),
      ) * 4;
    const value =
      c === "010C"
        ? hex(rpm >> 8) + " " + hex(rpm & 255)
        : hex(
            c === "010D"
              ? speed
              : c === "0105"
                ? Math.round(134 - 35 * Math.exp(-t / 60))
                : Math.round(
                    25 + speed * 0.6 + Math.max(0, Math.sin(t / 10)) * 62,
                  ),
          );
    return "41 " + c.slice(2) + " " + value + "\r>";
  }
  close() {}
}

interface Characteristic extends EventTarget {
  uuid: string;
  value?: DataView;
  properties: {
    notify: boolean;
    indicate: boolean;
    write: boolean;
    writeWithoutResponse: boolean;
  };
  startNotifications(): Promise<unknown>;
  writeValueWithResponse(data: Uint8Array): Promise<void>;
  writeValueWithoutResponse(data: Uint8Array): Promise<void>;
}
interface Gatt {
  connect(): Promise<Gatt>;
  disconnect(): void;
  getPrimaryService(
    uuid: string,
  ): Promise<{ getCharacteristics(): Promise<Characteristic[]> }>;
}
interface Device extends EventTarget {
  gatt?: Gatt;
}
type Bluetooth = {
  requestDevice(options: {
    acceptAllDevices: true;
    optionalServices: string[];
  }): Promise<Device>;
};
export function bluetooth() {
  return (navigator as Navigator & { bluetooth?: Bluetooth }).bluetooth;
}
const short = (code: string) => "0000" + code + "-0000-1000-8000-00805f9b34fb";
const uart = (n: number) => "6e40000" + n + "-b5a3-f393-e0a9-e50e24dcca9e";
const profiles = [
  [short("fff0"), short("fff1"), short("fff2")],
  [short("18f0"), short("2af0"), short("2af1")],
  [uart(1), uart(3), uart(2)],
];
export function deadline<T>(
  task: Promise<T>,
  ms: number,
  label: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    task,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(Error(label + " timed out")), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}
export class BleAdapter implements Adapter {
  private device?: Device;
  private rx?: Characteristic;
  private tx?: Characteristic;
  private lost?: () => void;
  private closed = false;
  private pending?: {
    resolve: (value: string) => void;
    reject: (e: Error) => void;
  };
  private buffer = "";
  private receive = () => {
    const value = this.rx?.value;
    if (!value || !this.pending) return;
    this.buffer += new TextDecoder().decode(value);
    const end = this.buffer.indexOf(">");
    if (end >= 0) this.pending.resolve(this.buffer.slice(0, end + 1));
    else if (this.buffer.length > 16384)
      this.pending.reject(Error("Oversized ELM reply"));
  };
  async connect(lost: () => void) {
    const api = bluetooth();
    if (!api) throw Error("Unsupported browser — use Simulator Mode");
    this.device = await api.requestDevice({
      acceptAllDevices: true,
      optionalServices: profiles.map((p) => p[0]),
    });
    if (this.closed) return;
    this.lost = lost;
    this.device.addEventListener("gattserverdisconnected", lost);
    await deadline(this.discover(), 15000, "Bluetooth connection");
  }
  private async discover() {
    const gatt = await this.device?.gatt?.connect();
    if (!gatt) throw Error("Missing BLE GATT server");
    if (this.closed) {
      gatt.disconnect();
      return;
    }
    for (const [service, notify, write] of profiles) {
      const group = await gatt.getPrimaryService(service).catch(() => null);
      if (!group) continue;
      const chars = await group.getCharacteristics();
      if (this.closed) return;
      const readers = chars.filter(
        (c) => c.properties.notify || c.properties.indicate,
      );
      const writers = chars.filter(
        (c) => c.properties.write || c.properties.writeWithoutResponse,
      );
      const pick = (list: Characteristic[], uuid: string) =>
        list.find((c) => c.uuid === uuid) ??
        (list.length === 1 ? list[0] : undefined);
      const rx = pick(readers, notify),
        tx = pick(writers, write);
      if (!rx || !tx) continue;
      this.rx = rx;
      this.tx = tx;
      rx.addEventListener("characteristicvaluechanged", this.receive);
      await rx.startNotifications();
      return;
    }
    throw Error("No compatible ELM327 BLE service. Try Demo Mode.");
  }
  async exchange(command: Command) {
    if (!this.tx || this.closed || this.pending)
      throw Error("Adapter busy or disconnected");
    const data = new TextEncoder().encode(command + "\r");
    this.buffer = "";
    const result = new Promise<string>((resolve, reject) => {
      this.pending = { resolve, reject };
    });
    try {
      // A notification can beat the write acknowledgement. Await both.
      const [, reply] = await Promise.all([
        this.tx.properties.write
          ? this.tx.writeValueWithResponse(data)
          : this.tx.writeValueWithoutResponse(data),
        result,
      ]);
      return reply;
    } finally {
      this.pending = undefined;
    }
  }
  close() {
    this.closed = true;
    this.pending?.reject(Error("Disconnected"));
    this.rx?.removeEventListener("characteristicvaluechanged", this.receive);
    if (this.lost)
      this.device?.removeEventListener("gattserverdisconnected", this.lost);
    this.device?.gatt?.disconnect();
  }
}
