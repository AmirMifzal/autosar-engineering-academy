export const levels = [
  "Automotive fundamentals",
  "AUTOSAR architecture",
  "Communication stack",
  "System services",
  "Memory stack",
  "Diagnostic stack",
  "Functional safety & E2E",
  "Measurement & calibration",
  "MCAL & hardware",
  "Automotive cybersecurity",
  "Configuration & integration",
  "Advanced engineering",
];
export const practice = [15, 11, 2, 3, 13, 4, 13, 13, 8, 11, 5, 6];
export const lessons = [
  [
    [
      "From pedal to motion",
      "The accelerator is a sensor. An engine controller interprets the driver’s request and regulates torque. A transmission chooses the ratio that converts shaft rotation into wheel speed. A lower gear increases wheel torque for a given engine torque.",
      "A speed sensor measures rotation, not road speed directly. With 2 m tyre circumference and 10 wheel revolutions per second, vehicle speed is 20 m/s or 72 km/h without slip. During braking the ABS ECU compares wheel behavior and modulates brake pressure. Steering assist uses torque and angle signals. ADAS can request action through supervised interfaces.",
      "At 10 revolutions/s and 2 m per revolution, what is speed?",
      "72 km/h",
      "20 km/h",
    ],
    [
      "Inside an ECU",
      "An ECU is the whole electronic assembly. The MCU is its programmable chip. A fused supply, regulator, signal conditioning, network transceiver and output stages let the chip read and drive the vehicle.",
      "Track an ambient sensor from supply and ground through ADC samples, scaling and a threshold to a DIO enable and a lamp driver. The pin cannot supply lamp current. Check supply and feedback independently. A brownout can reset the MCU before a pending flash job finishes.",
      "Which part supplies lamp current?",
      "Output stage",
      "MCU logic pin",
    ],
    [
      "Networks and diagnostics",
      "CAN broadcasts prioritized frames to listening nodes. LIN uses a scheduled header and response for inexpensive devices. FlexRay has synchronized time slots. Automotive Ethernet uses switched links and supports IP services.",
      "A gateway may forward a whole payload or decode and repack signals. For a stale cluster reading, compare sensor data, source frame, gateway output and receiver timestamp before replacing hardware. A tester requests DTCs and freeze frames. A DTC records a symptom, not proof that a component failed.",
      "Which network schedules a header and response?",
      "LIN",
      "Classic CAN",
    ],
  ],
  [
    [
      "Why layer the software?",
      "Classic separates software components from ECU-specific services through a generated Runtime Environment. The Virtual Functional Bus describes logical communication before deployment. Adaptive targets service-oriented applications on a richer execution platform.",
      "Move a temperature receiver from a local port to a second ECU. Reuse the port contract but revisit deployment, latency, update semantics and failure policy. BSW provides services, ECU abstraction hides wiring, MCAL controls peripherals. A CDD handles special hardware constraints with project-specific integration responsibilities.",
      "Which view precedes ECU mapping?",
      "VFB",
      "CAN mailbox",
    ],
    [
      "Ports, runnables and events",
      "A sender provides a typed data element to receivers. A client invokes an operation offered by a server. A runnable is an executable component entry point. A timing or data event can cause its execution.",
      "A receiver reading a last value can miss intermediate samples. A queue trades memory for preservation of events. Identify the runnable to task mapping and distinguish an RTE data event from the interrupt that initially received the frame. Client calls can introduce blocking or asynchronous completion.",
      "Which interaction models an operation call?",
      "Client–Server",
      "Sender–Receiver",
    ],
    [
      "From descriptions to runnable code",
      "ARXML carries model objects and references. A SYSTEM description captures deployment and network mappings. An ECU Extract narrows the system view for one target ECU. ECUC values configure the ECU software.",
      "Trace one port data element through system signals, I-signals and PDU mappings. Resolve references against the same release and variant. RTE and BSW generators consume related inputs. A schema-valid file can still refer to the wrong PDU or activation period.",
      "What narrows a system view to one ECU?",
      "ECU Extract",
      "Linker map",
    ],
  ],
  [
    [
      "Follow the lighting command",
      "An SW-C writes a boolean. The RTE reaches COM, which updates a field. PduR chooses a path, CanIf resolves a CAN handle and the CAN driver submits the frame. The receiver reverses these responsibilities.",
      "A successful send call need not mean the remote application acted. Trace acceptance, controller completion, receiver indication, COM unpacking, runnable activation and current feedback separately. CanTp handles segmented payloads. IpduM selects layouts and SecOC can add authenticated protection.",
      "Which module interprets a packed signal?",
      "Com",
      "PduR",
    ],
    [
      "Bit packing and freshness",
      "For a byte-aligned 16-bit unsigned value 0x1234, little endian sends 34 12 and big endian sends 12 34. For an unaligned signal also check start-bit convention and numbering.",
      "Periodic transmission repeats on a cycle. Direct transmission reacts to eligible updates. Mixed combines them. Filters may influence mode choice or Rx updates. Review group state, update bits, ComFirstTimeout and ComTimeout. A stale command with continuing frames can be a mapping or update-bit issue.",
      "Little endian 0x1234 starts with which byte?",
      "34",
      "12",
    ],
    [
      "Networks beyond CAN",
      "ComM coordinates demand. A bus state manager controls channel availability while Nm and a network-specific NM coordinate network activity. Communication mode alone does not prove data delivery.",
      "LIN uses LinSM, LinIf including LinTp, and Lin. FlexRay combines FrSM, FrNm, FrTp, FrIf and Fr. Ethernet uses EthSM, EthTrcv, EthIf, Eth, TcpIp and SoAd. Sd discovers service instances. SOME/IP serialization and optional segmentation differ from DoIP diagnostic routing.",
      "Which component discovers services?",
      "Sd",
      "EthTrcv",
    ],
  ],
  [
    [
      "From reset to sleep",
      "After reset, platform startup establishes memory and clocks. EcuM coordinates initialization and wakeup. BswM evaluates indications to run configured action lists. Shutdown can include WriteAll and wake-source preparation.",
      "Trace Mcu clock readiness, OS start, SchM scheduling and ComM requests. A time base from StbM differs from a local OS counter. Check wake validation before assuming a bus wake means full operation. Review WdgM checkpoints, WdgIf trigger conditions and Wdg window before interpreting an ECU reset.",
      "Which component evaluates mode rules?",
      "BswM",
      "WdgIf",
    ],
    [
      "Budget a main function",
      "BSW main functions need scheduled CPU time. Estimate utilization by adding execution time divided by period across tasks.",
      "A low average load can still hide deadline misses caused by non-preemptive blocking. Measure worst response including interrupts and contention. A missing periodic call can stall a transport or queue despite successful initialization.",
      "Can blocking cause misses below 100% load?",
      "Yes",
      "No",
    ],
  ],
  [
    [
      "What survives power loss?",
      "The application edits a RAM block. A ROM default may supply initial data. NvM manages logical blocks and asynchronous jobs. MemIf can direct jobs to Fee and Fls or Ea and Eep.",
      "ReadAll restores selected blocks. WriteAll processes eligible changed blocks according to configuration. Wait for job completion before power removal. CRC can detect corruption but cannot guarantee atomic writes. Check pending jobs, callback wiring, main functions, redundant copies and recovery policy.",
      "When is a queued write known to be complete?",
      "After successful job completion",
      "When queued",
    ],
  ],
  [
    [
      "From monitor to tester",
      "Dem qualifies events and stores selected records. Dcm interprets UDS requests. Det reports software errors, Dlt carries logs, and FiM can inhibit functions based on event state.",
      "Read status masks and freeze frames before clearing. Sessions control service availability. Security access is an authorization mechanism. UDS can travel through CanTp with first, flow-control and consecutive frames or through DoIP. A negative response begins with 7F followed by service and reason.",
      "Who owns diagnostic event memory?",
      "Dem",
      "Det",
    ],
  ],
  [
    [
      "Protect a communication path",
      "ISO 26262 addresses functional safety of road vehicle electrical and electronic systems. Hazard analysis considers severity, exposure and controllability. ASIL A through D express increasing integrity demands.",
      "Freedom from interference concerns effects such as memory corruption, timing interference and unintended communication. E2E addresses selected communication faults. Assess residual risk, fault reaction timing and independence for the actual safety concept. A CRC alone cannot establish an ASIL.",
      "What does E2E alone establish?",
      "Detection of selected faults",
      "Vehicle safety certification",
    ],
    [
      "Counter, Data ID and CRC",
      "An alive or sequence counter advances modulo a profile-specific range. Delta is the modular difference between successive samples. A repeated value suggests a duplicate. An unexpected jump may mean losses.",
      "Compare Profile 1 with its 4-bit counter excluding 15 and configurable Data ID modes to Profile 2 with all 16 values and a counter-indexed ID list. Protect and Check use per-stream state. Map check results to a state machine before deciding data usability. A wrapper or E2EXf may integrate the library. Review the callout study if transformers are absent.",
      "Which field binds protection to a data stream?",
      "Data ID",
      "CAN bitrate",
    ],
  ],
  [
    [
      "Connect a measurement tool",
      "XCP is a bus-independent master/slave protocol. CCP is its CAN-oriented predecessor. An A2L description maps names, addresses, conversions and units for a matching build.",
      "CONNECT negotiates a session. CTOs carry commands and responses. DTOs carry event-driven DAQ samples or STIM data. Static lists are predefined, dynamic lists allocated by the master. Group related samples at one event for consistency. Block transfers can reduce overhead. Budget bus load separately on CAN and Ethernet. Restrict memory access to authorized calibration areas.",
      "What describes scaling and units?",
      "A2L",
      "CAN ID alone",
    ],
  ],
  [
    [
      "From register to actuator",
      "Mcu sets clocks. Port assigns pin functions. Dio accesses digital levels. Adc converts voltages. Pwm varies duty. Gpt measures intervals. Icu captures edges. Spi clocks data to peripherals.",
      "Trace a timer compare through its register, interrupt flag, ISR and callback. DMA can fill a sample buffer without a CPU read per conversion. Check ownership and cache visibility before consuming it. CAN, LIN and Ethernet need controllers and physical interfaces. Watchdog servicing and flash or EEPROM writes have timing constraints.",
      "Which module selects a pin function?",
      "Port",
      "Dio",
    ],
  ],
  [
    [
      "Authenticity versus integrity",
      "A CRC detects many accidental changes. E2E can add stream identity and sequence monitoring. A keyed message authentication code helps verify origin and integrity. Freshness addresses replay.",
      "ISO/SAE 21434 frames risk management across the lifecycle. SecOC combines authentic data with configured freshness and authentication information. Csm routes cryptographic jobs via CryIf to a Crypto Driver. KeyM supports key and certificate management. Account for verification failures and synchronization loss.",
      "What establishes keyed authenticity?",
      "A MAC",
      "A CRC",
    ],
  ],
  [
    [
      "Integrate generated code",
      "Resolve ARXML references, select variants, configure BSW and RTE dependencies, generate consistently, compile with matching headers and inspect the linker map.",
      "Pre-compile choices affect compilation. Link-time choices use linked configuration objects. Post-build data can vary after compilation where explicitly supported. Trace initialization, callbacks and MainFunctions in generated code. Compare effective settings with vendor release notes and test the actual variant.",
      "Which evidence shows section placement?",
      "Linker map",
      "ARXML schema",
    ],
  ],
  [
    [
      "Prove behavior under load",
      "Unit tests isolate logic. Integration tests exercise boundaries. System tests evaluate complete requirements. SIL runs software against models. HIL couples real hardware to simulated surroundings.",
      "On multicore ECUs review OS applications, memory protection, spinlock time and shared data ownership. Estimate bus utilization from frame bits including overhead times rate divided by bitrate. Validate worst-case bursts at gateways, partial networking wakeups and fault recovery. Optimize only after measuring latency and CPU load.",
      "Which platform includes physical ECU hardware?",
      "HIL",
      "SIL",
    ],
  ],
];
export const terms: Record<string, string> = {
  Signal:
    "A named value with a meaning and representation, such as a light request.",
  "Signal group":
    "Related signals transferred together to preserve a consistent snapshot.",
  SDU: "Service data unit. Payload handed to a layer by its client.",
  "I-SDU":
    "Interaction-layer service data. Think of the application information before interaction-layer packaging. Confirm terminology in the interface contract.",
  "I-PDU":
    "Interaction-layer protocol data unit. COM packs signals into this byte layout.",
  "N-PDU":
    "Network-layer protocol data unit. A transport segment may include protocol control information.",
  "L-PDU":
    "Data link layer protocol data unit associated with link transmission.",
  "CAN frame":
    "On-wire information with arbitration, control, data, CRC, acknowledgment and frame delimiters.",
  "CAN ID":
    "Arbitration identifier. For competing standard data frames, the smaller identifier wins.",
  LinTp:
    "LIN transport protocol specified with LinIf. Search LinIf for the shared specification.",
  ECU: "Electronic control unit. Hardware plus the software responsible for one or more functions.",
  MCAL: "Microcontroller abstraction layer. Drivers encapsulate device-specific register access.",
  "SW-C": "Software component connected via typed ports.",
  DTC: "Diagnostic trouble code linked to a monitored failure.",
  ARXML: "XML representation of AUTOSAR model elements and their references.",
  ISRs: "Interrupt service routines respond to configured hardware events.",
  VFB: "Virtual Functional Bus. Logical communication before ECU deployment.",
  PDU: "Protocol data unit. Includes a layer’s data and any control information it adds.",
  DBC: "CAN database describing message layouts and signal encoding.",
  ASIL: "Automotive safety integrity level derived from hazard analysis.",
  DAQ: "Data acquisition. Measurements sampled on configured events.",
  STIM: "Stimulation. Data sent from a measurement tool toward the ECU.",
};
import { workshops } from "./workshops";
workshops.forEach((w, i) => lessons[i].push(w));
