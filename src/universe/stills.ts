import available from './stills.json';
/** Rendered portraits of the worlds, for lists and for visitors without WebGL. New projects simply have none yet. */
export const stillOf = (slug: string) => (available as string[]).includes(slug) ? `/universe/worlds/${slug}.webp` : null;
