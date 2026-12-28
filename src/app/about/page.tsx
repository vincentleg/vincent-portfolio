import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import './about.css';
import { BayMap, CoolingLoop, GoldenGate } from '@/components/about/drawings';
import { Meridian } from '@/components/about/meridian';
import { Strata } from '@/components/about/strata';
import { FieldNotes } from '@/components/field-notes';
import { Out } from '@/components/out';
import { ContributionList } from '@/components/recognition';
import { Letters } from '@/components/type';
import { WorldStill } from '@/components/world-still';
import { expertise } from '@/lib/expertise';
import { biography, chapters, convictions, fields, journey, positioning, recognition, type Chapter } from '@/lib/profile';
import { projects } from '@/lib/projects';
import { graph, profileSchema } from '@/lib/schema';
import cutout from '../../../public/media/vincent-cutout.webp';
import portrait from '../../../public/media/vincent-portrait.png';
const description = 'Vincent Leguide’s path: sustainable data centers and immersion cooling, business development in Silicon Valley, and CORE, a venture in human-AI collective intelligence.';
export const metadata: Metadata = { alternates: { canonical: '/about' }, title: 'About: From Data Centers to Silicon Valley and CORE', description, openGraph: { url: '/about', title: 'About Vincent Leguide', description } };
const [infrastructure, valley, vision] = chapters, core = projects.find(p => p.slug === 'core');
const Opening = ({ c, lines = '' }: { c: Chapter; lines?: string }) => <header className="act-head"><p className="act-number">Chapter {c.number}</p><h2 id={`${c.id}-title`} data-lines={lines}>{c.title}</h2><p className="act-role">{c.role}<span>{c.when}</span></p></header>;
const Areas = ({ c }: { c: Chapter }) => <div className="act-areas"><h3 data-rise>{c.areasTitle}</h3><dl>{c.areas.map(a => <div key={a.title} data-rise><dt>{a.title}</dt><dd>{a.text}</dd></div>)}</dl></div>;
const Copy = ({ c }: { c: Chapter }) => <div className="act-copy"><p className="act-lead" data-rise>{c.lead}</p>{c.text.map(text => <p key={text} data-rise>{text}</p>)}</div>;
export default function About() {
  return <div className="bio"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: graph(profileSchema('/about', 'About')) }}/>
    <header className="cover">
      <h1 aria-label="Vincent Leguide"><span className="cover-first" aria-hidden="true"><Letters of={14}>Vincent</Letters></span> <span className="cover-last" aria-hidden="true"><Letters from={7} of={14}>Leguide</Letters></span></h1>
      <div className="cover-figure"><Image src={cutout} alt="Portrait of Vincent Leguide" sizes="(max-width: 760px) 120vw, 60vw" priority/></div>
      <div className="cover-foot"><div><p className="cover-fields">{fields}</p><p className="cover-hook">{positioning}</p></div><Link className="quiet-link" href="/profile">Short on time? Profile in brief</Link></div>
    </header>
    <section id="who" className="prologue" aria-labelledby="who-title"><h2 id="who-title" data-scrub>From the infrastructure behind intelligence to building a vision of my own.</h2><div className="prologue-copy">{biography.map(text => <p key={text} data-rise>{text}</p>)}</div></section>
    <section id="journey" className="course" aria-labelledby="journey-title"><header><h2 id="journey-title" data-lines>The journey</h2><p data-rise>From the physical infrastructure of computing to Silicon Valley, and then to a venture of my own.</p></header><Meridian moments={journey}/></section>
    <section id={infrastructure.id} className="act act-fluid" aria-labelledby={`${infrastructure.id}-title`}><Opening c={infrastructure}/><CoolingLoop/><Copy c={infrastructure}/><Areas c={infrastructure}/><p className="act-close" data-scrub>{infrastructure.closing}</p></section>
    <section id={valley.id} className="act act-fog" aria-labelledby={`${valley.id}-title`}><div className="dawn"><Opening c={valley} lines="drift"/><GoldenGate/></div><Copy c={valley}/><div className="bay-side"><BayMap/></div><Areas c={valley}/><p className="act-close" data-scrub>{valley.closing}</p></section>
    <FieldNotes/>
    <div className="nightfall" aria-hidden="true"/>
    <section id={vision.id} className="act act-core" aria-labelledby={`${vision.id}-title`}><div className="core-world"><WorldStill slug="core" sizes="(max-width: 760px) 130vw, 900px"/></div><Opening c={vision} lines="depth"/><Copy c={vision}/>
      {core?.image && <figure className="core-screen" data-tilt><Image src={core.image} alt={core.imageAlt ?? ''} width={1600} height={1000} sizes="(max-width: 760px) 100vw, 1200px"/><figcaption>{core.caption}</figcaption></figure>}
      <Areas c={vision}/><div className="act-close"><p data-scrub>{vision.closing}</p><p className="act-links">{vision.links?.map((l, i) => <Link key={l.href} className={i ? 'quiet-link' : 'enter'} href={l.href}><span>{l.label}</span></Link>)}</p></div></section>
    <section id="expertise" className="ground" aria-labelledby="expertise-title"><header><h2 id="expertise-title" data-lines>What I know, layer by layer</h2><p data-rise>From the machines at the bottom to the products at the top. Each layer leads to the work behind it.</p></header><Strata skills={expertise}/></section>
    <section id="recognition" className="honour-hall" aria-labelledby="recognition-title"><header><p className="act-number">Chapter 04</p><h2 id="recognition-title" data-lines>Recognition &amp; contributions</h2><p data-rise>Evaluating the work of others is one of the best ways to understand where technology is going.</p></header>
      <ol className="plates">{recognition.map(r => <li key={r.name} data-rise><p className="plate-year">{r.year}</p><h3>{r.name}</h3><p className="plate-role">{r.role}</p><p>{r.text}</p>{r.href && <Out href={r.href}>{r.link}</Out>}</li>)}</ol><ContributionList/></section>
    <section id="drive" className="creed" aria-labelledby="drive-title"><div className="creed-portrait" data-unveil><Image src={portrait} alt="" sizes="(max-width: 1000px) 100vw, 42vw"/></div>
      <div className="creed-text"><p className="act-number">Chapter 05</p><h2 id="drive-title" data-lines>What drives me</h2><p data-rise>Personal convictions, formed by the work above and open to being challenged.</p><ol>{convictions.map(c => <li key={c.title} data-rise><h3>{c.title}</h3><p>{c.text}</p></li>)}</ol><Link className="enter" href="/#galaxy"><span>Explore the galaxy</span></Link></div></section>
  </div>;
}
