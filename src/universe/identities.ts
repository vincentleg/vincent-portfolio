import type { Project } from '@/lib/projects';

/** Geology of the painted surface. */
export type Kind = 'earth' | 'terra' | 'arid' | 'ice' | 'gas' | 'grid';
export type Companion = 'cities' | 'collector' | 'fragments' | 'chase' | 'tiltedRing' | 'buoys' | 'twin' | 'halo' | 'pair' | 'archive' | 'armour' | 'moons' | 'none';
export type Identity = {
  kind: Kind; size: number;
  /** Lowland (or sea) to summit. */
  colors: [string, string, string, string, string];
  /** Light given off by the ground: cities, fissures, veins. */
  light: string; night: number; always: number;
  air: string; haze: number; airStrength: number;
  /** Sea level of the painted terrain. */
  sea: number; relief: number;
  /** cyclones, streaks, mist */
  clouds: [number, number, number]; cloudTint: string;
  tilt: number; turn: number;
  /** Angle between the sun and the viewer on arrival, in degrees. Small is full light, large is a crescent. */
  phase: number;
  ring?: { inner: number; outer: number; a: string; b: string; opacity: number; tilt: [number, number]; grain?: number };
  variant?: 'VINES' | 'VEINS' | 'SCRIPT' | 'PLATES';
  /** Strength of the polar lights. */
  aurora?: number; companion: Companion;
  /** One line describing the world, shown with the destination. */
  world: string;
};

