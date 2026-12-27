import type { Metadata } from 'next';
import { Atlas } from '@/components/atlas';
import { Introduction, RecognitionBrief } from '@/components/universe-sections';
import { fields, positioning } from '@/lib/profile';
import { projectDestination, projects, siteOrigin } from '@/lib/projects';
import { storyOf } from '@/lib/stories';
import { identityOf } from '@/universe/identities';
import { Stage } from '@/universe/stage';
import { stillOf } from '@/universe/stills';
export const metadata: Metadata = { alternates: { canonical: '/' }, openGraph: { url: '/', images: ['/opengraph-image'] } };
const person = { '@context': 'https://schema.org', '@type': 'Person', name: 'Vincent Leguide', url: siteOrigin, sameAs: ['https://github.com/vincentleg', 'https://www.linkedin.com/in/vincent-leguide-640b29194/', 'https://notebookfromthevalley.com'], jobTitle: 'Entrepreneur and technology professional', nationality: 'French', alumniOf: { '@type': 'EducationalOrganization', name: 'MyDigitalSchool' }, knowsAbout: ['Artificial intelligence', 'Sustainable data centers', 'Immersion cooling', 'Edge and AI infrastructure', 'Business development', 'Product marketing', 'Creative technology'] };
export default function Home() {
  const stage = projects.map(p => { const { pitch, brief, role, distinctive } = storyOf(p); return { slug: p.slug, number: p.number, name: p.name, pitch, brief, role, distinctive, category: p.category, status: p.status, accent: p.accent, world: identityOf(p).world, still: stillOf(p.slug), destination: projectDestination(p) }; });
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }}/>
    <Stage projects={stage}><h1>Vincent<span> Leguide</span></h1><p className="threshold-fields">{fields}</p><p className="threshold-line">{positioning}</p><ul className="threshold-honours" aria-label="Recognition"><li>CES Innovation Awards 2027, Judge</li><li>Globee Awards 2026, Innovation Judge</li><li>Climatebase Fellow</li></ul></Stage>
    <div className="after-stage"><Introduction/><Atlas/><RecognitionBrief/></div></>;
}
