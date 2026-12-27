import type { Tier } from './store';

export type TierSettings = {
  maxPixelRatio: number; stars: number; dust: number; farStars: number; segments: number;
  /** Texels per cube face: distant worlds, then the world being visited. */
  map: 256; mapNear: 256 | 512 | 1024; weather: 512 | 1024; paintsPerFrame: number;
  wideTextures: boolean; detail: boolean; msaa: number; bloom: boolean; streaks: number; drift: number; rocks: number; shadow: number; lens: boolean; liveReflections: boolean; hull: number;
};
export const tiers: Record<Tier, TierSettings> = {
  cinematic: { maxPixelRatio: 2, stars: 52000, dust: 26, farStars: 9000, segments: 128, map: 256, mapNear: 1024, weather: 1024, paintsPerFrame: 2, wideTextures: true, detail: true, msaa: 4, bloom: true, streaks: 1500, drift: 1100, rocks: 780, shadow: 2048, lens: true, liveReflections: true, hull: 1 },
  balanced: { maxPixelRatio: 1.5, stars: 22000, dust: 14, farStars: 5000, segments: 96, map: 256, mapNear: 512, weather: 512, paintsPerFrame: 1, wideTextures: false, detail: true, msaa: 2, bloom: true, streaks: 700, drift: 500, rocks: 330, shadow: 1024, lens: true, liveReflections: true, hull: .7 },
  lite: { maxPixelRatio: 1, stars: 7000, dust: 0, farStars: 2200, segments: 56, map: 256, mapNear: 256, weather: 512, paintsPerFrame: 1, wideTextures: false, detail: false, msaa: 0, bloom: false, streaks: 260, drift: 160, rocks: 90, shadow: 0, lens: false, liveReflections: false, hull: .45 },
};
const lower: Record<Tier, Tier | null> = { cinematic: 'balanced', balanced: 'lite', lite: null };

/** First guess only: measured frame times correct it afterwards. */
export function guessTier(gpu: string): Tier {
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 'lite';
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData || memory <= 3 || navigator.hardwareConcurrency <= 2) return 'lite';
  if (matchMedia('(pointer: coarse)').matches || innerWidth < 820) return 'balanced';
  if (/intel|iris|uhd|mali|adreno|powervr/i.test(gpu) || memory <= 4) return 'balanced';
  return 'cinematic';
}

export type Verdict = { scale: number } | { tier: Tier } | { settle: true } | null;
/** Judges windows of real frame times. Lowers resolution first, then the tier; as a last resort asks for still frames. */
export class FrameBudget {
  private frames: number[] = []; private elapsed = 0; private slow = 0; private fast = 0; private pausedUntil = 0;
  scale = 1; lastMedian = 0; private limit = 25; private before = 0;
  constructor(public tier: Tier, private automatic: boolean) {}
  pause(now: number, ms = 1200) { this.pausedUntil = now + ms; this.frames = []; this.elapsed = 0; }
  sample(now: number, ms: number): Verdict {
    if (now < this.pausedUntil || ms > 1000) return null;
    this.frames.push(ms); this.elapsed += ms;
    if (this.elapsed < 900 || this.frames.length < 8) return null;
    const median = this.frames.sort((a, b) => a - b)[this.frames.length >> 1];
    this.lastMedian = median; this.frames = []; this.elapsed = 0;
    // Browsers may cap the display at 30 fps (iPhone Low Power Mode). If less resolution bought no time, it was a cap: undo and accept it.
    if (this.before) { const capped = median > this.before * .9 && median < 36; this.before = 0; if (capped) { this.limit = 37; this.scale = 1; this.slow = 0; this.pause(now, 500); return { scale: 1 }; } }
    this.slow = median > this.limit ? this.slow + (median > 60 ? 2 : 1) : 0;
    this.fast = median < 14 ? this.fast + 1 : 0;
    if (this.slow >= 2) {
      this.slow = 0;
      if (this.limit === 25 && this.scale === 1) this.before = median;
      if (this.scale > .7) { this.scale = median > 60 ? .7 : this.scale - .15; this.pause(now, 500); return { scale: this.scale }; }
      const next = this.automatic ? lower[this.tier] : null;
      if (next) { this.scale = 1; this.pause(now); return { tier: next }; }
      if (median > 90) return { settle: true };
    }
    // Resolution may come back once there is lasting headroom; the tier never climbs on its own.
    if (this.fast >= 8 && this.scale < 1) { this.fast = 0; this.scale = Math.min(1, this.scale + .15); this.pause(now, 500); return { scale: this.scale }; }
    return null;
  }
}
