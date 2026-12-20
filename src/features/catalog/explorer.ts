import { colors, photo, products } from "./products";
import type { createViewer } from "./viewer";

const parts = ["Overview", "Wheels", "Trucks", "Drive", "Battery", "Motors"];

export function explorer(id: number) {
  return `<section class="explorer" aria-label="Explore the ${products[id].name}">
    <div class="part-list" role="group" aria-label="Inspect a component">
      ${parts.map((part, i) => `<button type="button" data-part="${i}">${part}</button>`).join("")}
    </div>
    <div class="studio">
      ${photo(id)}
      <canvas tabindex="0" aria-label="3D ${products[id].name}. Rotate with arrow keys, zoom with plus and minus, reset with Home."></canvas>
      <div class="target" aria-hidden="true">
          <svg viewBox="0 0 220 104" preserveAspectRatio="none">
            <path d="M0 0h115l105 104" vector-effect="non-scaling-stroke"/>
            <path d="M0 4h45" stroke-width="4" vector-effect="non-scaling-stroke"/>
          </svg>
          <span></span>
        </div>
        <span class="probe" aria-hidden="true" hidden></span>
        <div class="instruments">
        <span class="guide" role="status">Loading model…</span>
        <div class="zoom" hidden>
          <button type="button" aria-label="Zoom in"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18M12 3v18"/></svg></button>
          <button type="button" aria-label="Zoom out"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18"/></svg></button>
          <button type="button" aria-label="Reset view"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8.5 8.5 0 1 1 1 7M4 3v7h7"/></svg></button>
        </div>
      </div>
    </div>
    <div class="readout">
      <div class="toolbar">
        <button type="button" class="tour">Play tour</button>
        <div class="step">
          <button type="button" aria-label="Previous view"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 4-8 8 8 8"/></svg></button>
          <span></span>
          <button type="button" aria-label="Next view"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8"/></svg></button>
        </div>
      </div>
      <div class="telemetry" aria-live="polite" aria-atomic="true"></div>
    </div>
  </section>`;
}

function details(id: number, pack: number) {
  return [
    id
      ? [
          "Flex composite deck",
          "More ground clearance for rough trails. The larger tires add rolling resistance.",
        ]
      : [
          "Low carbon deck",
          "The deck sits close to the track for cornering, with less clearance over bumps.",
        ],
    id
      ? [
          "8″ knobby tires",
          "Open tread bites into loose dirt. Ask about tread wear on hardpack and spare tubes for the trail.",
        ]
      : [
          "6″ slick tires",
          "Smooth tires keep rubber in contact with dry asphalt. Ask the builder about your circuit’s surface.",
        ],
    [
      "Front truck",
      id
        ? "Leaning pivots the axles to steer. Ask how to balance quick steering with stability on uneven ground."
        : "The truck turns deck lean into steering. Ask about bushing setup for tight corners versus long straights.",
    ],
    id
      ? [
          "Twin gear drive",
          "A pinion drives each wheel gear directly. See the mesh with the wheels hidden. Ask about gear service.",
        ]
      : [
          "Twin belt drive",
          "A toothed belt links each motor to a wheel pulley. Wheels hidden to show the belt path. Ask about tension and spares.",
        ],
    pack
      ? [
          "1,200 Wh pack",
          "300 Wh more capacity than standard, at the cost of added weight. Check fit and charging time with BnB.",
        ]
      : [
          "900 Wh pack",
          "The lighter standard pack sits under the deck. Step up to 1,200 Wh for longer sessions and more weight.",
        ],
    [
      "Dual rear motors",
      id
        ? "Two motors send power through the rear gears. Ask about gearing for loose climbs and debris protection."
        : "Each rear motor drives its own belt. Ask about gearing for acceleration out of turns or long straights.",
    ],
  ];
}

