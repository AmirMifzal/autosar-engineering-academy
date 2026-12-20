import { trace } from "./engine.ts";

export const defaults = {
  input: 1,
  output: 3,
  period: 10,
  debounce: 10,
  activeHigh: true,
  initial: false,
  scheduled: true,
  initialized: true,
  frozen: false,
  open: false,
  bounce: false,
};
export type Config = typeof defaults;
export const faults: { name: string; patch: Partial<Config>; hint: string }[] =
  [
    {
      name: "Missing output mapping",
      patch: { output: 0 },
      hint: "The request has no destination. Bind the lamp to DIO_03.",
    },
    {
      name: "Wrong output channel",
      patch: { output: 4 },
      hint: "The software writes a spare output. Compare the binding with the board.",
    },
    {
      name: "Inverted polarity",
      patch: { activeHigh: false },
      hint: "A closed switch drives HIGH on this board. Check which level means ON.",
    },
    {
      name: "Runnable disabled",
      patch: { scheduled: false },
      hint: "The input is available but the decision never runs. Check task activation.",
    },
    {
      name: "Frozen input",
      patch: { frozen: true },
      hint: "The sampled pin changes but the RTE value stays at its previous state.",
    },
    {
      name: "Open circuit",
      patch: { open: true },
      hint: "Voltage at the output with zero load current points to the external circuit.",
    },
    {
      name: "Startup skipped",
      patch: { initialized: false },
      hint: "Check pin setup before the first DIO access.",
    },
    {
      name: "Contact bounce",
      patch: { bounce: true, debounce: 0 },
      hint: "The first sample lands inside a transient. Require at least 5 ms of stable input.",
    },
    {
      name: "Wrong input channel",
      patch: { input: 2 },
      hint: "DIO_02 is a spare input held LOW. Follow the switch wire to DIO_01.",
    },
  ];
