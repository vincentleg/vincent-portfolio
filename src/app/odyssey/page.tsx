import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Words } from '@/components/type';
import { archive, decisions, facts, limits, sections, ships } from '@/lib/making';
import { graph, makingSchema } from '@/lib/schema';
const title = 'How this site was made', description = 'The Odyssey as a project: a 3D portfolio by Vincent Leguide, its procedural ship, computed galaxy, performance choices, accessibility and fallbacks.';
export const metadata: Metadata = { alternates: { canonical: '/odyssey' }, title, description, openGraph: { url: '/odyssey', title: `${title} — Vincent Leguide`, description, images: [{ url: '/opengraph-image', width: 1200, height: 630, type: 'image/jpeg', alt: 'The Odyssey, a spacecraft beside a blue world.' }] } };
/** A project page for the site itself. It is not a world of the galaxy. */
export default function Making() {
  return <article className="inner making"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: graph(makingSchema(title, description)) }}/>
    <header className="inner-hero"><p className="lore">Engineering Archive</p><h1><Words>The Odyssey, from the inside.</Words></h1><p>This portfolio is also a project. It had to be worth exploring for someone curious, and quick to read for someone in a hurry.</p></header>
    <div className="case-content">
      <section className="case-lede band" aria-label="Overview"><div><p>Most portfolios list projects. I wanted visitors to travel between them, and to understand on arrival why each one exists.</p><p>That meant building a small universe for the browser: a ship, a galaxy, a planet for every project and voyages between them. It also meant accepting that some visitors will never see any of it, because of their device, their connection or their preference, and that they should lose nothing important.</p><p>Here is how it works, what I chose, and what remains imperfect.</p></div><dl className="facts" aria-label="Project facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
      <section className="band making-ships" aria-labelledby="ships-title"><h2 id="ships-title" data-lines>Four stages of one ship</h2><ol>{ships.map(s => <li key={s.src} data-rise><Image src={s.src} alt={`${s.name}: 3D render of the Odyssey in version ${s.version.replace(', today', '')}.`} width={1200} height={675} sizes="(max-width: 760px) 92vw, 46vw"/><h3>{s.name}</h3><p className="making-version">{s.version}</p><p>{s.text}</p></li>)}</ol><p className="making-note">These pictures are renders of the site’s own 3D scene, not photographs.</p></section>
      <div className="case-body band"><nav className="case-chapters" aria-label="Sections of this page">{sections.map(s => <a key={s.id} href={`#${s.id}`}>{({ experience: 'Experience', ship: 'The ship', galaxy: 'The galaxy', performance: 'Performance', resilience: 'Resilience', access: 'Accessibility' } as Record<string, string>)[s.id]}</a>)}<a href="#choices">Key decisions</a><a href="#limits">Limits</a></nav><div className="case-narrative">
        {sections.map(s => <section key={s.id} id={s.id}><h2 data-lines>{s.title}</h2><p className="case-decision" data-rise>{s.lead}</p><ul className="features">{s.points.map(p => <li key={p.title} data-rise><h3>{p.title}</h3><p>{p.text}</p></li>)}</ul></section>)}
        <section id="choices"><h2 data-lines>Key decisions</h2><div className="choices making-choices"><dl>{decisions.map(d => <div key={d.problem} data-rise><dt>{d.problem}</dt><dd>{d.choice}</dd></div>)}</dl></div></section>
        <section id="stack"><h2 data-lines>Technology stack</h2><ul className="stack" aria-label="Technologies">{archive.map(t => <li key={t}>{t}</li>)}</ul></section>
        <section id="limits"><h2 data-lines>Limits</h2><div className="limits making-limits"><ul>{limits.map(l => <li key={l}>{l}</li>)}</ul></div><p className="act-links making-ways"><Link className="enter" href="/#galaxy"><span>Explore the galaxy</span></Link><Link className="quiet-link" href="/about">About me</Link></p></section>
      </div></div>
    </div></article>;
}
