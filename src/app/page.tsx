import type { Metadata } from 'next';
import { Atlas } from '@/components/atlas';
import { SelectedWriting } from '@/components/selected-writing';
import { Letters } from '@/components/type';
import { Introduction, RecognitionBrief } from '@/components/universe-sections';
import { graph, homeSchema } from '@/lib/schema';
import { pillars, positioning } from '@/lib/profile';
import { loreOf } from '@/lib/lore';
import { projectDestination, projects } from '@/lib/projects';
import { storyOf } from '@/lib/stories';
import { identityOf } from '@/universe/identities';
import { Stage } from '@/universe/stage';
import { stillOf } from '@/universe/stills';
export const metadata: Metadata = { alternates: { canonical: '/' }, openGraph: { type: 'website', locale: 'en_US', siteName: 'Vincent Leguide', url: '/' } };
export default function Home() {
  const stage = projects.map(p => { const { pitch, brief, role, distinctive } = storyOf(p); return { slug: p.slug, number: p.number, name: p.name, pitch, brief, role, distinctive, category: p.category, status: p.status, year: p.date.slice(0, 4), stack: p.stack, image: p.image ?? null, accent: p.accent, world: identityOf(p).world, lore: loreOf(p.slug), still: stillOf(p.slug), destination: projectDestination(p) }; });
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: graph(homeSchema) }}/>
    <Stage projects={stage}><h1 aria-label="Vincent Leguide"><span className="name-word" aria-hidden="true"><Letters of={14}>Vincent</Letters></span><span className="name-word" aria-hidden="true"> <Letters from={7} of={14}>Leguide</Letters></span></h1><p className="threshold-fields">{pillars.map((p, i) => <span key={p}>{i > 0 && <i> · </i>}{p}</span>)}</p><p className="threshold-line">{positioning}</p><ul className="threshold-honours" aria-label="Recognition"><li>CES Innovation Awards 2027, Judge</li><li>Globee Awards 2026, Innovation Judge</li><li>Climatebase Fellow</li></ul></Stage>
    <div className="after-stage"><Introduction/><Atlas/><SelectedWriting/><RecognitionBrief/></div></>;
}
