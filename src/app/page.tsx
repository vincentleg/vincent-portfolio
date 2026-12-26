import type { Metadata } from 'next';
import { Atlas } from '@/components/atlas';
import { Introduction, Journey } from '@/components/universe-sections';
import { projectDestination, projects, siteOrigin } from '@/lib/projects';
import { identityOf } from '@/universe/identities';
import { Stage } from '@/universe/stage';
import { stillOf } from '@/universe/stills';
export const metadata: Metadata = { alternates: { canonical: '/' }, openGraph: { url: '/', images: ['/opengraph-image'] } };
const person = { '@context': 'https://schema.org', '@type': 'Person', name: 'Vincent Leguide', url: siteOrigin, sameAs: ['https://github.com/vincentleg', 'https://www.linkedin.com/in/vincent-leguide-640b29194/', 'https://notebookfromthevalley.com'], jobTitle: 'AI builder, business developer and writer', nationality: 'French', homeLocation: 'San Francisco Bay Area', worksFor: { '@type': 'Organization', name: 'INFODIP' } };
export default function Home() {
  const stage = projects.map(p => ({ slug: p.slug, number: p.number, name: p.name, hook: p.hook, category: p.category, status: p.status, accent: p.accent, world: identityOf(p).world, still: stillOf(p.slug), destination: projectDestination(p) }));
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }}/>
    <Stage projects={stage}><h1>Vincent<span> Leguide</span></h1><p className="threshold-line">I build AI products, connect people and ideas, and write from inside Silicon Valley.</p></Stage>
    <div className="after-stage"><Introduction/><Atlas/><Journey/></div></>;
}
