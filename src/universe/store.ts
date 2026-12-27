import { useSyncExternalStore } from 'react';
import type { Phase } from './voyage';

export type Tier = 'cinematic' | 'balanced' | 'lite';
/** Where the visitor watches from. "cinematic" lets the ship choose. The voyage itself never depends on it. */
export type View = 'cinematic' | 'bridge' | 'deck' | 'chase' | 'exterior';
/** What the visitor asked for. "auto" lets the engine measure and decide; "off" never starts WebGL. */
export type QualityChoice = 'auto' | Tier | 'off';
export type Status = 'idle' | 'loading' | 'ready' | 'failed' | 'off';
/** Every camera position derives from the URL, so history, reloads and deep links always agree with the scene. */
export type Place =
  | { kind: 'threshold' }
  | { kind: 'galaxy' }
  | { kind: 'focus'; slug: string }
  | { kind: 'world'; slug: string }
  | { kind: 'ambient' };

export type UniverseState = {
  place: Place; status: Status; flying: boolean; hover: string | null;
  choice: QualityChoice; tier: Tier; still: boolean;
  /** Set when the device could not keep up and the scene was reduced to still frames. */
  settled: boolean;
  /** The last world visited, so the galaxy can be picked up where it was left. */
  last: string | null;
  view: View;
  /** The movement of the current voyage, and the world it leads to. */
  phase: Phase; bound: string | null;
  sound: boolean;
  /** False until the address has been read in the browser; the server cannot see the part after #. */
  located: boolean;
};

let state: UniverseState = { place: { kind: 'ambient' }, status: 'idle', flying: false, hover: null, choice: 'auto', tier: 'balanced', still: false, settled: false, last: null, view: 'cinematic', phase: 'idle', bound: null, sound: false, located: false };
const initial = state;
const listeners = new Set<() => void>();

export const getUniverse = () => state;
export function setUniverse(patch: Partial<UniverseState>) {
  if ((Object.keys(patch) as (keyof UniverseState)[]).every(key => Object.is(state[key], patch[key]))) return;
  state = { ...state, ...patch };
  listeners.forEach(listener => listener());
}
export function subscribeUniverse(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function useUniverse<T>(select: (s: UniverseState) => T): T {
  return useSyncExternalStore(subscribeUniverse, () => select(state), () => select(initial));
}

export const placeKey = (place: Place) => 'slug' in place ? `${place.kind}:${place.slug}` : place.kind;
export function placeFromLocation(pathname: string, hash: string, slugs: readonly string[], previous?: Place): Place {
  const world = pathname.match(/^\/work\/([^/]+)\/?$/)?.[1];
  if (world) return slugs.includes(world) ? { kind: 'world', slug: world } : { kind: 'ambient' };
  if (pathname !== '/') return { kind: 'ambient' };
  const slug = hash.match(/^#project-(.+)$/)?.[1];
  if (slug && slugs.includes(slug)) return { kind: 'focus', slug };
  if (hash === '#galaxy') return { kind: 'galaxy' };
  // Anchors further down the page (#work, #journey…) leave the camera where it was.
  if (hash.length > 1 && previous && (previous.kind === 'galaxy' || previous.kind === 'focus')) return { kind: 'galaxy' };
  return { kind: 'threshold' };
}

/** Changes the URL without a page load, then lets every listener re-read it. */
export function travel(hash: string, replace = false) {
  if (location.hash === hash) return;
  history[replace ? 'replaceState' : 'pushState'](history.state, '', hash || location.pathname);
  dispatchEvent(new Event('universe:travel'));
}

/** Project names by slug, for announcements. */
export const shipNames: Record<string, string> = {};
/** Label elements are positioned by the engine every frame, outside React. */
export const labelElements = new Map<string, HTMLElement>();
/** Pointer steering from the galaxy surface to the camera. */
export const steering = { azimuth: 0, tilt: 0, pointerX: 0, pointerY: 0, touchedAt: -1e9 };
/** Projected destinations, for hit-testing without raycasting. */
export const onScreen = new Map<string, { x: number; y: number; r: number; depth: number }>();
export function destinationAt(x: number, y: number) {
  let best: string | null = null, score = Infinity;
  onScreen.forEach((spot, slug) => {
    const distance = Math.hypot(spot.x - x, spot.y - y);
    if (distance < Math.max(spot.r * 1.1, 26) && distance / Math.max(spot.r, 20) < score) { best = slug; score = distance / Math.max(spot.r, 20); }
  });
  return best;
}
/** Set by the engine; ends the current flight immediately. */
export const flightControl = { skip: () => {} };
