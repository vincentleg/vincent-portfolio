// Where destinations sit in the galaxy. Pure functions of the project count, so the galaxy scales with the data.
export type Vec3 = [number, number, number];
const GOLDEN = 2.399963;
/** Where the spiral starts, for counts settled by eye: [wide, portrait]. Any other count finds its own start below, so adding a project needs no manual placement. */
const START: Record<number, [number, number]> = { 11: [.26, 6.16] };
const found = new Map<string, number>();
/** Tries a full turn of starting angles and keeps the one that leaves the most room between the two closest worlds, as the galaxy camera sees them. */
function startOf(count: number, portrait: boolean) {
  const settled = START[count]?.[portrait ? 1 : 0], key = `${count}${portrait}`; if (settled !== undefined) return settled; const known = found.get(key); if (known !== undefined) return known;
  const tilt = portrait ? .98 : .46, away = (portrait ? 78 : 62) * Math.max(1, Math.sqrt(count / 12)); let best = -1, start = 1.02;
  for (let turn = 0; turn < 126; turn++) {
    const seen = Array.from({ length: count }, (_, i) => { const [x, y, z] = placed(i, count, portrait, turn * .05), depth = away - y * Math.sin(tilt) - z * Math.cos(tilt); return [x / depth, (y * Math.cos(tilt) - z * Math.sin(tilt)) / depth]; }); let room = 9;
    for (let i = 0; i < count; i++) for (let j = 0; j < i; j++) room = Math.min(room, Math.hypot((seen[i][0] - seen[j][0]) * .8, seen[i][1] - seen[j][1])); if (room > best) { best = room; start = turn * .05; }
  }
  found.set(key, start); return start;
}

/** Wide screens get a broad disk; portrait screens a deep one, so worlds spread along the longer side. */
export const destinationPosition = (index: number, count: number, portrait: boolean): Vec3 => placed(index, count, portrait, startOf(count, portrait));
function placed(index: number, count: number, portrait: boolean, start: number): Vec3 {
  const spread = Math.max(1, Math.sqrt(count / 12));
  const t = count > 1 ? index / (count - 1) : 0;
  const radius = (9.5 + 15.5 * Math.sqrt(t)) * spread;
  const angle = start + index * GOLDEN;
  const y = Math.sin(index * 1.73 + .4) * 1.7;
  return portrait
    ? [Math.cos(angle) * radius * .52, y, Math.sin(angle) * radius * 1.26]
    : [Math.cos(angle) * radius * 1.16, y, Math.sin(angle) * radius * .92];
}
export const galaxyExtent = (count: number) => 25 * Math.max(1, Math.sqrt(count / 12));
