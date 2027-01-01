import { Words } from '@/components/type';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Out } from '@/components/out';
import { PrintButton } from '@/components/print-button';
import { blueprintOf } from '@/lib/blueprints';
import { expertise } from '@/lib/expertise';
import { chapters, directory, fields, journey, recognition, strands } from '@/lib/profile';
import { projects } from '@/lib/projects';
import { graph, profileSchema } from '@/lib/schema';
const title = 'Two-minute profile', description = 'Vincent Leguide at a glance: AI infrastructure, sustainable computing and US business development, founder of CORE, CES and Globee innovation judge, Climatebase Fellow.';
export const metadata: Metadata = { alternates: { canonical: '/profile' }, robots: { index: false, follow: true }, title, description, openGraph: { url: '/profile', title: `${title} — Vincent Leguide`, description } };
const chosen = ['core', 'orqo', 'red-queen', 'amidonia', 'wines-horizon'], selected = chosen.flatMap(slug => projects.find(p => p.slug === slug) ?? []);
/** The two-minute reading, for people who came with a question rather than for a voyage. */
export default function Profile() {
  return <div className="inner brief"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: graph(profileSchema('/profile', title)) }}/>
    <header className="brief-head band"><h1><Words>Vincent Leguide</Words></h1><p className="about-fields">{fields}</p><p className="brief-line">French entrepreneur and technology professional. Nearly five years in sustainable computing, then a business development assignment in San Francisco. Today, founder of CORE and writer of Notebook from the Valley. Innovation judge for the CES Innovation Awards® 2027 and the Globee® Awards 2026.</p><p className="brief-ways"><Out className="enter" href="https://www.linkedin.com/in/vincent-leguide-640b29194/">Contact on LinkedIn</Out><PrintButton/><Link className="quiet-link" href="/about">Read the full story</Link></p></header>
    <div className="brief-body solid">
      <section aria-labelledby="brief-areas"><h2 id="brief-areas">Three areas of work</h2><ul className="brief-rows">{strands.map(s => <li key={s.title}><h3>{s.title}</h3><p>{s.text}</p></li>)}</ul></section>
      <section aria-labelledby="brief-experience"><h2 id="brief-experience">Experience</h2><ol className="brief-rows">{[...chapters].reverse().map(c => <li key={c.id}><div><h3>{c.role}</h3><p className="brief-when">{c.when}{c.current && <span className="brief-now">Current</span>}</p></div><p>{c.lead} <Link href={`/about#${c.id}`}>More<span className="sr-only"> about {c.role}</span></Link></p></li>)}</ol></section>
      <section aria-labelledby="brief-expertise"><h2 id="brief-expertise">Expertise, and where it comes from</h2><ul className="brief-rows">{expertise.map(e => <li key={e.name}><h3>{e.name}</h3><p>{e.proof} <Link href={e.href}>{e.label}</Link></p></li>)}</ul></section>
      <section aria-labelledby="brief-projects"><h2 id="brief-projects">Selected projects</h2><ul className="brief-rows">{selected.map(p => <li key={p.slug}><div><h3><Link href={`/work/${p.slug}`}>{p.name}</Link></h3><p className="brief-when">{p.date.slice(0, 4)}, {p.status.toLowerCase()}</p></div><p>{blueprintOf(p.slug)?.goal ?? p.hook}</p></li>)}</ul><Link className="quiet-link" href="/work">See all {projects.length} projects</Link></section>
      <section aria-labelledby="brief-recognition"><h2 id="brief-recognition">Judging, fellowship and education</h2><ul className="brief-rows">{recognition.map(r => <li key={r.name}><div><h3>{r.name}</h3><p className="brief-when">{r.role}, {r.year}</p></div><p>{r.text} {r.href && <Out className="brief-out" href={r.href}>{r.link}</Out>}</p></li>)}<li><div><h3>{directory.name}</h3><p className="brief-when">{directory.role}, {directory.year.toLowerCase()}</p></div><p>{directory.text} {directory.href && <Out className="brief-out" href={directory.href}>{directory.link}</Out>}</p></li><li><div><h3>MBA Expert Marketing et Chef de Projet</h3><p className="brief-when">MyDigitalSchool, February 2025</p></div><p>{journey.find(m => m.when === 'February 2025')!.text}</p></li></ul></section>
    </div></div>;
}
