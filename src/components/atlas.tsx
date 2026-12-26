import Link from 'next/link';
import type { CSSProperties } from 'react';
import { projectDestination, projects } from '@/lib/projects';
import { WorldStill } from './world-still';

/** Every project, readable in seconds, with no 3D involved. */
export function Atlas() {
  return <section id="work" className="atlas band" aria-labelledby="atlas-title">
    <div className="band-head"><h2 id="atlas-title">Selected work</h2><p>AI products, agent prototypes and independent writing — each documented with what is live, prototyped, or planned.</p></div>
    <ol className="atlas-list">{projects.map(p => { const destination = projectDestination(p); return <li key={p.slug} style={{ '--project-accent': p.accent } as CSSProperties} className={p.flagship ? 'is-flagship' : undefined}>
      <WorldStill slug={p.slug} sizes={p.flagship ? '(max-width: 760px) 70vw, 420px' : '(max-width: 760px) 104px, 190px'}/>
      <div className="atlas-copy">{p.flagship && <p className="atlas-flag">Flagship project</p>}<h3><Link href={`/work/${p.slug}`}>{p.name}</Link></h3><p className="atlas-hook">{p.hook}</p><p className="atlas-meta">{p.category}<span>{p.status}</span></p></div>
      {destination && <a className="quiet-link atlas-live" href={destination.href} target="_blank" rel="noopener noreferrer" aria-label={`${p.name}: ${destination.label} (opens in a new tab)`}>{destination.label}<span aria-hidden="true"> ↗</span></a>}
    </li>; })}</ol>
    <Link className="enter" href="/work"><span>Compare all {projects.length} projects</span></Link>
  </section>;
}
