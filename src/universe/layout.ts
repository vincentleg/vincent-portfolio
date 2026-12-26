// Where destinations sit in the galaxy. Pure functions of the project count, so the galaxy scales with the data.
export type Vec3 = [number, number, number];
const GOLDEN = 2.399963;

/** Wide screens get a broad disk; portrait screens a deep one, so worlds spread along the longer side. */
export function destinationPosition(index: number, count: number, portrait: boolean): Vec3 {
  const spread = Math.max(1, Math.sqrt(count / 12));
  const t = count > 1 ? index / (count - 1) : 0;
  const radius = (9.5 + 15.5 * Math.sqrt(t)) * spread;
  const angle = 1.02 + index * GOLDEN;
  const y = Math.sin(index * 1.73 + .4) * 1.7;
  return portrait
    ? [Math.cos(angle) * radius * .52, y, Math.sin(angle) * radius * 1.26]
    : [Math.cos(angle) * radius * 1.16, y, Math.sin(angle) * radius * .92];
}
export const galaxyExtent = (count: number) => 25 * Math.max(1, Math.sqrt(count / 12));
