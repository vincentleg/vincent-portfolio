import type { Metadata } from 'next';
import { projects } from '@/lib/projects';
import { WorkIndex } from '@/components/work-index';
export const metadata: Metadata = { alternates: { canonical: '/work' }, title: 'Work', description: `${projects.length} projects by Vincent Leguide: AI products, agent prototypes and independent writing, each with a Verification Ledger.`, openGraph: { url: '/work', images: ['/opengraph-image'] } };
export default function Work() {
  return <div className="inner"><header className="inner-hero"><h1>Ideas become things you can use.</h1><p>AI products and agents that act with context, respect constraints and leave evidence behind — and the publication that documents the ecosystem they come from.</p></header><section className="band solid" aria-label="All projects"><WorkIndex/></section></div>;
}
