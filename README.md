# AUTOSAR Engineering Academy <img src="public/icon-192.png" alt="AUTOSAR Engineering Academy" width="32" align="right" />

*An interactive web platform for learning Classic AUTOSAR R21-11, ECU networking, and OBD-II diagnostics.*

*Built with the tools and technologies:*

![React](https://img.shields.io/badge/React-61DAFB.svg?style=flat-square&logo=React&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6.svg?style=flat-square&logo=TypeScript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF.svg?style=flat-square&logo=Vite&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6.svg?style=flat-square&logo=CSS3&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000.svg?style=flat-square&logo=Three.js&logoColor=white)
![React Flow](https://img.shields.io/badge/React%20Flow-FF0072.svg?style=flat-square)
![Zustand](https://img.shields.io/badge/Zustand-443E38.svg?style=flat-square)
![Radix UI](https://img.shields.io/badge/Radix%20UI-161618.svg?style=flat-square&logo=RadixUI&logoColor=white)
![Motion](https://img.shields.io/badge/Motion-0055FF.svg?style=flat-square)
![Lucide](https://img.shields.io/badge/Lucide-F56565.svg?style=flat-square)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33.svg?style=flat-square&logo=Playwright&logoColor=white)
![Prettier](https://img.shields.io/badge/Prettier-F7B93E.svg?style=flat-square&logo=Prettier&logoColor=black)
![pnpm](https://img.shields.io/badge/pnpm-F69220.svg?style=flat-square&logo=pnpm&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933.svg?style=flat-square&logo=nodedotjs&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26.svg?style=flat-square&logo=html5&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E.svg?style=flat-square&logo=javascript&logoColor=black)
![Web Bluetooth](https://img.shields.io/badge/Web%20Bluetooth-0082FC.svg?style=flat-square&logo=bluetooth&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-5A0FC8.svg?style=flat-square&logo=PWA&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-2088FF.svg?style=flat-square&logo=githubactions&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222222.svg?style=flat-square&logo=githubpages&logoColor=white)

---

## 📄 Table of Contents

- [✨ Overview](#-overview)
- [📌 Features](#-features)
- [📁 Project Structure](#-project-structure)
  - [📂 Project Index](#-project-index)
- [🚀 Getting Started](#-getting-started)
  - [📋 Prerequisites](#-prerequisites)
  - [🔧 Installation](#-installation)
  - [💻 Usage](#-usage)
  - [🧪 Testing](#-testing)
  - [🙌 Acknowledgments](#-acknowledgments)

---

## ✨ Overview

**AUTOSAR Engineering Academy** (`autosar-engineering-academy`) is an interactive web-based e-learning platform for exploring **Classic AUTOSAR R21-11** fundamentals, automotive ECU networking, and diagnostic workflows. Built with React, TypeScript, Vite, modular CSS, and Three.js, it combines a structured 12-level curriculum dashboard with a standalone **3D sedan network lab**, deterministic simulation labs, and a **Web Bluetooth OBD-II reader** that supports both live ELM327-compatible adapters and a built-in Demo Mode.

The application runs as an installable Progressive Web App and is deployed to GitHub Pages via GitHub Actions. Throughout the diagnostic tools, it maintains an explicit boundary separating external **SAE J1979 OBD-II** communication from internal conceptual **Classic AUTOSAR R21-11** stack modeling.

---

## 📌 Features

- **[Headlight control lab](https://amirmifzal.github.io/autosar-engineering-academy/#foundations)** — Switch modes without discarding the capture. Beginner covers the single-ECU path from a switch to a lamp. Advanced includes a teaching debugger, configurable board bindings, timing measurements, ARXML examples, nine fault cases and a separate assessment. The lab runs entirely in the browser. Its C-like operations, channel names, timing assumptions, current and XML fragments are illustrative. It never sends vehicle commands.
- **Structured 12-Level Curriculum:** Guided study dashboard with course progression, scheduling, reference library, guides, quizzes, and foundational modules (`course.ts`, `schedule.ts`, `Study.tsx`, `Library.tsx`, `Config.tsx`, `guides.json`, `quiz.json`, `foundations/`).
- **Interactive 3D Sedan Network Lab:** Mobile-friendly Three.js 3D vehicle viewer and dedicated standalone network lab (`Car.tsx`, `Vehicle.tsx`, `network/`, `network.html`) for inspecting ECU topology and tracing signals.
- **Deterministic Simulation & Engineering Labs:** Interactive workbench powered by a deterministic engine (`engine.ts`, `bench.ts`), signal flows (`flows.ts`), oscilloscope view (`Scope.tsx`), instruments (`Instruments.tsx`), experiments (`Experiments.tsx`), engineering views (`Engineering.tsx`), feedback panel (`Feedback.tsx`), and hands-on workshops (`workshops.ts`) covering labs such as Virtual Vehicle, Lighting Control, and CAN monitoring.
- **Web Bluetooth OBD-II Reader with Demo Mode:** Live telemetry polling for ELM327-compatible BLE adapters (`ObdPanel.tsx`, `obdService.ts`, `obdStore.ts`), with a built-in Demo Mode fallback for browsers that do not support Web Bluetooth.
- **Explicit Protocol Separation:** Clear disclaimers distinguish live external **SAE J1979** OBD-II polling from internal conceptual **Classic AUTOSAR R21-11** diagnostic simulation.
- **Modular Custom CSS & Accessible Responsive Layout:** Mobile and desktop layouts styled with dedicated CSS modules (`palette.css`, `identity.css`, `dashboard.css`, `details.css`, `obd.css`, `responsive.css`, `style.css`) and Radix UI components, targeting WCAG AA contrast readability.
- **Offline-Ready PWA Packaging:** Includes service worker (`sw.js`), app manifest (`manifest.webmanifest`), home-screen icons (`public/icon-180.png`, `icon-192.png`, `icon-512.png`), and `vite-plugin-singlefile` build support for static GitHub Pages deployment.
- **Automated Model & Browser Verification:** Covers deterministic model tests and headless browser checks via `playwright-core` for the dashboard, engine, foundations, 3D network lab, OBD-II BLE/UI flows, appearance, routes, and responsive views (`tests/`).

---

## 📁 Project Structure

```sh
└── /
    ├── index.html
    ├── package.json
    ├── pnpm-lock.yaml
    ├── pnpm-workspace.yaml
    ├── public/
    │   ├── icon-180.png
    │   ├── icon-192.png
    │   └── icon-512.png
    ├── README.md
    ├── src/
    │   ├── bench.ts
    │   ├── Car.tsx
    │   ├── Config.tsx
    │   ├── course.ts
    │   ├── dashboard.css
    │   ├── details.css
    │   ├── engine.ts
    │   ├── Engineering.tsx
    │   ├── Experiments.tsx
    │   ├── Feedback.tsx
    │   ├── flows.ts
    │   ├── fonts/
    │   ├── foundations/
    │   ├── guides.json
    │   ├── identity.css
    │   ├── Instruments.tsx
    │   ├── inventory.json
    │   ├── Library.tsx
    │   ├── main.tsx
    │   ├── network/
    │   ├── obd.css
    │   ├── ObdPanel.tsx
    │   ├── obdService.ts
    │   ├── obdStore.ts
    │   ├── pages.mjs
    │   ├── palette.css
    │   ├── quiz.json
    │   ├── responsive.css
    │   ├── schedule.ts
    │   ├── Scope.tsx
    │   ├── site.json
    │   ├── spec.json
    │   ├── store.ts
    │   ├── Study.tsx
    │   ├── style.css
    │   ├── sw.js
    │   ├── types.d.ts
    │   ├── Vehicle.tsx
    │   └── workshops.ts
    ├── tests/
    │   ├── appearance.mjs
    │   ├── browser.mjs
    │   ├── catalogue.mjs
    │   ├── dashboard.mjs
    │   ├── engine.mjs
    │   ├── foundations.mjs
    │   ├── headlight.mjs
    │   ├── headlight-ui.mjs
    │   ├── models.test.mjs
    │   ├── network.mjs
    │   ├── obd-ble.mjs
    │   ├── obd-ui.mjs
    │   ├── obd.mjs
    │   ├── pages.mjs
    │   ├── previews.mjs
    │   ├── responsive.mjs
    │   └── routes.mjs
    ├── tsconfig.json
    └── vite.config.ts
```

### 📂 Project Index

<details open>
	<summary><b><code>/</code></b></summary>
	<!-- __root__ Submodule -->
	<details>
		<summary><b>__root__</b></summary>
		<blockquote>
			<div class='directory-path' style='padding: 8px 0; color: #666;'>
				<code><b>⦿ __root__</b></code>
			</div>
			<table style='width: 100%; border-collapse: collapse;'>
				<thead>
					<tr style='background-color: #f8f9fa;'>
						<th style='font-weight: bold; text-align: left; padding: 8px; border-bottom: 2px solid #dee2e6;'>File Name</th>
						<th style='font-weight: bold; text-align: left; padding: 8px; border-bottom: 2px solid #dee2e6;'>Summary</th>
					</tr>
				</thead>
				<tbody>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>index.html</code></b></td>
						<td style='padding: 8px;'>Application HTML entry point.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>package.json</code></b></td>
						<td style='padding: 8px;'>Project dependencies and <code>pnpm</code> scripts (<code>dev</code>, <code>build</code>, <code>test</code>).</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>pnpm-lock.yaml</code></b></td>
						<td style='padding: 8px;'>Locked dependency tree for reproducible installs.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>pnpm-workspace.yaml</code></b></td>
						<td style='padding: 8px;'>pnpm workspace configuration.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>README.md</code></b></td>
						<td style='padding: 8px;'>Repository documentation.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>tsconfig.json</code></b></td>
						<td style='padding: 8px;'>TypeScript compiler configuration.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>vite.config.ts</code></b></td>
						<td style='padding: 8px;'>Vite build and bundling configuration.</td>
					</tr>
				</tbody>
			</table>
		</blockquote>
	</details>
	<!-- public Submodule -->
	<details>
		<summary><b>public</b></summary>
		<blockquote>
			<div class='directory-path' style='padding: 8px 0; color: #666;'>
				<code><b>⦿ public</b></code>
			</div>
			<table style='width: 100%; border-collapse: collapse;'>
				<thead>
					<tr style='background-color: #f8f9fa;'>
						<th style='font-weight: bold; text-align: left; padding: 8px; border-bottom: 2px solid #dee2e6;'>File Name</th>
						<th style='font-weight: bold; text-align: left; padding: 8px; border-bottom: 2px solid #dee2e6;'>Summary</th>
					</tr>
				</thead>
				<tbody>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>icon-180.png</code></b></td>
						<td style='padding: 8px;'>180×180 home-screen icon for PWA support.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>icon-192.png</code></b></td>
						<td style='padding: 8px;'>192×192 PWA app icon.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>icon-512.png</code></b></td>
						<td style='padding: 8px;'>512×512 PWA app icon.</td>
					</tr>
				</tbody>
			</table>
		</blockquote>
	</details>
	<!-- src Submodule -->
	<details>
		<summary><b>src</b></summary>
		<blockquote>
			<div class='directory-path' style='padding: 8px 0; color: #666;'>
				<code><b>⦿ src</b></code>
			</div>
			<table style='width: 100%; border-collapse: collapse;'>
				<thead>
					<tr style='background-color: #f8f9fa;'>
						<th style='font-weight: bold; text-align: left; padding: 8px; border-bottom: 2px solid #dee2e6;'>File Name</th>
						<th style='font-weight: bold; text-align: left; padding: 8px; border-bottom: 2px solid #dee2e6;'>Summary</th>
					</tr>
				</thead>
				<tbody>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>bench.ts</code></b></td>
						<td style='padding: 8px;'>Simulation workbench helpers and setup.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>Car.tsx</code></b></td>
						<td style='padding: 8px;'>Three.js 3D sedan viewer component.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>Config.tsx</code></b></td>
						<td style='padding: 8px;'>Curriculum and application configuration view.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>course.ts</code></b></td>
						<td style='padding: 8px;'>12-level curriculum data and progression definitions.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>dashboard.css</code></b></td>
						<td style='padding: 8px;'>Styles for the curriculum and study dashboard layout.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>details.css</code></b></td>
						<td style='padding: 8px;'>Styles for detail panels and expandable sections.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>engine.ts</code></b></td>
						<td style='padding: 8px;'>Deterministic simulation engine.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>Engineering.tsx</code></b></td>
						<td style='padding: 8px;'>Engineering views component.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>Experiments.tsx</code></b></td>
						<td style='padding: 8px;'>Interactive experiments lab component.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>Feedback.tsx</code></b></td>
						<td style='padding: 8px;'>Feedback panel component.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>flows.ts</code></b></td>
						<td style='padding: 8px;'>Signal flow definitions and helpers.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>fonts/</code></b></td>
						<td style='padding: 8px;'>Local font assets.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>foundations/</code></b></td>
						<td style='padding: 8px;'>Foundational Classic AUTOSAR learning modules.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>guides.json</code></b></td>
						<td style='padding: 8px;'>Structured guide content data.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>identity.css</code></b></td>
						<td style='padding: 8px;'>Visual identity and branding stylesheet.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>Instruments.tsx</code></b></td>
						<td style='padding: 8px;'>Virtual instruments display component.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>inventory.json</code></b></td>
						<td style='padding: 8px;'>Structured inventory data for the platform.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>Library.tsx</code></b></td>
						<td style='padding: 8px;'>Reference library view component.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>main.tsx</code></b></td>
						<td style='padding: 8px;'>React application entry point.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>network/</code></b></td>
						<td style='padding: 8px;'>Standalone 3D ECU network lab modules.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>obd.css</code></b></td>
						<td style='padding: 8px;'>Styles for the Web Bluetooth OBD-II reader panel.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>ObdPanel.tsx</code></b></td>
						<td style='padding: 8px;'>Web Bluetooth OBD-II reader UI panel.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>obdService.ts</code></b></td>
						<td style='padding: 8px;'>OBD-II communication service for BLE ELM327 adapters and Demo Mode fallback.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>obdStore.ts</code></b></td>
						<td style='padding: 8px;'>State store for OBD-II connection and telemetry.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>pages.mjs</code></b></td>
						<td style='padding: 8px;'>Page configuration or build script.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>palette.css</code></b></td>
						<td style='padding: 8px;'>Color palette tokens and contrast theme variables.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>quiz.json</code></b></td>
						<td style='padding: 8px;'>Quiz question bank data.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>responsive.css</code></b></td>
						<td style='padding: 8px;'>Responsive breakpoints for mobile and desktop layouts.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>schedule.ts</code></b></td>
						<td style='padding: 8px;'>Study scheduling logic and data.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>Scope.tsx</code></b></td>
						<td style='padding: 8px;'>Oscilloscope view component.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>site.json</code></b></td>
						<td style='padding: 8px;'>Site metadata and configuration data.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>spec.json</code></b></td>
						<td style='padding: 8px;'>Specification data used by the app.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>store.ts</code></b></td>
						<td style='padding: 8px;'>Global application state store (Zustand).</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>Study.tsx</code></b></td>
						<td style='padding: 8px;'>Guided study dashboard component.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>style.css</code></b></td>
						<td style='padding: 8px;'>Base and global application stylesheet.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>sw.js</code></b></td>
						<td style='padding: 8px;'>Service worker for offline PWA packaging.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>types.d.ts</code></b></td>
						<td style='padding: 8px;'>TypeScript type declarations.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>Vehicle.tsx</code></b></td>
						<td style='padding: 8px;'>Vehicle viewer component.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>workshops.ts</code></b></td>
						<td style='padding: 8px;'>Hands-on workshop definitions and content.</td>
					</tr>
				</tbody>
			</table>
		</blockquote>
	</details>
	<!-- tests Submodule -->
	<details>
		<summary><b>tests</b></summary>
		<blockquote>
			<div class='directory-path' style='padding: 8px 0; color: #666;'>
				<code><b>⦿ tests</b></code>
			</div>
			<table style='width: 100%; border-collapse: collapse;'>
				<thead>
					<tr style='background-color: #f8f9fa;'>
						<th style='font-weight: bold; text-align: left; padding: 8px; border-bottom: 2px solid #dee2e6;'>File Name</th>
						<th style='font-weight: bold; text-align: left; padding: 8px; border-bottom: 2px solid #dee2e6;'>Summary</th>
					</tr>
				</thead>
				<tbody>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>appearance.mjs</code></b></td>
						<td style='padding: 8px;'>Visual and appearance checks.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>browser.mjs</code></b></td>
						<td style='padding: 8px;'>Headless browser test utilities (<code>playwright-core</code>).</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>catalogue.mjs</code></b></td>
						<td style='padding: 8px;'>Catalogue content and structure checks.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>dashboard.mjs</code></b></td>
						<td style='padding: 8px;'>Dashboard UI browser tests.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>engine.mjs</code></b></td>
						<td style='padding: 8px;'>Deterministic simulation engine tests.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>foundations.mjs</code></b></td>
						<td style='padding: 8px;'>Foundational module tests.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>models.test.mjs</code></b></td>
						<td style='padding: 8px;'>Deterministic model unit tests.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>network.mjs</code></b></td>
						<td style='padding: 8px;'>3D network lab tests.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>obd-ble.mjs</code></b></td>
						<td style='padding: 8px;'>OBD-II Web Bluetooth logic tests.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>obd-ui.mjs</code></b></td>
						<td style='padding: 8px;'>OBD-II reader panel UI tests.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>obd.mjs</code></b></td>
						<td style='padding: 8px;'>Core OBD-II behavior tests.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>pages.mjs</code></b></td>
						<td style='padding: 8px;'>Page output checks.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>previews.mjs</code></b></td>
						<td style='padding: 8px;'>Preview rendering checks.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>responsive.mjs</code></b></td>
						<td style='padding: 8px;'>Mobile and desktop responsive layout checks.</td>
					</tr>
					<tr style='border-bottom: 1px solid #dee2e6;'>
						<td style='padding: 8px;'><b><code>routes.mjs</code></b></td>
						<td style='padding: 8px;'>Application route checks.</td>
					</tr>
				</tbody>
			</table>
		</blockquote>
	</details>
</details>

---

## 🚀 Getting Started

### 📋 Prerequisites

- **Node.js** 24
- **pnpm** 11

### 🔧 Installation

```sh
pnpm install
```

### 💻 Usage

Start the local development server:

```sh
pnpm dev
```

Build the production output (emits the academy dashboard and standalone 3D lab into `dist/`):

```sh
pnpm build
```

Production builds are published from `dist/` to the `gh-pages` branch via GitHub Actions.

### 🧪 Testing

Run the deterministic model checks and headless browser test suite:

```sh
pnpm test
```
---

## 🙌 Acknowledgments

- **Standards & Specifications:** Inspired by **Classic AUTOSAR R21-11** architecture documentation and the **SAE J1979** OBD-II diagnostic standard. This is an independent educational project and is not affiliated with or endorsed by AUTOSAR or SAE International.
- **Open-Source Ecosystem:** Built with **React**, **TypeScript**, **Vite**, **Three.js**, **React Flow**, **Zustand**, **Radix UI**, **Motion**, **Lucide**, **Playwright**, **Prettier**, and **pnpm**.
- **Web Standards:** Uses the **Web Bluetooth API** for optional ELM327-compatible BLE adapter connectivity alongside an offline Demo Mode.
- **Documentation:** Initial README scaffold generated with **readme-ai** and customized for this repository.

---

<div align="right">

[![Back to Top](https://img.shields.io/badge/⬆_BACK_TO_TOP-151515?style=flat-square)](#autosar-engineering-academy)

</div>
