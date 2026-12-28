import type { Tier } from './store';

export type TierSettings = {
  maxPixelRatio: number; /** Most pixels drawn per frame, whatever the screen: a dense display must not cost four times as much. */ pixels: number; motes: number; stars: number; dust: number; farStars: number; segments: number;
  /** Texels per cube face: distant worlds, then the world being visited. */
  map: 256; mapNear: 256 | 512 | 1024; weather: 512 | 1024; paintsPerFrame: number;
  wideTextures: boolean; detail: boolean; msaa: number; bloom: boolean; streaks: number; drift: number; rocks: number; shadow: number; lens: boolean; liveReflections: boolean; hull: number;
};
export const tiers: Record<Tier, TierSettings> = {
  cinematic: { maxPixelRatio: 2, pixels: 4.4e6, motes: 520, stars: 52000, dust: 26, farStars: 9000, segments: 128, map: 256, mapNear: 1024, weather: 1024, paintsPerFrame: 2, wideTextures: true, detail: true, msaa: 4, bloom: true, streaks: 1500, drift: 1100, rocks: 780, shadow: 2048, lens: true, liveReflections: true, hull: 1 },
  balanced: { maxPixelRatio: 1.5, pixels: 2.1e6, motes: 260, stars: 22000, dust: 14, farStars: 5000, segments: 96, map: 256, mapNear: 512, weather: 512, paintsPerFrame: 1, wideTextures: false, detail: true, msaa: 2, bloom: true, streaks: 700, drift: 500, rocks: 330, shadow: 1024, lens: true, liveReflections: true, hull: .7 },
  lite: { maxPixelRatio: 1, pixels: 1.1e6, motes: 90, stars: 7000, dust: 0, farStars: 2200, segments: 56, map: 256, mapNear: 256, weather: 512, paintsPerFrame: 1, wideTextures: false, detail: false, msaa: 0, bloom: false, streaks: 260, drift: 160, rocks: 90, shadow: 0, lens: false, liveReflections: false, hull: .45 },
};
const lower: Record<Tier, Tier | null> = { cinematic: 'balanced', balanced: 'lite', lite: null };

/** Rungs within one level. Each takes away what is missed least; nothing is rebuilt, so a step is never itself a stutter. */
export const RUNGS = [{ scale: 1, msaa: 4, lens: true }, { scale: .85, msaa: 2, lens: true }, { scale: .72, msaa: 2, lens: false }, { scale: .6, msaa: 0, lens: false }] as const;

const MEASURED = 'universe-measured', WEEK = 6048e5;
type Start = { tier: Tier; rung: number };
/** What an earlier visit measured on this device beats any guess. */
export function recall(gpu: string): Start | null { try { const m = JSON.parse(localStorage.getItem(MEASURED) ?? 'null'); return m && m.gpu === gpu && m.tier in tiers && Date.now() - m.at < WEEK ? { tier: m.tier, rung: Math.min(RUNGS.length - 1, Math.max(0, m.rung | 0)) } : null; } catch { return null; } }
export function remember(gpu: string, { tier, rung }: Start) { try { localStorage.setItem(MEASURED, JSON.stringify({ gpu, tier, rung, at: Date.now() })); } catch {} }

/** First guess only: measured frame times correct it afterwards. */
export function guess(gpu: string): Start {
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return { tier: 'lite', rung: 0 };
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData || memory <= 3 || navigator.hardwareConcurrency <= 2) return { tier: 'lite', rung: 0 };
  if (matchMedia('(pointer: coarse)').matches || innerWidth < 820) return { tier: 'balanced', rung: 0 };
  if (/intel|iris|uhd|mali|adreno|powervr/i.test(gpu) || memory <= 4) return { tier: 'balanced', rung: 0 };
  // Entry-level chips draw the full scene well, a little below full resolution. Large ones start at the top.
  return { tier: 'cinematic', rung: /(pro|max|ultra)\b|rtx|radeon (rx|pro)|geforce/i.test(gpu) ? 0 : 1 };
}
export const lowerTier = (tier: Tier) => lower[tier];

export type Verdict = 'rung' | 'pace' | { tier: Tier } | { settle: true } | null;
/** Judges windows of real frame times against what this display can show. First it draws a little less, then evenly at half the rate of a fast display, then one level lower; as a last resort it asks for still frames. */
export class FrameBudget {
  private frames: number[] = []; private elapsed = 0; private slow = 0; private steady = 0; private pausedUntil = 0; private idle: number[] = []; private before = 0; private ceiling = 0; private tried = false;
  /** One picture for this many refreshes of the display. */
  stride = 1; lastMedian = 0;
  constructor(public tier: Tier, private automatic: boolean, public rung = 0, /** Milliseconds between two refreshes of this display. */ public refresh = 0) {}
  get rungs() { return RUNGS[this.rung]; }
  pause(now: number, ms = 1200) { this.pausedUntil = Math.max(this.pausedUntil, now + ms); this.frames = []; this.elapsed = 0; }
  /** Called while there is nothing to draw yet: these intervals are the display's own rhythm. */
  listen(ms: number) { if (ms > 3 && ms < 40) { this.idle.push(ms); if (this.idle.length >= 12) { const all = [...this.idle].sort((a, b) => a - b); this.refresh = all[all.length >> 2]; if (this.idle.length > 60) this.idle.shift(); } } }
  sample(now: number, ms: number): Verdict {
    if (now < this.pausedUntil || ms > 1000) return null;
    this.frames.push(ms); this.elapsed += ms; if (this.elapsed < 900 || this.frames.length < 8) return null;
    const all = this.frames.sort((a, b) => a - b), median = all[all.length >> 1], refresh = this.refresh || 16.7, target = Math.max(refresh * this.stride, 7), late = all.filter(x => x > target * 1.6).length / all.length; this.lastMedian = median; this.frames = []; this.elapsed = 0;
    // Browsers may cap the display at 30 fps (iPhone Low Power Mode). If drawing less bought no time, it was a cap: undo and accept it.
    if (this.before) { const capped = median > this.before * .92 && median > 30 && median < 36; this.before = 0; if (capped) { this.refresh = 33.3; this.rung = this.ceiling; this.slow = 0; this.pause(now, 500); return 'rung'; } }
    const missed = median > target * 1.3 || late > .22; this.slow = missed ? this.slow + (median > 45 ? 2 : 1) : 0; this.steady = missed ? 0 : this.steady + 1;
    if (this.slow >= 2) {
      this.slow = 0; if (this.tried) this.ceiling = this.rung + 1;
      // A 120 Hz display that cannot be filled looks better at an even 60 than at an uneven 80.
      if (refresh < 12 && this.stride === 1) { this.stride = Math.max(2, Math.round(16.7 / refresh)); this.pause(now, 500); return 'pace'; }
      if (this.rung < RUNGS.length - 1) { if (median > 28 && median < 36) this.before = median; this.rung = Math.min(RUNGS.length - 1, this.rung + (median > 45 ? 2 : 1)); this.pause(now, 600); return 'rung'; }
      const next = this.automatic ? lower[this.tier] : null; if (next) return { tier: next };
      if (median > 90) return { settle: true };
    }
    // Twenty calm seconds earn one attempt at the next rung up. If it does not hold, it is not tried again.
    if (this.steady >= 22 && this.rung > this.ceiling) { this.steady = 0; this.tried = true; this.rung--; this.pause(now, 600); return 'rung'; }
    return null;
  }
}
