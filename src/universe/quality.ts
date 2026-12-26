import type { Tier } from './store';

export type TierSettings = { maxPixelRatio: number; stars: number; dust: number; octaves: number; segments: number; skySize: number; msaa: number; bloom: boolean; aberration: boolean; streaks: number };
export const tiers: Record<Tier, TierSettings> = {
  cinematic: { maxPixelRatio: 2, stars: 72000, dust: 44, octaves: 6, segments: 96, skySize: 1024, msaa: 4, bloom: true, aberration: true, streaks: 620 },
  balanced: { maxPixelRatio: 1.5, stars: 30000, dust: 20, octaves: 4, segments: 64, skySize: 512, msaa: 2, bloom: true, aberration: false, streaks: 320 },
  lite: { maxPixelRatio: 1, stars: 9000, dust: 0, octaves: 3, segments: 40, skySize: 256, msaa: 0, bloom: false, aberration: false, streaks: 120 },
};
const lower: Record<Tier, Tier | null> = { cinematic: 'balanced', balanced: 'lite', lite: null };

/** First guess only: measured frame times correct it afterwards. */
export function guessTier(gpu: string): Tier {
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 'lite';
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (memory <= 3 || navigator.hardwareConcurrency <= 2) return 'lite';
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
