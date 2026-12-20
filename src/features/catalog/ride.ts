import { contact, spray } from "./spray";

const source = (dirt: boolean) =>
  import.meta.env.BASE_URL + (dirt ? "trail-dirt.webp" : "circuit.webp");

function wipe(edge: number, left: boolean) {
  const side = left ? 0 : 100;
  return `polygon(${side}% 0, ${edge + 9}% 0, ${edge - 9}% 100%, ${side}% 100%)`;
}

export function ride(hero: HTMLElement, scene: HTMLImageElement) {
  const canvas = hero.querySelector("canvas") as HTMLCanvasElement;
  const replay = hero.querySelector("#replay") as HTMLButtonElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let stopSpray: (() => void) | undefined;
  let dirt = false;
  let start: PointerEvent | null = null;
  let preview: HTMLImageElement | undefined;
  let outgoing: HTMLImageElement | undefined;
  let swap: number | undefined;
  let lastStrike = -Infinity;
  let drag = 0;

  function play(explicit = false) {
    if (!explicit && reduce.matches) return;
    lastStrike = performance.now();
    stopSpray?.();
    stopSpray = spray(canvas, dirt);
  }
  replay.onclick = () => play(true);

  function layer(name: string) {
    const image = scene.cloneNode() as HTMLImageElement;
    image.className = name;
    image.alt = "";
    canvas.before(image);
    return image;
  }
  function cancel() {
    start = null;
    drag = 0;
    preview?.remove();
    preview = undefined;
  }
  hero.onpointerdown = (e) => {
    if (!e.isPrimary) return cancel();
    if (e.button !== 0 || (e.target as Element).closest("a,button")) return;
    start = e;
    hero.setPointerCapture(e.pointerId);
  };
  hero.onpointermove = (e) => {
    if (reduce.matches) return;
    const bounds = canvas.getBoundingClientRect();
    if (start && e.pointerId === start.pointerId) {
      const dx = e.clientX - start.clientX;
      const dy = e.clientY - start.clientY;
      if (Math.abs(dx) < Math.max(8, Math.abs(dy) * 1.4)) {
        preview?.remove();
        preview = undefined;
        drag = 0;
        return;
      }
      if (!preview) {
        preview = layer("incoming");
        preview.src = source(!dirt);
        stopSpray?.();
      }
      drag = (dx / bounds.width) * 100;
      preview.style.clipPath = wipe(drag > 0 ? drag : 100 + drag, drag > 0);
      return;
    }
    if (e.pointerType !== "mouse" || performance.now() - lastStrike < 1650)
      return;
    const { x, y, scale } = contact(bounds.width, bounds.height, dirt);
    if (
      Math.hypot(bounds.left + x - e.clientX, bounds.top + y - e.clientY) <
      (dirt ? 185 : 115) * scale
    )
      play();
  };
  hero.onpointercancel = cancel;
  hero.onlostpointercapture = cancel;
  hero.onpointerup = (e) => {
    if (!start || start.pointerId !== e.pointerId) return;
    const dx = Math.abs(e.clientX - start.clientX);
    const dy = Math.abs(e.clientY - start.clientY);
    if (dx > 40 && dx > dy * 1.4) {
      hero
        .querySelector<HTMLButtonElement>(
          '.switch button[aria-pressed="false"]',
        )
        ?.click();
    } else if (
      Math.hypot(dx, dy) < 10 &&
      e.clientY < canvas.getBoundingClientRect().bottom
    )
      play();
    cancel();
  };
  function change(next: boolean, animate: boolean, showProduct: () => void) {
    dirt = next;
    outgoing?.remove();
    window.clearTimeout(swap);
    stopSpray?.();
    (replay.querySelector("span") as HTMLElement).textContent = dirt
      ? "Kick up dirt"
      : "Throw sparks";
    if (!animate || reduce.matches) {
      scene.src = source(dirt);
      // Warm the second image without competing with the initial hero.
      const other = new Image();
      other.fetchPriority = "low";
      other.src = source(!dirt);
      return showProduct();
    }
    const old = layer("outgoing");
    outgoing = old;
    scene.src = source(dirt);
    const left = drag ? drag < 0 : dirt;
    const edge = drag ? (left ? 100 + drag : drag) : left ? 109 : -9;
    const duration = Math.max(280, 670 - Math.abs(drag) * 5);
    const timing = {
      duration,
      fill: "forwards" as const,
      easing: "cubic-bezier(.32,0,.14,1)",
    };
    old.animate(
      [
        { clipPath: wipe(edge, left) },
        { clipPath: wipe(left ? -9 : 109, left) },
      ],
      timing,
    ).onfinish = () => old.remove();
    // Release the spray once the incoming rider has cleared the wipe.
    swap = window.setTimeout(
      () => {
        showProduct();
        play();
      },
      duration * (left ? 0.3 : 0.46),
    );
  }
  return { change, play };
}
