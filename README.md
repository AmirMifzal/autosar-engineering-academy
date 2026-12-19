# AUTOSAR Engineering Academy

[Open the academy](https://amirmifzal.github.io/autosar-engineering-academy/) on GitHub Pages. In Chrome or Samsung Internet, open the browser menu and choose Install or Add to Home screen if available. On iPhone, use Safari’s Share menu and Add to Home Screen. Open the site online once before going offline. Browser data clearing removes cached lessons and local progress.

## Deployment

The main branch holds the source. GitHub Pages serves the root of gh-pages. Run `pnpm build` then `pnpm test` and publish the contents of `dist` to that branch. `src/site.json` sets the Pages base for Vite, the manifest, and the service worker. Change it if you rename the repository. Run `node tests/pages.mjs` for a scoped offline and WebGL recovery test. Set `PAGES_TEST_URL` to the full site URL with a trailing slash to test the deployment.

## OBD-II lab

Open Diagnostics, CAN monitor or Virtual vehicle. Demo Mode uses generated ELM327 replies and resets its sample faults each time you connect. To try a compatible BLE adapter on a parked vehicle, open the HTTPS site in Android Chrome or a desktop Chromium browser with Web Bluetooth enabled. Choose Connect Vehicle (BLE) and select the adapter. Bluetooth Classic serial and Wi-Fi dongles are outside this interface. Use Demo Mode if the Bluetooth API is unavailable.

The console shows the newest 160 Tx/Rx entries in memory. It does not upload or persist vehicle data. Polling pauses in hidden tabs. Leaving the three linked workspaces or closing the page ends the session. Disconnect to resume the independent simulator. Never interact with the app while driving.

The transport discovers FFF0, 18F0 and Nordic UART services, waits for notifications, then sends ATZ, ATE0, ATL0 and ATSP0. The parser expects headers off and normal ELM formatting. It displays the first matching Mode 01 response and aggregates Mode 03 codes without attributing them to a particular ECU. Unknown PIDs show a dash. A timeout closes the session so late bytes cannot be read as the next reply. A BLE connection only confirms adapter access. Vehicle support varies.

Mode 04 is never polled. Its confirmation dialog authorizes a single request to the selected source. On a vehicle, this can erase emissions codes and freeze frames and reset readiness monitors. Follow the vehicle service instructions, record the fault data first and avoid clearing faults for practice. Use Demo Mode for learning.

The depicted Classic CAN receive sequence is illustrative. CanTp delivers to PduR after transport handling. DCM may consult DEM. The browser only sees the adapter's diagnostic payloads. See the [ELM327 datasheet](https://elg-corporate.com/uploads/2019/12/ELM327DS.pdf), [AUTOSAR R21-11 DCM](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_DiagnosticCommunicationManager.pdf), [PDU Router](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_PDURouter.pdf) and [Chrome Web Bluetooth guide](https://developer.chrome.com/docs/capabilities/bluetooth). The tests use a mock GATT server and demo frames. Physical adapter validation is still needed.

## Offline file

Open **dist/index.html** directly in Edge or Chrome. The single file includes the images, fonts, data, simulations and previous Foundations lesson. Public reference links need an internet connection. The simulator works without a vehicle or account. Use the HTTPS site for optional Bluetooth access.

Use the moon or sun in the top bar to switch between the default light theme and night mode. Each browser remembers its choice.

The dashboard, Lighting control, Virtual vehicle and Foundations all use the 3D network lab vehicle model. Drag or use the rotate button to turn the car. The arrow keys turn it in smaller steps. Double-click the car or press Home with the canvas focused to reset. Previews redraw on demand and need WebGL 2. In Driving inputs, engine power turns on the front lamps and the brake pedal lights the rear lamps.

CAN monitor opens paused. A fresh session starts at 0.00 s with no simulated frames. Start begins capture, Pause freezes it, and Step advances 10 ms once. Reset clears the buffer. Opening the monitor from another lighting lab keeps its existing frames available for inspection and pauses the clock.

The dashboard opens the 3D lab from **Launch simulator**. The adjacent course button opens the first unfinished lesson. Quick Launch Labs includes the driving simulator under Virtual vehicle. Course recommendations follow local progress and all levels remain open.

## 3D network lab

Open **dist/network.html** for the standalone module or choose **3D network lab** in the academy dashboard, Engineering labs sidebar, or mobile Labs menu. A direct academy link can end in `index.html#network-3d`. Both builds run offline. The 3D viewport requires WebGL 2. The inspector and playback remain usable without it.

To embed the self-contained module, place network.html alongside the host lesson and use this HTML. Append `?theme=night` to the iframe URL for an initial dark theme.

```html
<iframe src="./network.html" title="Classic AUTOSAR vehicle networking"
  loading="lazy" style="width:100%;height:clamp(650px,92dvh,1050px);border:0"></iframe>
```

1. Choose a scenario and press Play. Tap a packet to pause and inspect it. Pick a trace step to jump directly to it. Selecting the physical bus step places the packet partway along the wire.
2. Drag to orbit, zoom with pinch or wheel, and use the camera menu or Reset view. X-ray ranges from solid through translucent to wireframe. The bus filter only changes visibility. Select All to see both legs of a routed scenario.
3. Choose any ECU by its marker, label or the inspector dropdown. An ECU outside the current path opens a related example. Select a scenario again to restart. The mobile inspector expands from its handle and has separate playback buttons.

The sample CAN IDs, LIN frame IDs, UDP ports, timings and payloads are invented teaching data. CAN is broadcast. The moving copies illustrate delivery to the modeled listeners on one shared network. The BCM is the LIN scheduler. Its separate lamp command illustrates one possible logical mapping of brake state. This exercise does not define a road vehicle brake circuit. The speed example forwards the full I-PDU through a configured gateway route from CanIf to SoAd. Compare the [R21-11 PDU Router specification](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_PDURouter.pdf), especially section 9.3. The packet metadata shows application bytes and illustrative cycle time. Playback is deliberately slower than the displayed cycles.

### Extending the module

- Edit `src/network/network.json` to add an ECU with a unique id, label, role, sample key and position [x, y, z]. The nose faces negative X, Y points up. Add cable endpoints and optional spline waypoints in edges. The branch graph must connect the sender to every receiver on its bus.
- Add a messages entry with sender, receivers, bus, addressing, hex bytes, cycle, signal explanation and outcome. A scenario lists its frame keys in order. The diagram follows the cable graph in either direction. Additional module notes live under modules as transmit and receive text. Only insert a module into layers if the actual data path uses it. Specialized behaviors such as DCM transport or DEM event storage need corresponding logic in Scenarios.ts.
- NetworkLab.tsx owns playback and selection. Scene.tsx manages OrbitControls, camera framing, picking and rendering. VehicleModel.ts and WiringHarness.ts construct the geometry. InspectorPanel.tsx renders the responsive trace. Run `pnpm build` to regenerate both pages and `pnpm test` to check the data links, traces and browser interactions.

## Phone and tablet layout

At 920 CSS pixels and below, the bottom bar opens Home, Learn, Labs, Modules and More. Swipe the course cards, choose a level and lesson from the menus, or tap Labs to switch experiments. On small screens a CAN row opens its decoder. Tap the signal plot to pause, then move Inspect to read individual samples. The scheduler has a separate interval slider for precise selection.

To use a phone, serve the contents of dist from a static website or transfer the single dist/index.html file to a browser that supports local HTML and JavaScript. Some phone file-preview apps disable scripts. For a local preview on a trusted private Wi-Fi network, run `pnpm exec vite preview --host 0.0.0.0` from the project after the build. Open the Network URL printed by Vite on the phone. This makes the preview available to other devices on reachable networks until you press Ctrl+C. Do not use this command on public networks. Browser progress is local to each device and site address.

## First session

1. Start with Learning path, levels 1 to 3. Choose Advanced in the header for engineering notes and indexed API links. Ctrl K opens search.
2. In Virtual vehicle start the engine, change accelerator and brake, then disable the gateway. Observe the ABS and cluster, compare the receiver byte order, step the clock and replay up to 30 seconds of recorded state.
3. In Lighting control the BCM sends LightingCmd to the FLM. Turn the lamp on, disconnect the load and inspect the current feedback. Compare a communication loss using the same inputs.
4. Try Missions. Each of the seven exercises has a measurable completion condition. Opening a mission replaces the current experiment. Exit restores the saved configuration.
5. Use Configuration for draft tests. Apply to restart the virtual ECUs and save outside missions. Export settings, test results, traces or the lighting DBC from their respective workspaces.

## Scope

- 12 levels and 32 concise lessons. 21 process diagrams. 100 BSW entries, 9 libraries and 5 supporting headers in the directory. LinTp shares the LinIf document. SchM refers to the RTE specification.
- Course content, examples and simulations are educational. The diagram paths illustrate one deployment, not universal initialization sequences. The module directory combines individual notes with a shared contract exercise. Specialized labs cover selected paths. The remaining entries have introductory coverage, not a complete implementation or conformance suite.
- Simulation time advances on the lighting-related pages. The 10 ms lighting model has fixed delay, cyclic Tx, sampled inputs and a bounded history. The separate vehicle model releases one frame per sender per tick and compares standard CAN data-frame IDs. Payloads, thresholds, feedback, DTCs and fault reactions are examples. It is not a physics, timing or safety validation tool.
- CRC check values can be tested with ASCII 123456789. The E2E bench illustrates selected P01 and P02 layouts with a simplified acceptance policy. Diagnostic payloads, segmentation, session examples, NvM persistence and XCP transfers are intentionally scoped models. Tests never connect to hardware.
- Local storage holds completed lessons, bookmarks, scores, mission badges, theme, lab configuration and virtual memory blocks. The browser controls storage for file URLs. Private browsing, moving the file or clearing site data can affect persistence.

## Development

Use Node 24 and pnpm 11. Run `pnpm install --frozen-lockfile`, `pnpm dev` and `pnpm build`. The build emits the academy and the standalone 3D module. `pnpm test` runs model checks and headless Edge browser tests. Use `node --test tests/engine.mjs tests/models.test.mjs` for just the deterministic tests.

- src/course.ts and workshops.ts contain the curriculum, flows.ts the sequence studies, inventory.json the catalogue, guides.json the original role summaries and spec.json a PDF text index of identifiers and page occurrences.
- src/engine.ts, schedule.ts and bench.ts hold deterministic models. src/store.ts manages scenario state, progress and completion criteria. Vehicle.tsx implements the independent driving bench.
- The Foundations lab runs in an iframe with the shared palette from src/palette.css. The build regenerates src/foundations/lab.html before embedding it. Run `pnpm foundations` after editing that lab during development.
- Local Inter and IBM Plex Mono font licenses reside in src/fonts. The car illustration was created for this project.

## Sources and validation limits

- [AUTOSAR Classic R21-11 inventory](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_TR_BSWModuleList.pdf). Module pages link to R21-11 specifications. The API index is a search aid extracted from document text. Occurrences may be examples, variants or generated patterns and page references can point to discussion rather than declaration. Check names, signatures, service contracts and availability in the matching SWS and generated headers.
- [AUTOSAR system description](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_TPS_SystemTemplate.pdf), [COM](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_COM.pdf), [CRC](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_CRCLibrary.pdf), [E2E](https://www.autosar.org/fileadmin/standards/R21-11/FO/AUTOSAR_PRS_E2EProtocol.pdf).
- [ASAM XCP](https://www.asam.net/standards/detail/mcd-1-xcp/) and [A2L](https://www.asam.net/standards/detail/mcd-2-mc/).
- [ISO 26262-9](https://www.iso.org/standard/68391.html) and [ISO/SAE 21434](https://www.iso.org/standard/70918.html). This academy does not claim safety or cybersecurity compliance.
