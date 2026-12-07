'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useAgentsStore } from '@/state/agents';
import { agentColor } from './agentColor';
import { deskSlots, ROOM_D, ROOM_W, WALL_H } from './layout';
import { leaderboard } from './leaderboard';
import { NEON, ROOM_COLORS } from './theme';

/**
 * Gaming bootcamp decor, all procedural so it costs few draw calls: one vertex-colored mesh for
 * every static neon piece, instanced RGB desk lights, a tiled floor, an arena rug, neon signs,
 * posters, a live leaderboard screen, arcade cabinets, bean bags and a trophy cabinet.
 * Glowing parts use colors above 1 so the bloom pass (threshold 1) picks them up.
 */

const HALF_PI = Math.PI / 2;
const DESK_TOP = 0.384;

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function texture(c: HTMLCanvasElement): CanvasTexture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A box with a flat vertex color (scaled above 1 for glow), ready to merge. */
function glowBox(
  size: [number, number, number],
  at: [number, number, number],
  hex: string,
  strength = 2.4,
): BufferGeometry {
  const g = new BoxGeometry(...size).translate(...at).toNonIndexed();
  const c = new Color(hex).multiplyScalar(strength);
  const colors = new Float32Array(g.attributes.position!.count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new Float32BufferAttribute(colors, 3));
  g.deleteAttribute('uv');
  return g;
}

/* ---------------------------------------------------------------- floor and rug */

function floorTexture(): CanvasTexture {
  const [c, g] = canvas(128, 128);
  g.fillStyle = ROOM_COLORS.floorA;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = ROOM_COLORS.floorB;
  g.beginPath();
  g.roundRect(6, 6, 116, 116, 10);
  g.fill();
  g.strokeStyle = ROOM_COLORS.grid;
  g.lineWidth = 2;
  g.strokeRect(1, 1, 126, 126);
  const t = texture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(ROOM_W, ROOM_D);
  return t;
}

const RUG = { x0: 1.9, x1: 11.6, z0: 1.55, z1: 7.95 };

function rugTexture(): CanvasTexture {
  const [c, g] = canvas(1024, 672);
  g.fillStyle = '#35276b';
  g.fillRect(0, 0, 1024, 672);
  // Diagonal stripes, like an esports stage carpet.
  g.strokeStyle = 'rgba(139, 92, 255, 0.18)';
  g.lineWidth = 18;
  for (let x = -672; x < 1024; x += 64) {
    g.beginPath();
    g.moveTo(x, 672);
    g.lineTo(x + 672, 0);
    g.stroke();
  }
  g.strokeStyle = NEON.magenta;
  g.lineWidth = 10;
  g.strokeRect(14, 14, 996, 644);
  g.strokeStyle = NEON.cyan;
  g.lineWidth = 4;
  g.strokeRect(34, 34, 956, 604);
  return texture(c);
}

function ArenaFloor() {
  const maps = useMemo(() => ({ floor: floorTexture(), rug: rugTexture() }), []);
  useEffect(() => () => Object.values(maps).forEach((t) => t.dispose()), [maps]);
  const w = RUG.x1 - RUG.x0;
  const d = RUG.z1 - RUG.z0;
  return (
    <group>
      <mesh rotation-x={-HALF_PI} position={[ROOM_W / 2, 0, ROOM_D / 2]} receiveShadow>
        <planeGeometry args={[ROOM_W, ROOM_D]} />
        <meshStandardMaterial map={maps.floor} roughness={0.45} metalness={0.15} />
      </mesh>
      <mesh rotation-x={-HALF_PI} position={[RUG.x0 + w / 2, 0.004, RUG.z0 + d / 2]} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial map={maps.rug} roughness={0.9} />
      </mesh>
    </group>
  );
}

/* ---------------------------------------------------------------- static neon */

