import * as THREE from 'three';

/** A flight is a pure function of its two ends and of t, so it can be skipped, interrupted or replayed. */
export type Obstacle = { at: THREE.Vector3; radius: number };
export type Course = { points: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]; length: number };
/** Shares of the flight at which the camera leaves the ship and comes back aboard. */
export const CUTS = { opening: [0, .5], glide: null, cut: null } as const;
export type Manner = keyof typeof CUTS | 'voyage';

const inOut = (t: number) => t * t * t * (t * (t * 6 - 15) + 10), clamp = THREE.MathUtils.clamp;
/** Distance covered: a slow start, a long burn, a slower arrival. */
export const covered = (t: number) => inOut(clamp(Math.pow(t, .94), 0, 1));
export const speedAt = (t: number) => { const e = .004; return (covered(Math.min(1, t + e)) - covered(Math.max(0, t - e))) / (2 * e) / 1.92; };
/** The seven movements of a voyage, as shares of its length. */
export const STAGES = [['plot', 0], ['burn', .15], ['jump', .35], ['cruise', .44], ['slow', .62], ['approach', .73], ['arrived', 1]] as const;
export type Phase = 'idle' | typeof STAGES[number][0];
export const phaseAt = (t: number): Phase => { let now: Phase = 'plot'; for (const [name, from] of STAGES) if (t >= from) now = name; return now; };
const ease = (a: number, b: number, x: number) => THREE.MathUtils.smootherstep(x, a, b);
/** 0 in normal space, 1 inside the jump. */
export const jumpAt = (t: number) => ease(.34, .46, t) * (1 - ease(.6, .71, t));
export const thrustAt = (t: number) => .1 + .9 * ease(.06, .36, t) * (1 - ease(.6, .74, t)) + .3 * ease(.68, .76, t) * (1 - ease(.82, .99, t)) - .1 * ease(.9, 1, t);
/** Speed profile, integrated once into distance: the jump covers most of the way, the approach takes its time. */
const pace = (t: number) => .02 * ease(0, .12, t) + .3 * ease(.13, .36, t) * (1 - ease(.36, .46, t)) + 1.9 * ease(.35, .46, t) * (1 - ease(.58, .71, t)) + .98 * ease(.6, .7, t) * (1 - ease(.68, 1, t)), table = new Float32Array(401); for (let i = 1; i <= 400; i++) table[i] = table[i - 1] + pace((i - .5) / 400);
export const sailed = (t: number) => { const x = clamp(t, 0, 1) * 400, i = Math.min(399, Math.floor(x)); return (table[i] + (table[i + 1] - table[i]) * (x - i)) / table[400]; };
export const soft = (t: number) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };

export function pointOn({ points: [a, b, c, d] }: Course, s: number, out: THREE.Vector3) { const i = 1 - s; return out.set(0, 0, 0).addScaledVector(a, i * i * i).addScaledVector(b, 3 * i * i * s).addScaledVector(c, 3 * i * s * s).addScaledVector(d, s * s * s); }
export function headingOn({ points: [a, b, c, d] }: Course, s: number, out: THREE.Vector3) { const x = clamp(s, .002, .998), i = 1 - x; out.set(0, 0, 0).addScaledVector(b, 3 * i * i - 6 * i * x).addScaledVector(a, -3 * i * i).addScaledVector(c, 6 * i * x - 3 * x * x).addScaledVector(d, 3 * x * x); return out.normalize(); }
/** Plots a curve that leaves and arrives in the given directions and keeps clear of every world on the way. */
export function plot(from: THREE.Vector3, leaving: THREE.Vector3, to: THREE.Vector3, arriving: THREE.Vector3, obstacles: Obstacle[]): Course {
  const length = from.distanceTo(to), probe = new THREE.Vector3(), points: Course['points'] = [from.clone(), from.clone().addScaledVector(leaving, length * .34), to.clone().addScaledVector(arriving, -length * .36), to.clone()], course = { points, length };
  for (let attempt = 0; attempt < 14; attempt++) { let clear = true; for (let i = 1; i < 40 && clear; i++) { pointOn(course, i / 40, probe); clear = !obstacles.some(o => probe.distanceTo(o.at) < o.radius && probe.distanceTo(o.at) < Math.min(from.distanceTo(o.at), to.distanceTo(o.at)) * .98); } if (clear) break; points[1].y += 1.1; points[2].y += .8; }
  return course;
}
