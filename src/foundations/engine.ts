export const layers = [
  [
    "Application",
    "SWC",
    "Headlight control",
    "var(--brand)",
    "The software component decides whether to request light. In this example it follows the switch.",
  ],
  [
    "Runtime Environment",
    "RTE",
    "Data exchange",
    "var(--teal)",
    "The generated interface carries data and service calls between the component and basic software.",
  ],
  [
    "ECU Abstraction",
    "IoHwAb",
    "I/O hardware abstraction",
    "var(--blue)",
    "This Basic Software module maps a logical signal like Headlight to a specific I/O channel.",
  ],
  [
    "Microcontroller Abstraction",
    "MCAL",
    "Digital I/O driver",
    "var(--purple)",
    "The DIO driver in Basic Software reads and writes digital pins on the microcontroller.",
  ],
  [
    "Hardware",
    "HW",
    "Switch & lamp",
    "var(--muted)",
    "A switch provides the electrical input. An output pin controls a lamp driver that powers the headlight.",
  ],
];
export function trace(on: boolean, fault = false) {
  const value = on ? "HIGH" : "LOW";
  const events: [number, string][] = [
    [4, "Switch input goes " + value],
    [3, "DIO reads the input pin"],
    [2, "Map input to switch state"],
    [1, "Deliver switch state to SWC"],
    [0, "Request lamp " + (on ? "ON" : "OFF")],
    [1, "Forward output request"],
    [2, "Select lamp channel"],
    [3, "Write output pin " + value],
    [4, "Headlights " + (on ? "ON" : "OFF")],
  ];
  if (fault)
    return [
      ...events.slice(0, 6),
      [2, "No output channel mapped"] as [number, string],
    ];
  return events;
}