/** Arcade cabinets stand against the back wall, screens facing +Z. */
const ARCADES = [1.2, 1.9] as const;
const ARCADE = { w: 0.52, h: 0.98, d: 0.46 };
/** Trophy cabinet against the left wall. */
const CABINET = { x: 0.2, z: 1.65, w: 0.36, h: 0.62, d: 0.92 };

function staticGlow(): BufferGeometry | null {
  const t = 0.026;
  const top = WALL_H - 0.04;
  const parts: BufferGeometry[] = [
    // LED strips along the top of both walls and along the floor.
    glowBox([ROOM_W, t, t], [ROOM_W / 2, top, t / 2], NEON.cyan),
    glowBox([t, t, ROOM_D], [t / 2, top, ROOM_D / 2], NEON.cyan),
    glowBox([ROOM_W, t, t], [ROOM_W / 2, 0.02, t / 2], NEON.magenta),
    glowBox([t, t, 8], [t / 2, 0.02, 4], NEON.magenta),
    glowBox([t, t, 1], [t / 2, 0.02, 9.5], NEON.magenta),
    // Trophy cabinet edge light.
    glowBox(
      [0.02, 0.02, CABINET.d],
      [CABINET.x + CABINET.w / 2, CABINET.h, CABINET.z],
      NEON.yellow,
      2,
    ),
  ];
  for (const [i, x] of ARCADES.entries()) {
    const side = i === 0 ? NEON.magenta : NEON.cyan;
    const zFront = ARCADE.d + 0.04;
    // Side trims, marquee light and three buttons.
    parts.push(glowBox([0.015, ARCADE.h, 0.03], [x - ARCADE.w / 2, ARCADE.h / 2, zFront], side));
    parts.push(glowBox([0.015, ARCADE.h, 0.03], [x + ARCADE.w / 2, ARCADE.h / 2, zFront], side));
    parts.push(
      glowBox([ARCADE.w - 0.04, 0.09, 0.02], [x, ARCADE.h - 0.08, zFront + 0.02], side, 1.8),
    );
    [NEON.yellow, NEON.lime, NEON.magenta].forEach((hex, b) =>
      parts.push(glowBox([0.04, 0.02, 0.04], [x - 0.1 + b * 0.1, 0.56, zFront + 0.08], hex, 2)),
    );
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function StaticNeon() {
  const geometry = useMemo(staticGlow, []);
  const material = useMemo(
    () => new MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    [],
  );
  useEffect(
    () => () => {
      geometry?.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  if (!geometry) return null;
  return <mesh geometry={geometry} material={material} />;
}

/* ---------------------------------------------------------------- RGB desks */

function bias(): CanvasTexture {
  const [c, g] = canvas(128, 64);
  const grad = g.createRadialGradient(64, 32, 4, 64, 32, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 64);
  return new CanvasTexture(c);
}

/** Each desk gets an RGB strip on its front edge and a glow behind the monitor, cycling hue. */
function RgbDesks() {
  const slots = useMemo(() => deskSlots(), []);
  const parts = useMemo(() => {
    const strip = new InstancedMesh(
      new BoxGeometry(0.72, 0.014, 0.014),
      new MeshBasicMaterial({ toneMapped: false }),
      slots.length,
    );
    const glowMap = bias();
    const glow = new InstancedMesh(
      new PlaneGeometry(0.7, 0.36),
      new MeshBasicMaterial({
        map: glowMap,
        toneMapped: false,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
      slots.length,
    );
    const o = new Object3D();
    slots.forEach((s, i) => {
      const [x, , z] = s.position;
      o.position.set(x + 0.37, DESK_TOP - 0.018, z + 0.008);
      o.updateMatrix();
      strip.setMatrixAt(i, o.matrix);
      o.position.set(x + 0.36, DESK_TOP + 0.2, z - 0.385);
      o.updateMatrix();
      glow.setMatrixAt(i, o.matrix);
    });
    return { strip, glow, glowMap };
  }, [slots]);

  useEffect(
    () => () => {
      for (const im of [parts.strip, parts.glow]) {
        im.geometry.dispose();
        (im.material as MeshBasicMaterial).dispose();
        im.dispose();
      }
      parts.glowMap.dispose();
    },
    [parts],
  );

  const last = useRef(-1);
  const color = useMemo(() => new Color(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (t - last.current < 1 / 15) return;
    last.current = t;
    slots.forEach((_, i) => {
      color.setHSL((t * 0.06 + i / slots.length) % 1, 1, 0.55).multiplyScalar(2.2);
      parts.strip.setColorAt(i, color);
      color.multiplyScalar(0.55);
      parts.glow.setColorAt(i, color);
    });
    parts.strip.instanceColor!.needsUpdate = true;
    parts.glow.instanceColor!.needsUpdate = true;
  });

  return (
    <>
      <primitive object={parts.strip} />
      <primitive object={parts.glow} />
    </>
  );
}

/* ---------------------------------------------------------------- signs and posters */

interface Sign {
  text: string;
  color: string;
  /** Plane size in world units. */
  size: [number, number];
  position: [number, number, number];
  rotationY: number;
}

const SIGNS: Sign[] = [
  { text: 'PLAY', color: NEON.lime, size: [0.95, 0.3], position: [1.55, 1.08, 0.02], rotationY: 0 },
  {
    text: 'SNACKS',
    color: NEON.yellow,
    size: [1.1, 0.28],
    position: [11.7, 1.02, 0.02],
    rotationY: 0,
  },
  {
    text: 'SHIP IT',
    color: NEON.magenta,
    size: [2, 0.52],
    position: [0.02, 0.78, 6.35],
    rotationY: HALF_PI,
  },
];

/** All signs in one atlas (one row each) and one merged mesh: one draw call. */
function NeonSigns() {
  const built = useMemo(() => {
    const rowH = 160;
    const [c, g] = canvas(1024, rowH * SIGNS.length);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const geos = SIGNS.map((s, i) => {
      const cy = rowH * i + rowH / 2;
      g.font = '700 108px "Fredoka", ui-rounded, system-ui, sans-serif';
      g.lineJoin = 'round';
      g.shadowColor = s.color;
      g.shadowBlur = 28;
      g.strokeStyle = s.color;
      g.lineWidth = 14;
      g.strokeText(s.text, 512, cy);
      g.shadowBlur = 0;
      g.strokeStyle = '#ffffff';
      g.lineWidth = 4;
      g.strokeText(s.text, 512, cy);
      const plane = new PlaneGeometry(...s.size);
      // Map the plane to its atlas row.
      const uv = plane.attributes.uv!;
      for (let k = 0; k < uv.count; k++) {
        const v = uv.getY(k);
        uv.setY(k, 1 - (i + 1 - v) / SIGNS.length);
      }
      plane.rotateY(s.rotationY).translate(...s.position);
      return plane;
    });
    const geometry = mergeGeometries(geos, false)!;
    geos.forEach((p) => p.dispose());
    const map = texture(c);
    const material = new MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      color: new Color(1.7, 1.7, 1.7),
    });
    return { geometry, material, map };
  }, []);
  useEffect(
    () => () => {
      built.geometry.dispose();
      built.material.dispose();
      built.map.dispose();
    },
    [built],
  );
  return <mesh geometry={built.geometry} material={built.material} />;
}

function pixelArt(g: CanvasRenderingContext2D, rows: string[], x: number, y: number, px: number) {
  const palette: Record<string, string> = {
    m: NEON.magenta,
    c: NEON.cyan,
    y: NEON.yellow,
    l: NEON.lime,
    v: NEON.violet,
    w: '#ffffff',
  };
  rows.forEach((row, r) =>
    [...row].forEach((ch, k) => {
      const fill = palette[ch];
      if (!fill) return;
      g.fillStyle = fill;
      g.fillRect(x + k * px, y + r * px, px, px);
    }),
  );
}

const TROPHY_ART = ['.yyyyy.', 'yyyyyyy', 'yyyyyyy', '.yyyyy.', '..yyy..', '...y...', '.yyyyy.'];
const HEART_ART = ['.mm.mm.', 'mmmmmmm', 'mmmmmmm', 'mmmmmmm', '.mmmmm.', '..mmm..', '...m...'];

/** Two framed posters in one atlas: "Bug bash cup" and "Merge party". */
function Posters() {
  const built = useMemo(() => {
    const [c, g] = canvas(512, 360);
    const draw = (x: number, bg: string, art: string[], title: string, sub: string) => {
      g.fillStyle = bg;
      g.fillRect(x, 0, 256, 360);
      g.strokeStyle = '#ffffff';
      g.lineWidth = 8;
      g.strokeRect(x + 10, 10, 236, 340);
      pixelArt(g, art, x + 58, 46, 20);
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.font = '700 34px "Fredoka", ui-rounded, system-ui, sans-serif';
      g.fillText(title, x + 128, 238);
      g.font = '500 22px "Fredoka", ui-rounded, system-ui, sans-serif';
      g.fillText(sub, x + 128, 280);
    };
    draw(0, '#3a1f7a', TROPHY_ART, 'Bug bash cup', 'finals tonight');
    draw(256, '#0f5a6b', HEART_ART, 'Merge party', 'green CI only');
    const map = texture(c);
    const a = new PlaneGeometry(0.5, 0.7);
    const b = new PlaneGeometry(0.5, 0.7);
    for (const [plane, offset] of [
      [a, 0],
      [b, 0.5],
    ] as const) {
      const uv = plane.attributes.uv!;
      for (let k = 0; k < uv.count; k++) uv.setX(k, offset + uv.getX(k) * 0.5);
    }
    a.translate(8.35, 0.66, 0.012);
    b.translate(9.05, 0.66, 0.012);
    const geometry = mergeGeometries([a, b], false)!;
    a.dispose();
    b.dispose();
    const material = new MeshStandardMaterial({ map, roughness: 0.6, emissive: '#ffffff' });
    material.emissiveMap = map;
    material.emissiveIntensity = 0.35;
    return { geometry, material, map };
  }, []);
  useEffect(
    () => () => {
      built.geometry.dispose();
      built.material.dispose();
      built.map.dispose();
    },
    [built],
  );
  return <mesh geometry={built.geometry} material={built.material} />;
}

/* ---------------------------------------------------------------- leaderboard */

const BOARD = { w: 1.7, h: 0.92, x: 6.6, y: 0.64 };

function drawBoard(
  g: CanvasRenderingContext2D,
  rows: ReturnType<typeof leaderboard>,
  tick: number,
): void {
  const W = 680;
  const H = 368;
  g.fillStyle = '#0d0a1f';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = NEON.cyan;
  g.lineWidth = 6;
  g.strokeRect(6, 6, W - 12, H - 12);
  g.fillStyle = NEON.yellow;
  g.font = '700 40px "Fredoka", ui-rounded, system-ui, sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('Top agents', 30, 44);
  g.fillStyle = '#9f96d6';
  g.font = '500 22px "Fredoka", ui-rounded, system-ui, sans-serif';
  g.textAlign = 'right';
  g.fillText('tool calls', W - 30, 46);
  if (rows.length === 0) {
    g.textAlign = 'center';
    g.fillStyle = '#9f96d6';
    g.font = '500 30px "Fredoka", ui-rounded, system-ui, sans-serif';
    g.fillText(tick % 2 ? 'Waiting for players' : 'Waiting for players…', W / 2, H / 2 + 20);
    return;
  }
  const medals = [NEON.yellow, '#d9e2ff', '#ff9f5a'];
  rows.forEach((r, i) => {
    const y = 104 + i * 52;
    g.fillStyle = i % 2 ? 'rgba(139,92,255,0.12)' : 'rgba(139,92,255,0.22)';
    g.fillRect(22, y - 23, W - 44, 46);
    g.textAlign = 'left';
    g.fillStyle = medals[i] ?? '#ffffff';
    g.font = '700 30px "Fredoka", ui-rounded, system-ui, sans-serif';
    g.fillText(`${i + 1}`, 38, y);
    g.fillStyle = r.color;
    g.beginPath();
    g.arc(90, y, 11, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = '600 28px "Fredoka", ui-rounded, system-ui, sans-serif';
    const name = r.name.length > 22 ? `${r.name.slice(0, 21)}…` : r.name;
    g.fillText(name, 114, y);
    g.textAlign = 'right';
    g.fillStyle = NEON.lime;
    g.fillText(String(r.score), W - 38, y);
  });
}

/** Wall screen ranking agents by tool calls, redrawn once a second. */
function Leaderboard() {
  const built = useMemo(() => {
    const [c, g] = canvas(680, 368);
    const map = texture(c);
    return { c, g, map };
  }, []);
  useEffect(() => () => built.map.dispose(), [built]);
  const next = useRef(0);
  const tick = useRef(0);
  useFrame(({ clock }) => {
    if (clock.elapsedTime < next.current) return;
    next.current = clock.elapsedTime + 1;
    tick.current++;
    const rows = leaderboard(useAgentsStore.getState().agents, agentColor);
    drawBoard(built.g, rows, tick.current);
    built.map.needsUpdate = true;
  });
  return (
    <group position={[BOARD.x, BOARD.y, 0.03]}>
      <mesh castShadow>
        <boxGeometry args={[BOARD.w + 0.08, BOARD.h + 0.08, 0.04]} />
        <meshStandardMaterial color="#141221" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.022]}>
        <planeGeometry args={[BOARD.w, BOARD.h]} />
        <meshBasicMaterial map={built.map} toneMapped={false} />
      </mesh>
    </group>
  );
}

/* ---------------------------------------------------------------- arcade, bean bags, trophies */

function arcadeScreen(): CanvasTexture {
  const [c, g] = canvas(128, 104);
  g.fillStyle = '#05040d';
  g.fillRect(0, 0, 128, 104);
  // A little falling-blocks scene.
  const blocks: [number, number, string][] = [
    [2, 9, NEON.cyan],
    [3, 9, NEON.cyan],
    [4, 9, NEON.magenta],
    [5, 9, NEON.magenta],
    [6, 9, NEON.lime],
    [8, 9, NEON.yellow],
    [9, 9, NEON.yellow],
    [3, 8, NEON.violet],
    [4, 8, NEON.violet],
    [8, 8, NEON.lime],
    [6, 3, NEON.magenta],
    [6, 4, NEON.magenta],
    [7, 4, NEON.magenta],
  ];
  for (const [bx, by, col] of blocks) {
    g.fillStyle = col;
    g.fillRect(14 + bx * 9, by * 9, 8, 8);
  }
  g.fillStyle = '#ffffff';
  g.font = '700 11px ui-monospace, Menlo, monospace';
  g.textAlign = 'center';
  g.fillText('PRESS START', 64, 99);
  return texture(c);
}

function Arcades() {
  const built = useMemo(() => {
    const bodies = ARCADES.map((x) =>
      new BoxGeometry(ARCADE.w, ARCADE.h, ARCADE.d).translate(x, ARCADE.h / 2, ARCADE.d / 2 + 0.04),
    );
    const panels = ARCADES.map((x) =>
      new BoxGeometry(ARCADE.w, 0.05, 0.16).translate(x, 0.55, ARCADE.d + 0.1),
    );
    const body = mergeGeometries([...bodies, ...panels], false)!;
    [...bodies, ...panels].forEach((b) => b.dispose());
    const screens = ARCADES.map((x) =>
      new PlaneGeometry(0.4, 0.32).translate(x, 0.76, ARCADE.d + 0.045),
    );
    const screen = mergeGeometries(screens, false)!;
    screens.forEach((s) => s.dispose());
    const map = arcadeScreen();
    return { body, screen, map };
  }, []);
  useEffect(
    () => () => {
      built.body.dispose();
      built.screen.dispose();
      built.map.dispose();
    },
    [built],
  );
  return (
    <group>
      <mesh geometry={built.body} castShadow receiveShadow>
        <meshStandardMaterial color="#1a1530" roughness={0.5} />
      </mesh>
      <mesh geometry={built.screen}>
        <meshBasicMaterial map={built.map} toneMapped={false} color={new Color(1.25, 1.25, 1.25)} />
      </mesh>
    </group>
  );
}

const BEANBAGS: { at: [number, number]; color: string }[] = [
  { at: [7.2, 9.5], color: NEON.magenta },
  { at: [8.0, 9.62], color: NEON.cyan },
  { at: [8.8, 9.48], color: NEON.lime },
];

function BeanBags() {
  const mesh = useMemo(() => {
    const im = new InstancedMesh(
      new SphereGeometry(0.3, 18, 12),
      new MeshStandardMaterial({ roughness: 0.85 }),
      BEANBAGS.length,
    );
    const o = new Object3D();
    const c = new Color();
    BEANBAGS.forEach((b, i) => {
      o.position.set(b.at[0], 0.19, b.at[1]);
      o.scale.set(1, 0.68, 1);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, c.set(b.color));
    });
    im.castShadow = true;
    im.receiveShadow = true;
    return im;
  }, []);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      (mesh.material as MeshStandardMaterial).dispose();
      mesh.dispose();
    },
    [mesh],
  );
  return <primitive object={mesh} />;
}

