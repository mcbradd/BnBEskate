// The streaks originate at the glove or rear tire in the two campaign photos.
function spray(canvas: HTMLCanvasElement, dirt: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const width = canvas.clientWidth;
  canvas.width = width;
  const height = canvas.clientHeight;
  canvas.height = height;
  const scale = Math.max(width / 1860, height / 846);
  const x = width - (dirt ? 850 : 104) * scale;
  const y = (dirt ? 597 : 620) * scale;
  const start = performance.now();
  const grains = Array.from({ length: dirt ? 94 : 62 }, () => ({
    dx: (dirt ? -1 : 1) * (20 + Math.random() * (dirt ? 480 : 155)),
    dy: -Math.random() * (dirt ? 500 : 260),
    size: Math.random() * 3 + 0.8,
    delay: Math.random() * 0.25,
  }));
  function draw(time: number) {
    if (!ctx) return;
    const progress = (time - start) / 950;
    ctx.clearRect(0, 0, width, height);
    for (const { dx, dy, size, delay } of grains) {
      const t = progress - delay;
      if (t < 0 || t > 1) continue;
      const px = x + scale * dx * t;
      const py = y + scale * (dy * t + 220 * t * t);
      ctx.globalAlpha = (1 - t) * 0.95;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineWidth = size * scale;
      ctx.lineTo(
        px + (dirt ? -size : dx * 0.09) * scale,
        py + (dirt ? size : (dy + 440 * t) * 0.09) * scale,
      );
      ctx.strokeStyle = dirt
        ? size > 2
          ? "#7d3b0f"
          : "#ffd685"
        : size > 2
          ? "#ff7733"
          : "#fffcc7";
      ctx.stroke();
    }
    if (progress < 1.26) frame = requestAnimationFrame(draw);
  }
  let frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    ctx.clearRect(0, 0, width, height);
  };
}

export function ride(hero: HTMLElement, scene: HTMLImageElement) {
  const track = scene.parentElement as HTMLElement;
  const canvas = hero.querySelector("canvas") as HTMLCanvasElement;
  let swap: number | undefined;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let stopSpray: (() => void) | undefined;
  let outgoing: HTMLImageElement | undefined;
  let dirt = false;
  let start: PointerEvent | null = null;
  // Strike the slider or the loose dirt with a mouse sweep, once per pass.
  let lastStrike = -Infinity;
  hero.onpointermove = (e) => {
    if (
      reduce.matches ||
      e.pointerType !== "mouse" ||
      start ||
      e.timeStamp - lastStrike < 1600
    )
      return;
    const bounds = canvas.getBoundingClientRect();
    const scale = Math.max(bounds.width / 1860, bounds.height / 846);
    const horizontal = (bounds.right - e.clientX) / scale;
    const vertical = (e.clientY - bounds.top) / scale;
    if (
      Math.hypot(
        horizontal - (dirt ? 850 : 104),
        vertical - (dirt ? 597 : 620),
      ) < (dirt ? 185 : 115)
    ) {
      stopSpray?.();
      stopSpray = spray(canvas, dirt);
      lastStrike = e.timeStamp;
    }
  };
  hero.onpointerdown = (e) => {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      (e.target as Element).closest("a,button")
    )
      return;
    start = e;
    hero.setPointerCapture(e.pointerId);
    if (reduce.matches) return;
    stopSpray?.();
    stopSpray = spray(canvas, dirt);
  };
  hero.onpointercancel = () => {
    start = null;
  };
  hero.onpointerup = (e) => {
    if (!start || start.pointerId !== e.pointerId) return;
    const distance = Math.abs(e.clientX - start.clientX);
    if (distance > 45 && distance > Math.abs(e.clientY - start.clientY) * 1.4) {
      hero
        .querySelector<HTMLButtonElement>('button[aria-pressed="false"]')
        ?.click();
    }
    start = null;
  };
  function change(next: boolean, animate: boolean, showProduct: () => void) {
    dirt = next;
    outgoing?.remove();
    window.clearTimeout(swap);
    stopSpray?.();
    if (!animate || reduce.matches) return showProduct();
    // Keep the offer steady until the wipe reaches the rider.
    swap = window.setTimeout(showProduct, dirt ? 152 : 210);
    const old = scene.cloneNode() as HTMLImageElement;
    outgoing = old;
    old.className = "outgoing";
    old.alt = "";
    track.insertBefore(old, canvas);
    const from = "polygon(-25% 0,125% 0,100% 100%,-50% 100%)";
    const to = dirt
      ? "polygon(-25% 0,0% 0,-25% 100%,-50% 100%)"
      : "polygon(125% 0,150% 0,125% 100%,100% 100%)";
    const timing = { duration: 540, easing: "cubic-bezier(.43,0,.1,1)" };
    old.animate([{ clipPath: from }, { clipPath: to }], timing).onfinish = () =>
      old.remove();
    stopSpray = spray(canvas, dirt);
  }
  return { change };
}