export function mountExplorer(root: HTMLElement, id: number, inspect: boolean) {
  const el = (selector: string) => root.querySelector(selector) as HTMLElement;
  const canvas = el("canvas") as HTMLCanvasElement;
  const tour = el(".tour");
  const tabs = root.querySelectorAll<HTMLButtonElement>("[data-part]");
  let active = 0;
  let pack = 0;
  let accent: number | undefined;
  let viewer: ReturnType<typeof createViewer> | undefined;
  let disposed = false;
  let timer: number | undefined;

  function readout() {
    const [label, detail] = details(id, pack)[active];
    el(".step span").textContent = `0${active + 1} / 06`;
    el(".target span").textContent = label;
    el(".telemetry").innerHTML = `<strong>${label}</strong><p>${detail}</p>`;
  }
  function stop() {
    window.clearTimeout(timer);
    timer = undefined;
    tour.textContent = "Play tour";
    tour.removeAttribute("data-playing");
  }
  function focus(index: number, playing = false) {
    if (!playing) stop();
    active = (index + parts.length) % parts.length;
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-pressed", String(i === active));
    });
    readout();
    viewer?.fly(active);
    if (root.dataset.state === "static") still();
  }
  function advance() {
    if (active === parts.length - 1) return focus(0);
    focus(active + 1, true);
    timer = window.setTimeout(advance, 5800);
  }
  tour.onclick = () => {
    if (timer !== undefined) return stop();
    if (active === parts.length - 1) active = 0;
    tour.textContent = "Pause tour";
    tour.setAttribute("data-playing", "");
    advance();
  };
  tabs.forEach((tab, i) => {
    tab.onclick = () => focus(i);
  });
  el(".step button").onclick = () => focus(active - 1);
  el(".step button:last-child").onclick = () => focus(active + 1);
  el(".zoom button").onclick = () => viewer?.zoom(0.8);
  el(".zoom button:nth-child(2)").onclick = () => viewer?.zoom(1.25);
  el(".zoom button:last-child").onclick = () => focus(0);
  const dialog = root.closest("dialog") as HTMLDialogElement;
  const mode = document.createElement("button");
  mode.type = "button";
  mode.className = "view-mode";
  const configure = document.createElement("button");
  configure.type = "button";
  configure.className = "action return-build";
  dialog.querySelector(".bar")?.append(mode);
  root.append(configure);
  function switchView(showParts: boolean) {
    root.classList.toggle("inspect", showParts);
    mode.textContent = showParts ? "Build" : "3D tour";
    if (!showParts) focus(0);
    dialog.scrollTop = 0;
  }
  mode.onclick = () => switchView(!root.classList.contains("inspect"));
  configure.onclick = () => {
    switchView(false);
    mode.focus();
  };
  switchView(inspect);
  if (inspect) focus(1);
  function still() {
    el(".photo").setAttribute(
      "aria-label",
      `${products[id].name} — ${parts[active]}`,
    );
    el(".photo").style.backgroundImage =
      `url("${import.meta.env.BASE_URL}views/${id}-${active}.webp")`;
  }
  function fallback() {
    if (disposed) return;
    viewer?.dispose();
    viewer = undefined;
    root.dataset.state = "static";
    el(".zoom").hidden = true;
    el(".guide").textContent = "Still views · Standard finish";
    still();
  }
  const visibility = () => {
    if (document.hidden) stop();
  };
  document.addEventListener("visibilitychange", visibility);
  canvas.addEventListener("webglcontextlost", fallback);
  import("./viewer")
    .then(({ createViewer }) => {
      if (disposed) return;
      viewer = createViewer(canvas, id, stop, (index) => {
        if (index > 0 && mode.offsetWidth > 0) switchView(true);
        focus(index);
      });
      viewer.finish(accent === undefined ? null : colors[accent].hex);
      viewer.fly(active);
      el(".guide").textContent = "Drag to rotate · Tap a part";
      el(".zoom").hidden = false;
      root.dataset.state = "ready";
    })
    .catch(fallback);
  return {
    update(total: string, battery: number, swatch?: number) {
      configure.textContent = `Build ${products[id].name} · ${total}`;
      if (battery !== pack) {
        pack = battery;
        focus(4);
      }
      if (accent !== swatch) {
        accent = swatch;
        viewer?.finish(accent === undefined ? null : colors[accent].hex);
        focus(0);
      }
    },
    dispose() {
      disposed = true;
      stop();
      document.removeEventListener("visibilitychange", visibility);
      canvas.removeEventListener("webglcontextlost", fallback);
      viewer?.dispose();
      viewer = undefined;
    },
  };
}