export const channel = (n: number) => (n ? "DIO_0" + n : "Unmapped");
export const level = (v: boolean) => (v ? "HIGH" : "LOW");
export const power = (v: boolean) => (v ? "ON" : "OFF");
export type Signals = {
  raw: boolean;
  sample: boolean;
  logical: boolean;
  rte: boolean;
  request: boolean;
  command: boolean;
  route: number;
  pin: boolean;
  lamp: boolean;
};
export type Step = {
  time: number;
  layer: number;
  title: string;
  detail: string;
  code: string;
  call: string;
  inner: string;
  result: string;
  signals: Signals;
  stop: boolean;
};
export function initialState(c: Config): Signals {
  const pin = c.initial && c.initialized && c.output === 3;
  return {
    raw: false,
    sample: false,
    logical: false,
    rte: false,
    request: false,
    command: false,
    route: 0,
    pin,
    lamp: pin && !c.open,
  };
}
// A press or release starts a capture. A 1 ms input sampler debounces
// independently of the periodic SWC. Times are illustrative, in ms.
export function capture(c: Config, on: boolean, previous = initialState(c)) {
  const state = { ...previous },
    steps: Step[] = [];
  const path = trace(on);
  function emit(
    time: number,
    index: number,
    detail: string,
    code: string,
    call: string,
    inner: string,
    result: string,
    stop = false,
  ) {
    state.raw = contact(c, on, time);
    const [layer, original] = path[index];
    const title =
      index === 4
        ? "Request lamp " + power(state.request)
        : index === 7
          ? "Write output pin " + level(state.command)
          : index === 8
            ? "Headlights " + power(state.lamp)
            : original;
    steps.push({
      time,
      layer,
      title: stop ? detail : title,
      detail,
      code,
      call,
      inner,
      result,
      signals: { ...state },
      stop,
    });
  }
  state.raw = on;
  emit(
    0,
    0,
    c.bounce
      ? "The contact chatters for 12 ms before settling."
      : "The physical switch changes the voltage at the input pin.",
    "stimulate(switchPin);",
    "Fixture",
    "switchPin = " + level(on) + ";",
    level(on),
  );
  if (!c.initialized) {
    emit(
      1,
      1,
      "Pin setup was skipped. The teaching harness blocks the read.",
      "checkPort();",
      "Startup",
      "return portReady;",
      "BLOCKED",
      true,
    );
    return steps;
  }
  // Bounce returns to the old state at 1–3 and 7–11 ms. The first
  // interval long enough to pass the filter determines this capture.
  let stable = 1;
  for (let t = 2; t <= 12 && t <= stable + c.debounce; t++) {
    if (contact(c, on, t) !== contact(c, on, t - 1)) stable = t;
  }
  const read = stable + c.debounce;
  state.sample = c.input === 1 && contact(c, on, read);
  emit(
    read,
    1,
    "Read " +
      channel(c.input) +
      " after " +
      c.debounce +
      " ms of stable samples. The switch is wired to DIO_01.",
    "sample = readStable(input);",
    "Input sampler",
    "return Dio_ReadChannel(" + channel(c.input) + ");",
    level(state.sample),
  );
  state.logical = c.activeHigh ? state.sample : !state.sample;
  emit(
    read + 1,
    2,
    "Interpret " +
      level(state.sample) +
      " using the configured " +
      (c.activeHigh ? "active-high" : "active-low") +
      " input.",
    "logical = interpret(sample);",
    "IoHwAb input",
    "return sample == " + level(c.activeHigh) + ";",
    power(state.logical),
  );
  if (!c.frozen) state.rte = state.logical;
  emit(
    read + 2,
    3,
    c.frozen
      ? "The input buffer keeps its previous value."
      : "The RTE makes the switch value available to the application.",
    "publish(logical);",
    "RTE input",
    c.frozen ? "/* update suppressed */" : "buffer = logical;",
    power(state.rte),
  );
  const release = Math.ceil((read + 3) / c.period) * c.period;
  if (!c.scheduled) {
    emit(
      release,
      4,
      "No task activation. The lamp runnable did not execute.",
      "checkSchedule();",
      "Task dispatch",
      "return enabled;",
      "SKIPPED",
      true,
    );
    return steps;
  }
  state.request = state.rte;
  emit(
    release,
    4,
    "The periodic headlight runnable follows the RTE input. Its period is " +
      c.period +
      " ms.",
    "request = decide();",
    "Headlight runnable",
    "return buffer;",
    power(state.request),
  );
  state.command = state.request;
  emit(
    release + 1,
    5,
    "The application sends a logical request through its generated interface.",
    "send(request);",
    "RTE output",
    "command = request;",
    power(state.command),
  );
  state.route = c.output;
  emit(
    release + 2,
    6,
    c.output
      ? "The logical lamp maps to " +
          channel(c.output) +
          ". The physical lamp is on DIO_03."
      : "No output channel mapped",
    "output = mapLamp();",
    "IoHwAb output",
    "return " + (c.output ? channel(c.output) : "INVALID") + ";",
    channel(c.output),
    !c.output,
  );
  if (!c.output) return steps;
  if (c.output === 3) state.pin = state.command;
  emit(
    release + 3,
    7,
    "Write " +
      level(state.command) +
      " to " +
      channel(c.output) +
      ". The lamp driver input is now " +
      level(state.pin) +
      ".",
    "drive(output, command);",
    "DIO output",
    "Dio_WriteChannel(" +
      channel(c.output) +
      ", " +
      level(state.command) +
      ");",
    level(state.command),
  );
  state.lamp = state.pin && !c.open;
  emit(
    release + 5,
    8,
    c.open
      ? "The load is disconnected. No current reaches the lamp."
      : state.lamp
        ? "The power stage supplies the lamp. Feedback measures 2.4 A."
        : "The lamp draws no current. Compare the request and output pin.",
    "current = measureLoad();",
    "Fixture feedback",
    "return readCurrent();",
    state.lamp ? "2.4 A" : "0.0 A",
  );
  return steps;
}
export function contact(c: Config, on: boolean, t: number) {
  return c.bounce && ((t >= 1 && t < 4) || (t >= 7 && t < 12)) ? !on : on;
}
export function verify(c: Config) {
  const up = capture(c, true),
    hit = up.at(-1)!;
  const down = capture(c, false, hit.signals),
    off = down.at(-1)!;
  return [
    {
      name: "ON reaches the lamp",
      pass:
        !hit.stop && hit.signals.lamp && hit.signals.pin && hit.signals.request,
    },
    {
      name: "OFF removes current",
      pass:
        !off.stop &&
        !off.signals.lamp &&
        !off.signals.pin &&
        !off.signals.request,
    },
    { name: "Reject switch bounce", pass: !c.bounce || c.debounce >= 5 },
    {
      name: "Both edges within 50 ms",
      pass: !hit.stop && !off.stop && Math.max(hit.time, off.time) <= 50,
    },
  ];
}
export function arxml(c: Config) {
  const channels = [1, 2, 3, 4].map(
    (n) =>
      "<ECUC-CONTAINER-VALUE>\n  <SHORT-NAME>" +
      channel(n) +
      "</SHORT-NAME>\n</ECUC-CONTAINER-VALUE>",
  );
  return [
    {
      name: "Port",
      role: "Set pin directions before the first read or write.",
      xml:
        "<!-- Startup: " +
        (c.initialized ? "configure pins" : "skipped") +
        " -->\n<!-- DIO_01 input · DIO_03 output -->",
    },
    {
      name: "Dio",
      role: "Symbolic channel names identify physical pins in this example.",
      xml: channels.join("\n"),
    },
    {
      name: "IoHwAb",
      role: "Bind the logical switch and lamp to the board channels.",
      xml:
        "<!-- Switch → " +
        channel(c.input) +
        " · " +
        (c.activeHigh ? "high" : "low") +
        " active -->\n<!-- Lamp → " +
        channel(c.output) +
        " -->\n<!-- Filter " +
        c.debounce +
        " ms -->",
    },
    {
      name: "RTE",
      role: "Pass the input to the runnable and carry the output request.",
      xml:
        "<VARIABLE-DATA-PROTOTYPE>\n  <SHORT-NAME>SwitchState</SHORT-NAME>\n</VARIABLE-DATA-PROTOTYPE>\n<!-- Input update " +
        (c.frozen ? "frozen" : "enabled") +
        " -->",
    },
    {
      name: "OS / runnable",
      role: "An RTE timing event maps to a scheduled task. Period is shown in seconds.",
      xml:
        "<TIMING-EVENT>\n  <SHORT-NAME>HeadlightTick</SHORT-NAME>\n  <PERIOD>" +
        (c.period / 1000).toFixed(3) +
        "</PERIOD>\n</TIMING-EVENT>\n<!-- Task " +
        (c.scheduled ? "enabled" : "disabled") +
        " -->",
    },
  ];
}
