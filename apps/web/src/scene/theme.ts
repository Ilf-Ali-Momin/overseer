import type { Material, MeshStandardMaterial, Object3D } from 'three';

/**
 * Gaming bootcamp look for the Kenney kit: its materials are named flat colors, so recoloring by
 * name turns the whole office dark with neon accents without touching the models.
 */
export const FURNITURE_COLORS: Readonly<Record<string, string>> = {
  wood: '#3b3166', // desks, shelves, door frames
  woodDark: '#2a2350',
  metal: '#5a5f80', // desk legs, lamp arms
  metalMedium: '#23213a', // chair frames, keyboards
  metalDark: '#17162a',
  metalLight: '#8b5cff', // retro violet fridge
  carpetWhite: '#62e6ff', // appliance panels
  carpet: '#ff3d7f', // gaming chair seats, sofa
  carpetDarker: '#7b2ff7', // rug border
  _defaultMat: '#3b2f6e', // wall tiles
  glass: '#1b2a7a', // windows show a night sky
  lamp: '#ffd23f',
};

/** Colors for the room shell and floor (see Room and Arena). */
export const ROOM_COLORS = {
  wall: '#3b2f6e',
  floorA: '#2a2350',
  floorB: '#322a60',
  grid: 'rgba(98, 230, 255, 0.22)',
  backdrop: '#1b1435',
} as const;

/** Neon accents, each as a hex color. Used at HDR brightness so the bloom pass makes them glow. */
export const NEON = {
  cyan: '#28e8ff',
  magenta: '#ff2bd6',
  lime: '#9dff3a',
  yellow: '#ffd23f',
  violet: '#8b5cff',
} as const;

/** Recolor one material in place by its name; returns true when it changed. */
export function themeMaterial(material: Material): boolean {
  const m = material as MeshStandardMaterial;
  if (m.userData.themed) return false;
  m.userData.themed = true;
  const hex = FURNITURE_COLORS[m.name];
  if (!hex || !m.color) return false;
  m.color.set(hex);
  if (m.name === 'glass' && m.emissive) {
    m.emissive.set('#3a6bff');
    m.emissiveIntensity = 0.7;
  }
  if (m.name === 'carpet' || m.name === 'carpetDarker') m.roughness = 0.7;
  return true;
}

/** Recolor every material under a loaded GLTF scene (idempotent: GLTFs are cached and shared). */
export function applyTheme(root: Object3D): void {
  root.traverse((o) => {
    const material = (o as { material?: Material | Material[] }).material;
    if (!material) return;
    for (const m of Array.isArray(material) ? material : [material]) themeMaterial(m);
  });
}
