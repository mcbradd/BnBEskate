import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createBoard } from "./board-model";

// Coordinates are in metres, Y up. Keep an orbit centre for each shot so
// dragging after a flight revolves around the component the rider chose.
function shots(dirt: boolean) {
  const x = dirt ? -0.49 : -0.47;
  const shot = (
    part: string,
    target: number[],
    direction: number[],
    distance: number,
  ) => ({
    part,
    target: new T.Vector3(...target),
    orbit: new T.Spherical().setFromVector3(
      new T.Vector3(...direction).setLength(distance),
    ),
  });
  return [
    shot("deck", [0, 0, 0], [-1, 0.64, 1], dirt ? 1.97 : 1.84),
    shot(
      "wheels",
      [x, -0.015, dirt ? 0.196 : 0.184],
      [-0.64, 0.42, 1],
      dirt ? 0.71 : 0.55,
    ),
    shot("trucks", [x, 0.006, 0], [-1, -0.28, 0.23], dirt ? 0.78 : 0.7),
    shot("drive", [dirt ? 0.52 : 0.515, 0, 0.13], [0.42, 0.14, 1], 0.42),
    shot("battery", [0, -0.025, 0], [-0.44, -1, 0.85], 1.25),
    shot("motors", [0.557, 0.01, 0], [1, 0.5, 0.39], 0.75),
  ];
}

function projection() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { strength: { value: 0 } },
    vertexShader: `
      varying vec3 vEye;
      varying vec3 vNormal;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        vEye = -p.xyz;
        vNormal = normalMatrix * normal;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 vEye;
      varying vec3 vNormal;
      uniform float strength;
      void main(){
        float edge = pow(1.-abs(dot(normalize(vNormal),normalize(vEye))),2.);
        float line = smoothstep(.55,.95,sin(gl_FragCoord.y*1.32));
        gl_FragColor=vec4(.14,.80,1.,strength*(.13+.60*edge+.14*line));
      }`,
  });
}