// Presentation only. Facts about each project stay in src/lib/projects.ts.
const authored: Record<string, Identity> = {
  core: { kind: 'earth', size: 2.6, colors: ['#02060f', '#123a5c', '#4c6a3a', '#b99a6a', '#ffffff'], light: '#ffc27a', night: 3.2, always: 0, air: '#5da8ff', haze: .8, airStrength: 0.71, sea: 0, relief: .012, clouds: [1.02, 0, 0], cloudTint: '#ffffff', tilt: .36, turn: 2.35, phase: 82, aurora: .5, companion: 'cities', world: 'A living Earth, its cities in conversation' },
  'responsive-utility': { kind: 'grid', size: 1.95, colors: ['#02080a', '#1b2a2b', '#3d4f4c', '#76827c', '#c9d2cf'], light: '#ffd9a0', night: 2.3, always: .04, air: '#7fc4c0', haze: .6, airStrength: 0.58, sea: .36, relief: .05, clouds: [0.7, 0.25, 0], cloudTint: '#e6f2ef', tilt: .2, turn: .6, phase: 96, companion: 'collector', world: 'An industrial world, wired from coast to coast' },
  amidonia: { kind: 'terra', size: 2.1, colors: ['#0a0720', '#2b2257', '#564887', '#8d7a9c', '#e9dcc8'], light: '#ffcf86', night: 2.4, always: .34, air: '#a99ae6', haze: 1.15, airStrength: 0.71, sea: .47, relief: .075, clouds: [0.1, 0, 0.62], cloudTint: '#d9cdf2', tilt: -.3, turn: 1.4, phase: 74, variant: 'VEINS', companion: 'fragments', world: 'A world under mist, circled by its elements' },
  'red-queen': { kind: 'arid', size: 1.75, colors: ['#2a0b08', '#6a2116', '#a3452a', '#cf8459', '#f1ddd0'], light: '#ff6a4a', night: 0, always: 0, air: '#ff8a6a', haze: .55, airStrength: 0.41, sea: 0, relief: .1, clouds: [0, 0.55, 0], cloudTint: '#f3c4a6', tilt: .44, turn: .2, phase: 62, companion: 'chase', world: 'A red world and two moons that never stop racing' },
  'plot-twist': { kind: 'gas', size: 1.95, colors: ['#052a2c', '#0f5a58', '#3f9a90', '#a8d6c4', '#f2efdc'], light: '#000000', night: 0, always: 0, air: '#6fe0d4', haze: .75, airStrength: 0.54, sea: 0, relief: .02, clouds: [0, 0.2, 0], cloudTint: '#eafff8', tilt: 1.05, turn: 0, phase: 70, aurora: .2, ring: { inner: 1.45, outer: 1.92, a: '#7fb8ae', b: '#f0ead2', opacity: .62, tilt: [1.0, .35] }, companion: 'none', world: 'A giant that turned over on its side' },
  'escape-room': { kind: 'ice', size: 1.6, colors: ['#06222f', '#2f6a80', '#8fb9c6', '#a08a74', '#eef6f8'], light: '#5fe6ff', night: 2.6, always: .55, air: '#9adfff', haze: .3, airStrength: 0.31, sea: 0, relief: .06, clouds: [0, 0, 0], cloudTint: '#ffffff', tilt: .15, turn: 2.2, phase: 88, aurora: .34, companion: 'buoys', world: 'A sealed shell of ice, with something alive below' },
  orqo: { kind: 'arid', size: 1.7, colors: ['#0d2529', '#2c5f5c', '#a4603a', '#dd9f6c', '#fbeedd'], light: '#ffb078', night: 1.6, always: 0, air: '#ffc79a', haze: .5, airStrength: 0.37, sea: 0, relief: .08, clouds: [0.15, 0.35, 0], cloudTint: '#fff0de', tilt: .1, turn: 1.1, phase: 66, companion: 'twin', world: 'Two worlds, and what forms between them' },
  'intent-firewall': { kind: 'terra', size: 1.7, colors: ['#04120f', '#24392a', '#5d7448', '#9aa27c', '#eef2e4'], light: '#c9ffb0', night: 1.6, always: 0, air: '#b3d9b0', haze: .8, airStrength: 0.58, sea: .44, relief: .07, clouds: [0.92, 0, 0], cloudTint: '#f6fff0', tilt: .28, turn: .9, phase: 84, aurora: .2, companion: 'halo', world: 'A quiet world inside a selective shield' },
  handshake: { kind: 'gas', size: 1.8, colors: ['#3b2330', '#8b5461', '#cf998d', '#efd2c1', '#fdf4ec'], light: '#000000', night: 0, always: 0, air: '#f2c4c4', haze: .7, airStrength: 0.51, sea: 0, relief: .015, clouds: [0, 0.15, 0], cloudTint: '#ffffff', tilt: .22, turn: 0, phase: 72, companion: 'pair', world: 'Two rings that hold each other' },
  steward: { kind: 'gas', size: 2.1, colors: ['#24405f', '#5b7c9e', '#a5bccd', '#dfe3df', '#fbf6ea'], light: '#000000', night: 0, always: 0, air: '#a9cdf5', haze: .65, airStrength: 0.51, sea: 0, relief: .015, clouds: [0, 0.12, 0], cloudTint: '#ffffff', tilt: .42, turn: 0, phase: 68, aurora: .22, ring: { inner: 1.35, outer: 2.2, a: '#8a97a5', b: '#f1ece0', opacity: .92, tilt: [.42, .1] }, companion: 'moons', world: 'A giant that keeps every path in balance' },
  'notebook-from-the-valley': { kind: 'arid', size: 1.7, colors: ['#101d33', '#34475f', '#b8aa8b', '#e6d9ba', '#fdf8ea'], light: '#ffd58a', night: 3, always: .1, air: '#ffe2ae', haze: .6, airStrength: 0.41, sea: 0, relief: .07, clouds: [0.35, 0.3, 0], cloudTint: '#fffaf0', tilt: -.2, turn: 2.8, phase: 64, ring: { inner: 1.5, outer: 1.68, a: '#d8c69c', b: '#fff6dc', opacity: .5, tilt: [.24, -.3], grain: .6 }, variant: 'SCRIPT', companion: 'archive', world: 'A world of ink and paper, its ideas joined by light' },
  'wines-horizon': { kind: 'terra', size: 1.95, colors: ['#06202a', '#39461f', '#84803a', '#a9733c', '#f0e2c6'], light: '#ffcf8a', night: 1.8, always: 0, air: '#ffc58a', haze: .55, airStrength: 0.58, sea: .43, relief: .085, clouds: [0.42, 0, 0], cloudTint: '#fff2df', tilt: .3, turn: 1.9, phase: 78, variant: 'VINES', companion: 'moons', world: 'Terraced hills in the last light of day' },
  forge: { kind: 'grid', size: 1.9, colors: ['#0b0a0c', '#8e1216', '#b98534', '#878b93', '#e9e4da'], light: '#ff9a45', night: 2.2, always: .22, air: '#ffb489', haze: .28, airStrength: 0.34, sea: 0, relief: .05, clouds: [0, 0, 0], cloudTint: '#ffffff', tilt: .26, turn: .8, phase: 64, variant: 'PLATES', companion: 'armour', world: 'A world plated in red, gold and titanium, still being assembled' },
};

const hash = (text: string) => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const mix = (a: string, b: string, t: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
/** New projects get a full planet derived from their slug and accent until someone designs one. */
export function identityOf(project: Pick<Project, 'slug' | 'accent' | 'category'>): Identity {
  const known = authored[project.slug]; if (known) return known;
  const h = hash(project.slug), accent = /^#[0-9a-f]{6}$/i.test(project.accent) ? project.accent : '#a8c0d8', kind = (['terra', 'arid', 'gas', 'ice'] as const)[h % 4];
  return { kind, size: 1.5 + (h % 40) / 100, colors: [mix(accent, '#04060c', .88), mix(accent, '#10141c', .7), mix(accent, '#5b6068', .45), mix(accent, '#c9c4ba', .5), '#f2f1ec'], light: accent, night: kind === 'gas' ? 0 : 1.6, always: 0, air: mix(accent, '#ffffff', .25), haze: .7, airStrength: 0.51, sea: .44, relief: kind === 'gas' ? .015 : .07, clouds: [0.6, 0.2, 0], cloudTint: '#ffffff', tilt: (h % 90) / 100 - .4, turn: h % 6, phase: 62 + h % 30, companion: h % 3 ? 'none' : 'moons', world: project.category };
}
export const seedOf = (slug: string) => (hash(slug) % 1000) / 31;
