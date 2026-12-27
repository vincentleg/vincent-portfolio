import type { Metadata } from 'next';
import { groups, projects } from '@/lib/projects';
import { storyOf } from '@/lib/stories';
import { WorkIndex } from '@/components/work-index';
export const metadata: Metadata = { alternates: { canonical: '/work' }, title: 'Projects', description: `${projects.length} projects by Vincent Leguide: the CORE venture, client websites, AI agent prototypes and an independent publication, each told as a case study.`, openGraph: { url: '/work', title: 'Projects — Vincent Leguide', images: ['/opengraph-image'] } };
const items = projects.map(p => ({ slug: p.slug, name: p.name, number: p.number, group: p.group, category: p.category, status: p.status, date: p.date, accent: p.accent, image: p.image, imageAlt: p.imageAlt, pitch: storyOf(p).pitch }));
export default function Work() {
  return <div className="inner"><header className="inner-hero"><h1>Ideas become things you can use.</h1><p>A long-term venture, websites designed for companies and creators, AI prototypes born in hackathons, and a publication about the industry behind them.</p></header><section className="band solid" aria-label="All projects"><WorkIndex projects={items} groups={groups}/></section></div>;
}