/** Dark cabinet with three gold cups on top. */
function TrophyCabinet() {
  const built = useMemo(() => {
    const cabinet = new BoxGeometry(CABINET.w, CABINET.h, CABINET.d).translate(
      CABINET.x,
      CABINET.h / 2,
      CABINET.z,
    );
    const gold: BufferGeometry[] = [];
    [-0.3, 0, 0.3].forEach((dz, i) => {
      const s = i === 1 ? 1.3 : 1;
      const z = CABINET.z + dz;
      const y = CABINET.h;
      gold.push(new BoxGeometry(0.09 * s, 0.035, 0.09 * s).translate(CABINET.x, y + 0.018, z));
      gold.push(
        new CylinderGeometry(0.014 * s, 0.014 * s, 0.06 * s, 8).translate(
          CABINET.x,
          y + 0.035 + 0.03 * s,
          z,
        ),
      );
      gold.push(
        new CylinderGeometry(0.065 * s, 0.03 * s, 0.09 * s, 12).translate(
          CABINET.x,
          y + 0.035 + 0.06 * s + 0.045 * s,
          z,
        ),
      );
    });
    const cups = mergeGeometries(
      gold.map((g) => (g.index ? g.toNonIndexed() : g)),
      false,
    )!;
    gold.forEach((g) => g.dispose());
    return { cabinet, cups };
  }, []);
  useEffect(
    () => () => {
      built.cabinet.dispose();
      built.cups.dispose();
    },
    [built],
  );
  return (
    <group>
      <mesh geometry={built.cabinet} castShadow receiveShadow>
        <meshStandardMaterial color="#1a1530" roughness={0.5} />
      </mesh>
      <mesh geometry={built.cups} castShadow>
        <meshStandardMaterial
          color="#ffc23a"
          metalness={0.85}
          roughness={0.3}
          emissive="#ff9d00"
          emissiveIntensity={0.25}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
}

export function Arena() {
  return (
    <group>
      <ArenaFloor />
      <StaticNeon />
      <RgbDesks />
      <NeonSigns />
      <Posters />
      <Leaderboard />
      <Arcades />
      <BeanBags />
      <TrophyCabinet />
    </group>
  );
}
