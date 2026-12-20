import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Dimensions below are millimetres. All of the finished parts share the same
// origin and metre scale, so a part can be isolated without moving its pivot.
type Point = [number, number];
type XYZ = [number, number, number];
type Surface = T.MeshStandardMaterial;
const sides = [-1, 1];
const tau = 2 * Math.PI;
const vector = ([x, y]: Point) => new T.Vector2(x, y);
const metal = (color: number, metalness = 0.6, roughness = 0.4) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });

// Batch once per material, per selectable component. Keep independent normals
// on the flat faces of extrusions and shared vertices on the turned surfaces.
class Part {
  private parts = new Map<Surface, T.BufferGeometry[]>();

  add(material: Surface, geometry: T.BufferGeometry, x = 0, y = 0, z = 0) {
    if (!geometry.index) {
      geometry.setIndex(
        Array.from(
          { length: geometry.getAttribute("position").count },
          (_, i) => i,
        ),
      );
    }
    const pieces = this.parts.get(material) ?? [];
    pieces.push(geometry.translate(x, y, z));
    this.parts.set(material, pieces);
  }

  mesh(name: string) {
    const group = new T.Group();
    group.name = name;
    for (const [material, pieces] of this.parts) {
      const geo = mergeGeometries(pieces).scale(0.001, 0.001, 0.001);
      group.add(new T.Mesh(geo, material));
    }
    return group;
  }

  rod(material: Surface, a: XYZ, b: XYZ, radius: number, sides = 12) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a));
    const mid = new T.Vector3(...a).addScaledVector(axis, 0.5);
    const cyl = new T.CylinderGeometry(radius, radius, axis.length(), sides);
    cyl.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        axis.normalize(),
      ),
    );
    this.add(material, cyl, mid.x, mid.y, mid.z);
  }
}

// Turn a radial profile about a wheel axle (Z). Profiles run inside to outside.
function lathe(profile: Point[], segments = 48) {
  return new T.LatheGeometry(profile.map(vector), segments).rotateX(
    Math.PI / 2,
  );
}

function plate(
  outline: Point[],
  depth: number,
  bevel = 0.8,
  holes: T.Path[] = [],
) {
  const shape = new T.Shape(outline.map(vector));
  shape.holes = holes;
  return new T.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 1,
    bevelEnabled: bevel > 0,
  }).center();
}

function disc(radius: number, depth: number, segments = 24) {
  return new T.CylinderGeometry(radius, radius, depth, segments).rotateX(
    Math.PI / 2,
  );
}

