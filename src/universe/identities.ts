import type { Project } from '@/lib/projects';

export type Form = 'earth' | 'energy' | 'myth' | 'helix' | 'twist' | 'cage' | 'binary' | 'shield' | 'link' | 'orbits' | 'pages' | 'terroir' | 'planet';
export type Identity = {
  form: Form; size: number;
  /** low, mid and high terrain, emitted light, atmosphere rim */
  palette: [string, string, string, string, string];
  /** One line describing the world, shown with the destination. */
  world: string;
};

// Presentation only. Facts about each project stay in src/lib/projects.ts.
const authored: Record<string, Identity> = {
  core: { form: 'earth', size: 2.5, palette: ['#04101f', '#0f3b52', '#49c4e8', '#ffd9a0', '#58c8ff'], world: 'A digital Earth, its cities in conversation' },
  'responsive-utility': { form: 'energy', size: 1.75, palette: ['#050b0d', '#10231f', '#3c8d78', '#7dffd2', '#6fe0bf'], world: 'An energy station on an inhabited ring' },
  amidonia: { form: 'myth', size: 1.8, palette: ['#120b2a', '#3a2c6e', '#7fb8c9', '#ffd58a', '#a98bff'], world: 'A world under mist, circled by its elements' },
  'red-queen': { form: 'helix', size: 1.5, palette: ['#1a0408', '#5c1020', '#b52d43', '#ff5a6e', '#ff5670'], world: 'A helix that keeps rewriting itself' },
  'plot-twist': { form: 'twist', size: 1.5, palette: ['#04100f', '#0f3c38', '#2f9c8f', '#6ff5e2', '#3fd0c0'], world: 'One surface that turns out to have a single side' },
  'escape-room': { form: 'cage', size: 1.45, palette: ['#050a12', '#12304a', '#3d86ad', '#a6efff', '#8de9ff'], world: 'Containment around something alive' },
  orqo: { form: 'binary', size: 1.5, palette: ['#1b0f09', '#6b3a22', '#c98c62', '#ffc79a', '#ffb98c'], world: 'Two bodies, and what forms between them' },
  'intent-firewall': { form: 'shield', size: 1.5, palette: ['#0a0f09', '#26361f', '#6e8a58', '#d3f5b8', '#b4dd9c'], world: 'A quiet world behind a selective shield' },
  handshake: { form: 'link', size: 1.4, palette: ['#120e1a', '#413658', '#9a87b8', '#e5d2ff', '#c9b8de'], world: 'Two rings that hold each other' },
  steward: { form: 'orbits', size: 1.65, palette: ['#0c1a30', '#2f5684', '#a9c8ea', '#cfe6ff', '#86aee0'], world: 'A giant that keeps every path in balance' },
  'notebook-from-the-valley': { form: 'pages', size: 1.5, palette: ['#2a2216', '#8a7a58', '#efe3c4', '#ffdf9a', '#e6cf9a'], world: 'A planet written page by page' },
  'wines-horizon': { form: 'terroir', size: 1.75, palette: ['#0b1c24', '#4a5524', '#b98a3d', '#ffcf8a', '#ffb765'], world: 'Terraces in the last light of day' },
};

const hash = (text: string) => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
/** New projects get a planet derived from their slug and accent until someone designs one. */
export function identityOf(project: Pick<Project, 'slug' | 'accent' | 'category'>): Identity {
  return authored[project.slug] ?? { form: 'planet', size: 1.2 + (hash(project.slug) % 40) / 100, palette: ['#0a0d14', '#3b4351', project.accent, project.accent, project.accent], world: project.category };
}
export const seedOf = (slug: string) => (hash(slug) % 1000) / 31;
