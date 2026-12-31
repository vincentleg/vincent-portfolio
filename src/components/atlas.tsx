import Link from 'next/link';
import type { CSSProperties } from 'react';
import { projectDestination, projects } from '@/lib/projects';
import { storyOf } from '@/lib/stories';
import { Out } from './out';
import { WorldStill } from './world-still';

/** Every project, readable in seconds, with no 3D involved. */
export function Atlas() {
  return <section id="work" className="atlas band" aria-labelledby="atlas-title">
    <div className="band-head"><div><p className="lore">Stellar Atlas</p><h2 id="atlas-title" data-lines>{projects.length} projects, {projects.length} worlds</h2></div><p>Every destination of the Odyssey, without the flight. A venture, client websites, AI prototypes and an independent publication. Each page explains why the project exists, what I did and where it stands today.</p></div>
    <ol className="atlas-list">{projects.map(p => { const destination = projectDestination(p); return <li key={p.slug} data-rise style={{ '--project-accent': p.accent } as CSSProperties} className={p.flagship ? 'is-flagship' : undefined}>
      <WorldStill slug={p.slug} sizes={p.flagship ? '(max-width: 760px) 70vw, 420px' : '(max-width: 760px) 104px, 190px'}/>
      <div className="atlas-copy">{p.flagship && <p className="atlas-flag">Flagship project</p>}<h3><Link href={`/work/${p.slug}`}>{p.name}</Link></h3><p className="atlas-hook">{storyOf(p).pitch}</p><p className="atlas-meta">{p.category}<span>{p.status}</span></p></div>
      {destination && <Out className="quiet-link atlas-live" href={destination.href} label={`of ${p.name}`}>{destination.label === 'View project' ? 'Live site' : 'GitHub'}</Out>}
    </li>; })}</ol>
    <Link className="enter" href="/work"><span>Compare all {projects.length} projects</span></Link>
  </section>;
}