// Sampled grit and a hand-drawn version of the chest print. No font, canvas
// readback, external texture or network dependency when the viewer opens.
function grip(dirt: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 384;
  const ctx = canvas.getContext("2d");
  if (!ctx) return metal(dirt ? 0x4d533e : 0x222327, 0, 0.91);
  const noise = ctx.createImageData(canvas.width, canvas.height);
  const color = dirt ? 0x696e54 : 0x313237;
  let seed = 93;
  for (let i = 0; i < noise.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const grit = 124 + (seed >>> 24) * 0.51;
    noise.data[i] = grit;
    noise.data[i + 1] = grit;
    noise.data[i + 2] = grit;
    noise.data[i + 3] = 255;
  }
  ctx.putImageData(noise, 0, 0);
  ctx.lineWidth = 3.6;
  ctx.strokeStyle = "#18191a";
  ctx.setTransform(2.5, 0, -1.15, 2.5, 669, 136);
  const b = new Path2D(
    "M0 0 H25 Q38 0 38 8 Q38 14 31 16 Q38 17 38 24 Q38 34 24 34 H0 Z M11 7 V13 H22 Q27 13 27 10 Q27 7 22 7 Z M11 20 V27 H23 Q27 27 27 23 Q27 20 23 20 Z",
  );
  const n = new Path2D(
    "M42 34 V9 H52 V12 Q55 8 63 8 Q74 8 74 17 V34 H63 V20 Q63 15 58 15 Q53 15 53 20 V34 Z",
  );
  for (const glyph of [b, n, b]) {
    ctx.stroke(glyph);
    // Use alpha as an ink mask so a finish change only touches uniforms.
    ctx.globalCompositeOperation = "destination-out";
    ctx.fill(glyph, "evenodd");
    ctx.globalCompositeOperation = "source-over";
    if (glyph === n) ctx.translate(78, 0);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new T.MeshStandardMaterial({
    color,
    map: texture,
    roughness: 0.91,
  });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
        diffuseColor.rgb = mix(vec3(0.84, 0.83, 0.79), diffuseColor.rgb, diffuseColor.a);
        diffuseColor.a = 1.0;`,
    );
  };
  return material;
}

// Shape the deck as a single continuous section with a shallow concave riding
// surface, two raised truck mounts and scalloped shoulders for wheel travel.
function deckSkin(half: number, height: number) {
  const positions: number[] = [];
  const uv: number[] = [];
  const surface: number[] = [];
  const rim: number[] = [];
  const shell: number[] = [];
  // Sweep the cross-section from nose to tail. Densify around the cutouts.
  const stations = [
    0,
    110,
    210,
    270,
    295,
    310,
    325,
    340,
    355,
    370,
    385,
    400,
    415,
    ...Array.from(
      { length: 12 },
      (_, i) => half - 48 + 48 * Math.sin((i * Math.PI) / 22),
    ),
  ];
  const xs = [
    ...stations
      .slice(1)
      .reverse()
      .map((x) => -x),
    ...stations,
  ];
  for (const [row, x] of xs.entries()) {
    const abs = Math.abs(x);
    const neck = T.MathUtils.smoothstep(abs, 300, 413);
    const end = Math.max(0, (abs - half + 48) / 48);
    const width = (118 - 56 * neck) * Math.sqrt(Math.max(0, 1 - end * end));
    const top = height + 28 * T.MathUtils.smoothstep(abs, 258, 414);
    const edge = Math.max(0, width - 2);
    const section = [
      ...Array.from({ length: 17 }, (_, i) => [((i - 8) / 8) * edge, 0]),
      [width, 2],
      [width, 11],
      [edge, 13],
      [-edge, 13],
      [-width, 11],
      [-width, 2],
      [-edge, 0],
    ];
    for (const [col, [z, drop]] of section.entries()) {
      positions.push(x, top + 6 * (z / 118) ** 2 * (1 - neck) - drop, z);
      uv.push(x / (2 * half) + 0.5, 0.5 - z / 256);
      if (row && col) {
        const a = positions.length / 3 - 1,
          b = a - section.length;
        const indices =
          col <= 16 ? surface : col === 17 || col === 23 ? rim : shell;
        indices.push(b - 1, b, a, a, a - 1, b - 1);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex([...surface, ...rim, ...shell]);
  geometry.computeVertexNormals();
  return [surface, rim, shell].map((indices) =>
    geometry.clone().setIndex(indices),
  );
}

function dimensionsAndFinishes(id: number) {
  const dirt = id === 1;
  const axle = dirt ? 490 : 470;
  const track = dirt ? 196 : 184;
  const height = dirt ? 65 : 44;
  const alloy = metal(0x303134, 0.66, 0.35);
  const steel = metal(0xb4b5ba, 0.8, 0.25);
  const shadow = metal(0x0a0a0c, 0.15, 0.66);
  const tire = metal(0x17181c, 0.03, 0.56);
  const shell = metal(0x202126, 0.38, 0.47);
  const standard = dirt ? 0xa77344 : 0xc11511;
  const paint = metal(standard, 0.66, 0.31);

  // A casting and its hardware can start with identical materials. Give
  // only the paintable surfaces their own instances, once per assembly.
  const coatings = {
    deck: { grip: grip(dirt), base: shell.clone() },
    wheels: { rim: paint.clone() },
    trucks: { hanger: alloy.clone(), bushing: paint.clone() },
    drive: {
      plate: alloy.clone(),
      pulley: dirt ? steel.clone() : alloy.clone(),
      hub: paint.clone(),
    },
    battery: { case: shell.clone(), panel: alloy.clone() },
    motors: { drum: alloy.clone(), band: paint.clone() },
  };

  return {
    dirt,
    axle,
    track,
    height,
    trayY: height - 52,
    alloy,
    steel,
    shadow,
    tire,
    shell,
    coatings,
    paint,
  };
}
type Board = ReturnType<typeof dimensionsAndFinishes>;

/** Concept geometry for the viewer with six independently selectable assemblies.
 * Shared materials belong to this instance. Dispose their textures as well as
 * the materials and merged geometries when discarding a board.
 */
export function createBoard(id: number) {
  const board = dimensionsAndFinishes(id);
  const group = new T.Group();
  group.add(
    ...chassis(board),
    wheelSet(board),
    batteryPack(board),
    ...powertrain(board),
  );
  // Use shot order, independent of Three.js scene traversal and draw order.
  const { deck, wheels, trucks, drive, battery, motors } = board.coatings;
  const zones = [deck, wheels, trucks, drive, battery, motors].map((zone) =>
    Object.values<Surface>(zone).map((material) => ({
      material,
      standard: material.color.clone(),
    })),
  );
  return {
    group,
    setFinish(colors: readonly (string | null)[]) {
      zones.forEach((zone, i) => {
        const color = colors[i];
        for (const { material, standard } of zone) {
          // Leave headroom for highlights on white enamel and a faint
          // graphite reflection on black, in linear light.
          if (color)
            material.color.set(color).multiplyScalar(0.59).addScalar(0.003);
          else material.color.copy(standard);
        }
      });
    },
  };
}

function chassis({
  coatings,
  dirt,
  axle,
  track,
  height,
  alloy,
  steel,
  shadow,
  shell,
  paint,
}: Board) {
  const deck = new Part();
  const [top, edge, bottom] = deckSkin(axle + 40, height);
  deck.add(coatings.deck.grip, top);
  deck.add(metal(dirt ? 0x656858 : 0xb1a08c), edge);
  deck.add(coatings.deck.base, bottom);
  // Keep the brand stripes and hardware in the standard finish.
  const stripe = (span: number, width: number) =>
    plate(
      [
        [-span, 0],
        [span, 0],
        [span - 8, width],
        [-span, width * 0.35],
      ],
      0.65,
      0,
    ).rotateX(Math.PI / 2);
  deck.add(paint, stripe(93, 8), -11, height + 0.55, 28);
  deck.add(paint, stripe(83, 5), -20, height + 0.77, 36);
  const trucks = new Part();
  const { hanger, bushing: urethane } = coatings.trucks;
  const platform = height + 28;
  for (const dir of sides) {
    const x = dir * axle;
    const mount = x - dir * 23;
    for (const col of sides) {
      for (const row of sides) {
        const u = mount + 25 * col,
          v = 26 * row;
        deck.rod(alloy, [u, platform - 1, v], [u, platform + 0.7, v], 6.8);
        deck.rod(steel, [u, platform, v], [u, platform + 1, v], 4.6, 8);
        deck.rod(
          shadow,
          [u, platform + 0.7, v],
          [u, platform + 1.3, v],
          2.8,
          6,
        );
        trucks.rod(steel, [u, platform - 28, v], [u, platform - 18, v], 5.5, 6);
      }
    }
    // Baseplate, kingpin and the two bushings.
    const base = platform - 21;
    // Elastomer isolator and the paired bearing races on the kingpin.
    trucks.add(shadow, new T.BoxGeometry(68, 3, 70), mount, base + 7);
    const centerPin = new T.Vector3(dir * 34, -15 - base, 0);
    const at = (t: number): XYZ => [
      x - dir * 34 + centerPin.x * t,
      base + centerPin.y * t,
      0,
    ];
    trucks.rod(urethane, at(0.2), at(0.36), 20, 24);
    trucks.rod(alloy, at(0.15), at(0.22), 21, 24);
    trucks.rod(alloy, at(0.36), at(0.42), 21, 24);
    trucks.add(
      alloy,
      plate(
        [
          [-36, -29],
          [-30, -36],
          [30, -36],
          [36, -29],
          [36, 29],
          [30, 36],
          [-30, 36],
          [-36, 29],
        ],
        9,
        2,
      ).rotateX(Math.PI / 2),
      mount,
      base + 4,
    );
    const pivot: XYZ = [x - dir * 49, base - 7, 0];
    trucks.rod(alloy, pivot, [mount, base, 0], 17);
    trucks.rod(shell, [x - dir * 34, base, 0], [x, -15, 0], 19);
    trucks.rod(
      alloy,
      [x - dir * 33, base, 0],
      [x - dir * 53, base - 22, 0],
      13,
    );
    trucks.rod(alloy, [x - dir * 53, base - 22, 0], [x, -15, 0], 11);
    trucks.rod(hanger, [x, -15, -25], [x, -15, 25], 22, 24);
    function bushing(
      offset: number,
      depth: number,
      radius: number,
      mat: Surface,
      n = 24,
    ) {
      const at = (d: number): XYZ => [x + dir * d, -15 - 0.22 * d, 0];
      trucks.rod(mat, at(offset), at(offset + depth), radius, n);
    }
    bushing(13, 11, 18, urethane);
    bushing(24, 3, 18, alloy);
    bushing(27, 8, 10, steel, 6);
    bushing(35, 3, 6, alloy);
    bushing(37, 2, 3, shadow, 6);

    for (const s of sides) {
      // Forged open hanger and wheel stub. Triangulate the spar instead of
      // using one solid bar so the conical bushings stay visible.
      const beam: XYZ = [x, -15, 129 * s];
      trucks.rod(hanger, [x - dir * 4, -29, 13 * s], beam, 8);
      trucks.rod(hanger, [x - dir * 4, -1, 12 * s], beam, 8);
      trucks.rod(hanger, [x - dir * 50, base - 22, 0], beam, 7);
      trucks.rod(hanger, [x, -15, 110 * s], [x, -15, 129 * s], 15, 24);
      trucks.rod(steel, [x, -15, 129 * s], [x, -15, (track + 19) * s], 8);
      trucks.rod(shadow, [x, -15, 106 * s], [x, -15, 111 * s], 12);
      if (dir < 0)
        trucks.rod(alloy, [x, -15, 129 * s], [x, -15, (track - 22) * s], 12);
    }
  }

  return [deck.mesh("deck"), trucks.mesh("trucks")];
}

function wheelSet({
  dirt,
  axle,
  track,
  tire,
  shell,
  coatings,
  alloy,
  steel,
  shadow,
}: Board) {
  const wheels = new Part();
  const paint = coatings.wheels.rim;
  const casing = lathe(
    dirt
      ? [
          [47, -32],
          [55, -35],
          [70, -36],
          [82, -33],
          [90, -26],
          [93, -16],
          [93, 16],
          [90, 26],
          [82, 33],
          [70, 36],
          [55, 35],
          [47, 32],
        ]
      : [
          [40, -26],
          [46, -29],
          [55, -30],
          [65, -28],
          [72, -24],
          [74, -18],
          [74, -12.7],
          [74, -12.6],
          [72.6, -12.45],
          [72.6, -11.6],
          [74, -11.4],
          [74, -11.3],
          [75, 0],
          [74, 11.3],
          [74, 11.4],
          [72.6, 11.6],
          [72.6, 12.45],
          [74, 12.6],
          [74, 12.7],
          [74, 18],
          [72, 24],
          [65, 28],
          [55, 30],
          [46, 29],
          [40, 26],
        ],
    64,
  );
  const rimRadius = dirt ? 49 : 42;
  const lip = dirt ? 36 : 30;
  const rim = lathe([
    [rimRadius, -lip],
    [rimRadius + 2, -lip + 1],
    [rimRadius + 2, lip - 1],
    [rimRadius, lip],
    [rimRadius - 4, lip],
    [rimRadius - 5, lip - 1],
    [rimRadius - 5, lip - 4],
    [rimRadius - 6, lip - 5],
    [rimRadius - 6, lip - 7],
    [rimRadius - 5, lip - 8],
    [rimRadius - 5, -lip + 1],
    [rimRadius, -lip],
  ]);
  const hub = lathe([
    [9, -25],
    [17, -25],
    [17, -21],
    [15, -10],
    [15, 15],
    [17, 17],
    [17, 23],
    [14, 24],
    [8, 24],
  ]);
  const spoke = plate(
    [
      [-5, 12],
      [3, 12],
      [11, rimRadius - 3],
      [6, rimRadius - 3],
    ],
    12,
    1,
  );
  spoke.translate(2, (12 + rimRadius - 3) / 2, 0);
  const knobs: T.BufferGeometry[] = [];
  if (dirt) {
    // Stagger the four rows, banking the outside blocks onto the shoulder.
    const block = plate(
      [
        [-7, -6],
        [5, -6],
        [7, 6],
        [-5, 6],
      ],
      12,
      1,
    ).rotateX(Math.PI / 2);
    for (const s of sides) {
      for (let i = 0; i < 28; i++) {
        const a = (i * tau) / 28;
        knobs.push(
          block
            .clone()
            .rotateY(0.28 * s)
            .translate(0, 94, 8 * s)
            .rotateZ(a),
        );
        knobs.push(
          block
            .clone()
            .rotateY(-0.17 * s)
            .rotateX(0.4 * s)
            .translate(0, 91, 25 * s)
            .rotateZ(a + tau / 56),
        );
      }
    }
  }
  const tread = dirt ? mergeGeometries(knobs) : null;
  const bead = dirt ? 56 : 48;
  const treadEdge = dirt ? 70 : 59;
  const sideWall = lathe(
    [
      [bead, lip - 1.8],
      [bead + 0.55, lip + 0.35],
      [bead + 1.3, lip + 0.35],
      [bead + 2, lip - 1.7],
      [treadEdge - 2, lip - 1.2],
      [treadEdge - 1.4, lip + 0.3],
      [treadEdge - 0.7, lip + 0.3],
      [treadEdge, lip - 1.2],
    ],
    56,
  );
  const emblem = new T.BoxGeometry(3, 8, 1.8).rotateZ(-0.46);
  for (const dir of sides) {
    const x = dir * axle;
    for (const s of sides) {
      const z = s * track;
      wheels.add(tire, casing.clone(), x, -15, z);
      wheels.add(
        tire,
        sideWall.clone().rotateX(s < 0 ? Math.PI : 0),
        x,
        -15,
        z,
      );
      for (const offset of [-5, 0, 5]) {
        wheels.add(
          shell,
          emblem.clone(),
          x + offset,
          -15 + (bead + treadEdge) / 2,
          z + (lip - 0.3) * s,
        );
      }
      wheels.rod(
        shadow,
        [x, -15 - rimRadius + 4, z + 18 * s],
        [x, -15 - rimRadius + 14, z + 19 * s],
        2.5,
        8,
      );
      if (tread) wheels.add(tire, tread.clone(), x, -15, z);
      wheels.add(paint, rim.clone(), x, -15, z);
      wheels.add(paint, hub.clone().rotateX(s < 0 ? Math.PI : 0), x, -15, z);
      for (let i = 0; i < 6; i++) {
        const a = (tau * i) / 6;
        wheels.add(paint, spoke.clone().rotateZ(a), x, -15, z + 16 * s);
        wheels.add(
          steel,
          disc(1.9, 1.6, 6),
          x + 12 * Math.sin(a),
          -15 + 12 * Math.cos(a),
          z + 24 * s,
        );
        if (dirt) {
          wheels.add(
            steel,
            disc(1.8, 1.7, 6),
            x + 47 * Math.sin(a),
            -15 + 47 * Math.cos(a),
            z + 36 * s,
          );
        }
      }
      wheels.add(alloy, disc(11, 4), x, -15, z + 25 * s);
      wheels.add(steel, disc(9, 7, 6), x, -15, z + 30 * s);
      wheels.add(alloy, disc(6, 3), x, -15, z + 35 * s);
      wheels.add(shadow, disc(3, 1, 6), x, -15, z + 37 * s);
    }
  }

  return wheels.mesh("wheels");
}

function batteryPack({
  coatings,
  height,
  trayY,
  alloy,
  steel,
  shadow,
  paint,
}: Board) {
  const battery = new Part();
  const outline: Point[] = [
    [-292, 28],
    [-258, -27],
    [-248, -33],
    [248, -33],
    [258, -27],
    [292, 28],
    [288, 33],
    [-288, 33],
  ];
  battery.add(coatings.battery.case, plate(outline, 181, 5), 0, trayY);
  battery.add(shadow, new T.BoxGeometry(567, 8, 186), 0, height - 16);
  for (const s of sides) {
    battery.add(
      coatings.battery.panel,
      plate(outline, 3, 1).scale(0.97, 0.85, 1),
      0,
      trayY,
      91 * s,
    );
    for (const x of [-241, -121, 0, 121, 241]) {
      for (const h of [-20, 20]) {
        battery.add(steel, disc(3.7, 1.5, 10), x, trayY + h, 93 * s);
        battery.add(shadow, disc(2.2, 1.7, 6), x, trayY + h, 93.5 * s);
      }
    }
    // Ribbed lower guard with countersunk fasteners.
    const rail = plate(
      [
        [-229, -6],
        [229, -6],
        [220, 6],
        [-220, 6],
      ],
      4,
      1.8,
    ).rotateX(Math.PI / 2);
    battery.add(alloy, rail, 0, trayY - 39, s * 71);
    for (const x of [-196, 0, 196]) {
      battery.rod(
        steel,
        [x, trayY - 40, s * 71],
        [x, trayY - 42, s * 71],
        4.5,
        8,
      );
      battery.rod(
        shadow,
        [x, trayY - 41, s * 71],
        [x, trayY - 42.2, s * 71],
        2.6,
        6,
      );
    }
    for (let i = 0; i < 10; i++) {
      battery.add(
        alloy,
        new T.BoxGeometry(6, 4, 95).rotateY(-s * 0.15),
        s * (95 + i * 14),
        trayY - 39,
      );
    }
  }
  battery.add(shadow, new T.BoxGeometry(137, 4, 97), 0, trayY - 39);
  for (let i = 0; i < 3; i++) {
    battery.add(
      paint,
      new T.BoxGeometry(17, 2, 55).rotateY(-0.46),
      -29 + i * 29,
      trayY - 41,
    );
  }
  // Charge socket on the right hand side.
  battery.add(shadow, disc(16, 8), 187, trayY, 95);
  battery.add(steel, disc(13, 3), 187, trayY, 100);
  battery.add(shadow, disc(10, 4), 187, trayY, 100);
  for (const x of [183, 191])
    battery.add(paint, disc(1.8, 3, 8), x, trayY, 101);

  return battery.mesh("battery");
}

function powertrain({
  coatings,
  dirt,
  axle,
  trayY,
  alloy,
  steel,
  shadow,
  shell,
}: Board) {
  const motors = new Part();
  const drive = new Part();
  const motorX = axle + (dirt ? 56 : 92),
    motorY = dirt ? 7 : 10;
  const span = Math.hypot(motorX - axle, motorY + 15);
  const slope = Math.atan2(motorY + 15, motorX - axle);
  const mount = plate(
    [
      [-23, -12],
      [-12, -24],
      [span, -28],
      [span + 22, -16],
      [span + 22, 16],
      [span, 27],
      [-12, 24],
      [-23, 12],
    ],
    7,
    2,
  ).rotateZ(slope);
  const drum = lathe([
    [7, 24],
    [22, 25],
    [31, 30],
    [34, 33],
    [34, 102],
    [32, 106],
    [22, 110],
    [7, 110],
  ]);
  const fin = lathe(
    [
      [33, 0],
      [35, 0.6],
      [35, 2],
      [33, 2.5],
    ],
    32,
  );

  for (const s of sides) {
    const azimuth = s < 0 ? Math.PI : 0;
    motors.add(
      coatings.motors.drum,
      drum.clone().rotateX(azimuth),
      motorX,
      motorY,
    );
    for (let j = 0; j < 11; j++) {
      motors.add(
        shell,
        fin.clone().rotateX(azimuth),
        motorX,
        motorY,
        s * (41 + 5 * j),
      );
    }
    for (const ring of [35, 99])
      motors.add(
        coatings.motors.band,
        disc(34.4, 5, 40),
        motorX,
        motorY,
        s * ring,
      );
    motors.add(shadow, disc(26, 6), motorX, motorY, s * 109);
    motors.add(alloy, disc(16, 9), motorX, motorY, s * 112);
    motors.add(steel, disc(7.5, 38), motorX, motorY, s * 128);
    motors.add(shadow, disc(12, 14), motorX, motorY, s * 21);
    motors.add(steel, disc(12.5, 4), motorX, motorY, s * 20);
    // Paired power leads terminate at the upper rear face of the pack.
    for (const delta of [-4, 4]) {
      const path = new T.CatmullRomCurve3([
        new T.Vector3(motorX, motorY + delta, s * 20),
        new T.Vector3(motorX - 14, motorY + 13 + delta, s * 9),
        new T.Vector3(axle + 12, 34 + delta, s * 54),
        new T.Vector3(axle - 84, 22 + delta, s * 69),
        new T.Vector3(267, trayY + 18 + delta, s * 57),
      ]);
      motors.add(shadow, new T.TubeGeometry(path, 20, 4, 8));
    }

    drive.add(
      coatings.drive.plate,
      mount.clone(),
      (axle + motorX) / 2,
      (motorY - 15) / 2,
      s * 120,
    );
    if (dirt) {
      // Offset the pinion half a tooth so the spur pair meshes.
      drive.add(
        coatings.drive.pulley,
        gear(44, 18).rotateZ(slope),
        axle,
        -15,
        s * 138,
      );
      drive.add(
        alloy,
        gear(16, 18).rotateZ(slope + tau / 32),
        motorX,
        motorY,
        s * 138,
      );
    } else {
      drive.add(coatings.drive.pulley, disc(31, 20, 40), axle, -15, s * 138);
      drive.add(steel, disc(15, 20), motorX, motorY, s * 138);
      drive.add(shadow, belt(span).rotateZ(slope), axle, -15, s * 138);
    }

    drive.add(shell, disc(24, 22), axle, -15, s * 138);
    drive.add(coatings.drive.hub, disc(18, 23), axle, -15, s * 138);
    drive.add(alloy, disc(14, 24), axle, -15, s * 138);
    drive.add(steel, disc(9, 26, 6), motorX, motorY, s * 138);
    drive.add(shadow, disc(5, 27, 6), motorX, motorY, s * 138);
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6;
      drive.add(
        steel,
        disc(3, 3, 6),
        axle + 21 * Math.sin(a),
        -15 + 21 * Math.cos(a),
        150 * s,
      );
      drive.add(
        shadow,
        disc(1.8, 3, 6),
        axle + 21 * Math.sin(a),
        -15 + 21 * Math.cos(a),
        150.3 * s,
      );
      if (dirt) {
        drive.add(
          shadow,
          disc(5, 1, 12),
          axle + 32 * Math.sin(a),
          -15 + 32 * Math.cos(a),
          147 * s,
        );
      }
    }
  }
  return [motors.mesh("motors"), drive.mesh("drive")];
}

function gear(teeth: number, depth: number) {
  const profile: Point[] = [];
  for (let i = 0; i < teeth; i++) {
    for (const t of [-0.47, -0.28, -0.16, 0.16, 0.28, 0.47]) {
      const angle = (tau * (i + t)) / teeth;
      const r = teeth + (Math.abs(t) < 0.2 ? 1.6 : -2.1);
      profile.push([Math.cos(angle) * r, Math.sin(angle) * r]);
    }
  }
  return plate(profile, depth, 0.15);
}

function belt(span: number) {
  // A continuous loop over two unequal pulley radii. The tangent points are
  // displaced by the same angle on the pinion and the driven pulley.
  const theta = Math.acos((31 - 15) / span);
  function path(extra: number) {
    const pts: Point[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = theta + ((tau - 2 * theta) * i) / 24;
      pts.push([Math.cos(a) * (31 + extra), Math.sin(a) * (31 + extra)]);
    }
    for (let i = 0; i <= 16; i++) {
      const a = -theta + (2 * theta * i) / 16;
      pts.push([span + Math.cos(a) * (15 + extra), Math.sin(a) * (15 + extra)]);
    }
    return pts;
  }
  return plate(path(3.4), 17, 0.5, [
    new T.Path(path(0.3).map(vector)),
  ]).translate((span + 15 - 31) / 2, 0, 0);
}
