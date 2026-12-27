import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { InfrastructureDrawing } from '@/components/infrastructure';
import { FieldNotes } from '@/components/field-notes';
import { WorldStill } from '@/components/world-still';
import { graph, profileSchema } from '@/lib/schema';
import { Fragment } from 'react';
import { ContributionList, RecognitionRows } from '@/components/recognition';
import { biography, chapters, convictions, fields, journey, positioning } from '@/lib/profile';
import portrait from '../../../public/media/vincent-portrait.png';
const description = 'Vincent Leguide’s path: sustainable data centers and immersion cooling, business development in Silicon Valley, and CORE, a venture in human-AI collective intelligence.';
export const metadata: Metadata = { alternates: { canonical: '/about' }, title: 'About: From Data Centers to Silicon Valley and CORE', description, openGraph: { url: '/about', title: 'About Vincent Leguide', description } };
export default function About() {
  return <div className="inner about"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: graph(profileSchema('/about', 'About')) }}/>
    <header className="inner-hero about-hero"><div><h1>Vincent Leguide</h1><p className="about-fields">{fields}</p><p className="about-hook">{positioning}</p><Link className="quiet-link" href="/profile">Short on time? Profile in brief</Link></div><Image src={portrait} alt="Portrait of Vincent Leguide" sizes="(max-width: 760px) 56vw, 360px" placeholder="blur" priority/></header>
    <section id="who" className="band solid who"><h2 data-lines>Who I am</h2><div>{biography.map(text => <p key={text} data-rise>{text}</p>)}</div></section>
    <section id="journey" className="band solid journey"><div className="band-head"><h2 data-lines>The journey</h2><p data-rise>From the physical infrastructure of computing to Silicon Valley, and then to a venture of my own.</p></div>
      <ol className="timeline">{journey.map(m => <li key={m.title}><p className="moment-when">{m.when}</p><div><h3>{m.title}</h3><p>{m.text}</p>{m.links && (m.links.some(l => l.href.startsWith('/work/')) ? <p className="moment-worlds">{m.links.map(l => <Link key={l.href} href={l.href}><WorldStill slug={l.href.slice(6)} sizes="110px"/><span>{l.label}</span></Link>)}</p> : <p className="moment-links">{m.links.map(l => <Link key={l.href} className="quiet-link" href={l.href}>{l.label}</Link>)}</p>)}</div></li>)}</ol></section>
    {chapters.map(c => <Fragment key={c.id}><section id={c.id} className="band solid chapter" aria-labelledby={`${c.id}-title`}>
      <header className="chapter-head"><p className="chapter-number">Chapter {c.number}</p><h2 id={`${c.id}-title`} data-lines>{c.title}</h2><p className="chapter-role">{c.role}<span>{c.when}</span></p></header>
      <div className="chapter-copy"><p className="chapter-lead" data-rise>{c.lead}</p>{c.text.map(text => <p key={text} data-rise>{text}</p>)}</div>
      {c.id === 'infrastructure' && <InfrastructureDrawing/>}
      <div className="chapter-work"><h3 data-rise>{c.areasTitle}</h3><dl data-count={c.areas.length}>{c.areas.map(a => <div key={a.title} data-rise><dt>{a.title}</dt><dd>{a.text}</dd></div>)}</dl></div>
      <div className="chapter-close"><p data-rise>{c.closing}</p>{c.links && <p className="moment-links">{c.links.map(l => <Link key={l.href} className="quiet-link" href={l.href}>{l.label}</Link>)}</p>}</div>
    </section>{c.id === 'silicon-valley' && <FieldNotes/>}</Fragment>)}
    <section id="recognition" className="band solid chapter-list"><p className="chapter-number">Chapter 04</p><div className="band-head"><h2 data-lines>Recognition &amp; contributions</h2><p data-rise>Evaluating the work of others is one of the best ways to understand where technology is going.</p></div><RecognitionRows/><ContributionList/></section>
    <section id="drive" className="band solid chapter-list"><p className="chapter-number">Chapter 05</p><div className="band-head"><h2 data-lines>What drives me</h2><p data-rise>Personal convictions, formed by the work above and open to being challenged.</p></div><ul className="convictions">{convictions.map(c => <li key={c.title} data-rise><h3>{c.title}</h3><p>{c.text}</p></li>)}</ul><Link className="enter" href="/#galaxy"><span>Explore the galaxy</span></Link></section>
  </div>;
}