export function createViewer(
  canvas: HTMLCanvasElement,
  id: number,
  stop: () => void,
  select: (part: number) => void,
) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) throw new Error("WebGL 2 unavailable");
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  const density = Math.min(window.devicePixelRatio, 1.75);
  let movingDensity = density;
  renderer.setPixelRatio(density);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(28, 1, 0.008, 8);
  const studio = new RoomEnvironment();
  const pmrem = new T.PMREMGenerator(renderer);
  const reflection = pmrem.fromScene(studio, 0.03);
  studio.dispose();
  pmrem.dispose();
  scene.environment = reflection.texture;
  scene.environmentIntensity = 0.48;
  const key = new T.DirectionalLight(0xfff4e9, 2.1);
  key.position.set(-2, 4, 2);
  const rim = new T.DirectionalLight(0xa6dfff, 3.5);
  rim.position.set(1, 2, -4);
  const back = new T.DirectionalLight(0xf4f6ff, 0.7);
  back.position.set(2, -2, 2);
  const board = createBoard(id);
  scene.add(key, rim, back, board.group);
  const positions = shots(id === 1);
  const shell = projection();
  const wire = new T.MeshBasicMaterial({
    color: 0x50e3ff,
    transparent: true,
    wireframe: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const hologram = new T.Group();
  for (const part of board.group.children) {
    for (const source of part.children) {
      if (!(source instanceof T.Mesh)) continue;
      for (const material of [shell, wire]) {
        const copy = new T.Mesh(source.geometry, material);
        copy.name = part.name;
        hologram.add(copy);
      }
    }
  }
  scene.add(hologram);
  const wheels = board.group.getObjectByName("wheels") as T.Group;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const orbit = positions[0].orbit.clone();
  const target = positions[0].target.clone();
  let active = 0;
  let frame = 0;
  let disposed = false;
  let power = 0;
  const marker = canvas.nextElementSibling as HTMLElement;
  const destination = new T.Vector3();
  function render(strength: number) {
    if (disposed) return;
    power = reduce.matches ? 0 : strength;
    hologram.visible = power > 0.01;
    // Budget the extra wireframe pass independently. Restore the full
    // drawing buffer at rest so lettering and mechanical details stay sharp.
    const ratio = hologram.visible ? movingDensity : density;
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    const mode = hologram.visible ? "scan" : "solid";
    if (canvas.dataset.mode !== mode) canvas.dataset.mode = mode;
    shell.uniforms.strength.value = power;
    wire.opacity = power * 0.23;
    camera.position.setFromSpherical(orbit).add(target);
    camera.lookAt(target);
    renderer.render(scene, camera);
    if (hologram.visible) {
      destination.copy(positions[active].target).project(camera);
      const x = T.MathUtils.clamp((destination.x + 1) * 50, 27, 91);
      const y = T.MathUtils.clamp((1 - destination.y) * 50, 25, 82);
      marker.style.setProperty("--tx", `${x}%`);
      marker.style.setProperty("--ty", `${y}%`);
    }
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    movingDensity = Math.min(density, Math.sqrt(320000 / (w * h)));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.zoom = Math.min(1, w / h / 1.55);
    // Leave space below the board for the orbit tools on compact screens.
    camera.setViewOffset(w, h, -0.027 * w, h < 320 ? 14 : 0, w, h);
    camera.updateProjectionMatrix();
    render(power);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function animate(
    to: T.Spherical,
    aim: T.Vector3,
    duration: number,
    lift = 0,
  ) {
    cancelAnimationFrame(frame);
    const from = orbit.clone();
    const origin = target.clone();
    const start = performance.now();
    const initial = power;
    const angle =
      T.MathUtils.euclideanModulo(
        to.theta - from.theta + Math.PI,
        Math.PI * 2,
      ) - Math.PI;
    const tick = (time: number) => {
      const t = reduce.matches
        ? 1
        : T.MathUtils.clamp((time - start) / duration, 0, 1);
      const mix = t * t * (3 - 2 * t);
      target.lerpVectors(origin, aim, mix);
      orbit.theta = from.theta + angle * mix;
      orbit.phi = T.MathUtils.lerp(from.phi, to.phi, mix);
      orbit.radius =
        T.MathUtils.lerp(from.radius, to.radius, mix) +
        lift * Math.sin(mix * Math.PI);
      render(Math.min(1, initial + t * 4, (1 - t) * 3));
      if (t < 1 && !disposed) frame = requestAnimationFrame(tick);
    };
    tick(start);
  }
  function fly(index: number) {
    hideProbe();
    const destination = positions[index];
    const distance = target.distanceTo(destination.target);
    active = index;
    wheels.visible = index !== 3;
    for (const mesh of hologram.children)
      mesh.visible = wheels.visible || mesh.name !== "wheels";
    animate(destination.orbit, destination.target, 840, distance * 0.64);
  }
  function zoom(factor: number) {
    stop();
    const next = orbit.clone();
    next.radius = T.MathUtils.clamp(
      next.radius * factor,
      positions[active].orbit.radius * 0.65,
      2.9,
    );
    animate(next, target.clone(), 240);
  }
  function rotateBy(dx: number, dy: number) {
    const next = orbit.clone();
    next.theta -= dx;
    next.phi = T.MathUtils.clamp(next.phi - dy, 0.1, Math.PI - 0.1);
    return next;
  }
  const keys: Record<string, [number, number]> = {
    ArrowLeft: [-0.3, 0],
    ArrowRight: [0.3, 0],
    ArrowUp: [0, 0.26],
    ArrowDown: [0, -0.26],
  };
  canvas.onkeydown = (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === "Home") select(0);
    else if (["+", "=", "-"].includes(e.key)) zoom(e.key === "-" ? 1.25 : 0.8);
    else if (Object.hasOwn(keys, e.key)) {
      stop();
      animate(rotateBy(...keys[e.key]), target.clone(), 280);
    } else return;
    e.preventDefault();
  };
  let drag: PointerEvent | null = null;
  let moved = false;

  function hitPart(e: PointerEvent) {
    const bounds = canvas.getBoundingClientRect();
    const point = new T.Vector2(
      ((e.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((e.clientY - bounds.top) / bounds.height) * 2,
    );
    const ray = new T.Raycaster();
    ray.setFromCamera(point, camera);
    const hit = ray.intersectObjects(
      board.group.children.filter((part) => part.visible),
    )[0];
    return positions.findIndex(
      (shot) => shot.part === hit?.object.parent?.name,
    );
  }
  const probe = canvas.parentElement?.querySelector(".probe") as HTMLElement;
  let hoverFrame = 0;
  function hideProbe() {
    cancelAnimationFrame(hoverFrame);
    probe.hidden = true;
  }
  canvas.onpointerleave = hideProbe;
  function hover(e: PointerEvent) {
    if (e.pointerType !== "mouse" || disposed || power > 0) return;
    cancelAnimationFrame(hoverFrame);
    hoverFrame = requestAnimationFrame(() => {
      const index = hitPart(e);
      if (index < 0 || disposed || power > 0) return hideProbe();
      probe.textContent = positions[index].part;
      probe.style.left = `${Math.min(e.offsetX + 12, canvas.clientWidth - 105)}px`;
      probe.style.top = `${Math.max(e.offsetY - 38, 4)}px`;
      probe.hidden = false;
    });
  }
  canvas.onpointerdown = (e) => {
    hideProbe();
    if (!e.isPrimary || e.button !== 0) return;
    stop();
    cancelAnimationFrame(frame);
    canvas.setPointerCapture(e.pointerId);
    drag = e;
    moved = false;
  };
  canvas.onpointermove = (e) => {
    if (!drag) return hover(e);
    if (drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.clientX;
    const dy = e.clientY - drag.clientY;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    moved = true;
    drag = e;
    orbit.copy(rotateBy(dx * 0.011, dy * 0.011));
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => render(1));
  };
  canvas.onlostpointercapture = () => {
    if (!drag) return;
    drag = null;
    animate(orbit.clone(), target.clone(), 260);
  };
  canvas.onpointerup = (e) => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    drag = null;
    if (!moved) {
      const index = hitPart(e);
      if (index >= 0) return select(index);
    }
    animate(orbit.clone(), target.clone(), 300);
  };
  return {
    fly,
    zoom,
    finish(colors: readonly (string | null)[]) {
      board.setFinish(colors);
      render(power);
    },
    dispose() {
      disposed = true;
      hideProbe();
      cancelAnimationFrame(frame);
      observer.disconnect();
      board.group.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose();
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
      shell.dispose();
      wire.dispose();
      reflection.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
