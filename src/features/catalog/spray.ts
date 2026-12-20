// The source images use object-fit: cover and are aligned to the top right.
export function contact(width: number, height: number, dirt: boolean) {
  const scale = Math.max(width / 1860, height / 846);
  return {
    x: width - (dirt ? 850 : 104) * scale,
    y: (dirt ? 597 : 620) * scale,
    scale,
  };
}

export function spray(canvas: HTMLCanvasElement, dirt: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const { x, y, scale } = contact(width, height, dirt);
  // Keep the impact point on the photo but give foreground debris its own
  // screen-space size. Scaling every grain with the crop hides it on phones.
  const size = Math.max(0.78, scale);
  const dpr = Math.min(devicePixelRatio, 2);
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);
  ctx.lineCap = "round";
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  glow.addColorStop(0, dirt ? "#fff3b9" : "#ffffef");
  glow.addColorStop(0.33, dirt ? "#ffb434b8" : "#ff972499");
  glow.addColorStop(1, dirt ? "#dc661000" : "#ff490000");
  const random = Math.random;
  const grains = Array.from({ length: dirt ? 165 : 115 }, (_, i) => {
    const near = random() ** 3;
    return {
      dx: (dirt && i % 5 === 0 ? 1 : -1) * (45 + random() * 310 + near * 55),
      dy: -(random() ** 1.5 * (dirt ? 565 : 355) + 30),
      radius: (dirt ? 1.1 + near * 5.2 : 0.8 + near * 1.6) * size,
      delay: random() * 0.45,
      angle: random() * 6,
    };
  });
  let start = 0;
  let frame = 0;
  function draw(time: number) {
    if (!ctx) return;
    start ||= time;
    const elapsed = (time - start) / 1100;
    ctx.clearRect(0, 0, width, height);
    if (elapsed > 1.45) return;
    frame = requestAnimationFrame(draw);
    // Expanding dust and the hot contact patch are lit separately from debris.
    ctx.globalCompositeOperation = dirt ? "source-over" : "lighter";
    for (let i = 0; i < (dirt ? 9 : 1); i++) {
      const age = elapsed - i * 0.042;
      if (age < 0 || age > 1) continue;
      const spread = dirt ? 30 + age * 110 : 65 + 11 * Math.sin(age * 52);
      ctx.save();
      ctx.translate(
        x - (dirt ? age * (110 + i * 25) * size : 0),
        y - (dirt ? age * (215 - i * 20) * size : 0),
      );
      ctx.rotate(dirt ? 0.48 : -0.05);
      ctx.scale(spread * 1.6 * size, spread * size);
      ctx.globalAlpha = Math.min(1, (1 - age) * 1.8) * (dirt ? 0.52 : 0.85);
      ctx.fillStyle = glow;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    const gravity = dirt ? 470 : 275;
    for (const { dx, dy, radius, delay, angle } of grains) {
      const t = elapsed - delay;
      if (t < 0 || t >= 1) continue;
      const px = x + size * dx * t;
      const py = y + size * t * (dy + gravity * t);
      ctx.globalAlpha = Math.min(1, (1 - t) * 1.9);
      if (dirt) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle + t * 9);
        ctx.scale(radius, radius * (0.6 + angle * 0.12));
        ctx.beginPath();
        ctx.moveTo(-1, -0.35);
        ctx.lineTo(-0.35, -0.95);
        ctx.lineTo(0.4 + 0.07 * angle, -0.57);
        ctx.lineTo(0.98, 0.21);
        ctx.lineTo(-0.18, 0.94);
        ctx.lineTo(-0.88, 0.51);
        ctx.closePath();
        ctx.fillStyle =
          angle > 4.6 ? "#ffb64e" : angle > 3 ? "#76330e" : "#2e1608";
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-1, -0.35);
        ctx.lineTo(-0.35, -0.95);
        ctx.lineTo(0.4 + 0.07 * angle, -0.57);
        ctx.lineTo(-0.27, -0.32);
        ctx.fillStyle = "#eda253";
        ctx.fill();
        ctx.restore();
      } else {
        const trail = Math.min(t, 0.025 + angle * 0.009) * size;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - dx * trail, py - (dy + 2 * gravity * t) * trail);
        ctx.lineWidth = radius * 2.9;
        ctx.strokeStyle = "#ff49004a";
        ctx.stroke();
        ctx.lineWidth = radius;
        ctx.strokeStyle = angle > 4.3 ? "#ff6b0a" : "#ffdb85";
        ctx.stroke();
      }
    }
  }
  frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    ctx.clearRect(0, 0, width, height);
  };
}
