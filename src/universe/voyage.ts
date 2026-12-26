import * as THREE from 'three';

/** A flight is a pure function of its two ends and of t, so it can be skipped, interrupted or replayed. */
export type Obstacle = { at: THREE.Vector3; radius: number };
export type Course = { points: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]; length: number };
/** Shares of the flight at which the camera leaves the ship and comes back aboard. */
export const CUTS = { voyage: [.2, .56], opening: [0, .5], glide: null, cut: null } as const;
export type Manner = keyof typeof CUTS;

const inOut = (t: number) => t * t * t * (t * (t * 6 - 15) + 10), clamp = THREE.MathUtils.clamp;
/** Distance covered: a slow start, a long burn, a slower arrival. */
export const covered = (t: number) => inOut(clamp(Math.pow(t, .94), 0, 1));
export const speedAt = (t: number) => { const e = .004; return (covered(Math.min(1, t + e)) - covered(Math.max(0, t - e))) / (2 * e) / 1.92; };
export const soft = (t: number) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };

export function pointOn({ points: [a, b, c, d] }: Course, s: number, out: THREE.Vector3) { const i = 1 - s; return out.set(0, 0, 0).addScaledVector(a, i * i * i).addScaledVector(b, 3 * i * i * s).addScaledVector(c, 3 * i * s * s).addScaledVector(d, s * s * s); }
export function headingOn({ points: [a, b, c, d] }: Course, s: number, out: THREE.Vector3) { const x = clamp(s, .002, .998), i = 1 - x; out.set(0, 0, 0).addScaledVector(b, 3 * i * i - 6 * i * x).addScaledVector(a, -3 * i * i).addScaledVector(c, 6 * i * x - 3 * x * x).addScaledVector(d, 3 * x * x); return out.normalize(); }
/** Plots a curve that leaves and arrives in the given directions and keeps clear of every world on the way. */
export function plot(from: THREE.Vector3, leaving: THREE.Vector3, to: THREE.Vector3, arriving: THREE.Vector3, obstacles: Obstacle[]): Course {
  const length = from.distanceTo(to), probe = new THREE.Vector3(), points: Course['points'] = [from.clone(), from.clone().addScaledVector(leaving, length * .34), to.clone().addScaledVector(arriving, -length * .36), to.clone()], course = { points, length };
  for (let attempt = 0; attempt < 14; attempt++) { let clear = true; for (let i = 1; i < 40 && clear; i++) { pointOn(course, i / 40, probe); clear = !obstacles.some(o => probe.distanceTo(o.at) < o.radius && probe.distanceTo(o.at) < Math.min(from.distanceTo(o.at), to.distanceTo(o.at)) * .98); } if (clear) break; points[1].y += 1.1; points[2].y += .8; }
  return course;
}
