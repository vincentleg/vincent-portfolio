import { Words } from '@/components/type';
import type { Metadata } from 'next';
import { groups, projects } from '@/lib/projects';
import { graph, workSchema } from '@/lib/schema';
import { storyOf } from '@/lib/stories';
import { WorkIndex } from '@/components/work-index';
const description = `${projects.length} projects by Vincent Leguide: the CORE venture, client websites, AI agent prototypes, a research laboratory and an independent publication, each told as a case study.`;
export const metadata: Metadata = { alternates: { canonical: '/work' }, title: 'Projects', description, openGraph: { url: '/work', title: 'Projects — Vincent Leguide', description, images: [{ url: '/opengraph-image', width: 1200, height: 630, type: 'image/jpeg', alt: 'Vincent Leguide — The Odyssey' }] } };
const items = projects.map(p => ({ slug: p.slug, name: p.name, number: p.number, group: p.group, category: p.category, status: p.status, date: p.date, accent: p.accent, image: p.image, imageAlt: p.imageAlt, pitch: storyOf(p).pitch }));
export default function Work() {
  return <div className="inner"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: graph(workSchema(projects, description)) }}/><header className="inner-hero"><h1><Words>Ideas become things you can use.</Words></h1><p>A long-term venture, websites designed for companies and creators, a laboratory for exoskeleton research, AI prototypes born in hackathons, and a publication about the industry behind them.</p></header><section className="band solid" aria-label="All projects"><WorkIndex projects={items} groups={groups}/></section></div>;
}
