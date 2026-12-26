import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { projects, projectBySlug } from '@/lib/projects';
import { ChartButton } from '@/components/star-chart';
import { ProjectMedia } from '@/components/media';
import { ProjectPresentation } from '@/components/project-presentation';
import { Flow } from '@/components/flow';
import { Archive, NotebookSection } from '@/components/notebook';
import { Signature } from '@/components/signature';
import { WorldStill } from '@/components/world-still';
import { identityOf } from '@/universe/identities';
export const dynamicParams = false;
export function generateStaticParams() { return projects.map(p => ({ slug: p.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const p = projectBySlug((await params).slug); if (!p) return {}; return { alternates: { canonical: `/work/${p.slug}` }, title:p.name, description:p.summary, openGraph:{url:`/work/${p.slug}`,title:`${p.name} — Vincent Leguide`,description:p.summary,images:[`/work/${p.slug}/opengraph-image`]}, twitter:{card:'summary_large_image',title:p.name,description:p.summary,images:[`/work/${p.slug}/opengraph-image`]} }; }
const defaults = { problemTitle: ['Start with what', 'actually matters.'], approachLabel: 'THE PRODUCT DECISION', approachTitle: ['Autonomy needs', 'a boundary.'], methodTitle: 'Technical approach', stackLabel: 'TECHNICAL CONTEXT', workflowTitle: 'Inside the loop.', nextTitle: ['Keep building.', 'Keep asking.'] };
export default async function CaseStudy({ params }: { params: Promise<{ slug: string }> }) {
  const project = projectBySlug((await params).slug); if (!project) notFound();
  const at = projects.indexOf(project), next = projects[(at + 1) % projects.length], previous = projects[(at - 1 + projects.length) % projects.length], c = project.copy ?? defaults, media = project.kind === 'media', label = media ? 'PUBLICATION CAPTURE / 2026' : undefined;
  const chapters = [['problem', 'The problem'], ['approach', 'The approach'], ['workflow', 'How it works'], ['verification', 'Verification'], ['next', 'What’s next']];
  return <article className={`case case-${project.kind ?? 'build'}`} style={{ '--project-accent': project.accent } as CSSProperties}>
    <header className="case-hero"><WorldStill slug={project.slug} sizes="(max-width: 860px) 90vw, 55vw" className="case-still"/><div className="case-ways"><Link className="quiet-link case-back" href="/#galaxy">Back to galaxy</Link><Link className="quiet-link case-orbit" href={`/#project-${project.slug}`}>Return to orbit</Link><ChartButton/></div>
      <div className="case-title"><p className="case-world">{identityOf(project).world}</p><h1>{project.name}</h1>{project.fullName && <p className="case-full">{project.fullName} · {project.year}</p>}<p className="case-hook">{project.hook}</p><div className="case-links">{project.links.map((l, i) => <a key={l.href} className={i ? 'quiet-link' : 'enter'} href={l.href} target="_blank" rel="noopener noreferrer"><span>{l.label}</span></a>)}</div></div></header>
    <div className="case-content">
      <section className="case-lede band"><p>{project.summary}</p><dl className="facts" aria-label="Project facts"><div><dt>Role</dt><dd>{media ? 'Founder & author' : 'Builder'}</dd></div><div><dt>Field</dt><dd>{project.category}</dd></div><div><dt>Status</dt><dd>{project.status}</dd></div><div><dt>Evidence</dt><dd><a href="#verification">{project.ledger.length} ledger entries</a></dd></div></dl></section>
      {project.image && <div className="case-stage" data-tilt><ProjectMedia src={project.image} alt={project.imageAlt ?? ''} caption={project.caption} label={label}/></div>}
      <div className="case-body band"><nav className="case-chapters" aria-label="Case study sections">{chapters.map(([id, name]) => <a key={id} href={`#${id}`}>{name}</a>)}</nav><div className="case-narrative">
        <section id="problem" data-reveal><h2>{c.problemTitle[0]}<br/>{c.problemTitle[1]}</h2><p>{project.problem}</p></section>
        <section id="approach" data-reveal><h2>{c.approachTitle[0]}<br/>{c.approachTitle[1]}</h2><p className="case-decision">{project.decision}</p><h3>{c.methodTitle}</h3><p>{project.approach}</p><h3 className="stack-title">{c.stackLabel.toLowerCase()}</h3><ul className="stack">{project.stack.map(s => <li key={s}>{s}</li>)}</ul></section>
      </div></div>
      <section id="workflow" className="case-workflow band"><div className="workflow-head"><h2>{c.workflowTitle}</h2><Signature slug={project.slug} fallbackLabel={project.group}/></div><Flow steps={project.flow}/>{project.presentation && <ProjectPresentation project={project}/>}</section>
      {project.gallery.length > 0 && <section className="case-gallery band" aria-label="Product screenshots">{project.gallery.map(m => <ProjectMedia key={m.src} src={m.src} alt={m.alt} caption={m.caption} label={label}/>)}</section>}
      {media && <><NotebookSection caseStudy/><Archive/></>}
      <section id="verification" className="ledger band"><div className="band-head"><h2>Verification ledger</h2><p>What the available evidence supports. Source review: {project.sourceReview ?? 'October 8, 2026'}. This is not a production certification.</p></div><ul className="ledger-list">{project.ledger.map(row => <li key={row.capability}><h3>{row.capability}</h3><p className="ledger-status">{row.status}</p><div><p>{row.evidence}</p>{row.href && <a className="quiet-link" href={row.href} target="_blank" rel="noopener noreferrer">View source ↗</a>}</div></li>)}</ul></section>
      <section id="next" className="case-next band"><h2>{c.nextTitle[0]}<br/>{c.nextTitle[1]}</h2><p>{project.next}</p></section>
      <nav className="case-neighbours" aria-label="More projects">{([['Previous', previous], ['Next', next]] as const).map(([word, p]) => <Link key={word} href={`/work/${p.slug}`} rel={word === 'Next' ? 'next' : 'prev'} style={{ '--project-accent': p.accent } as CSSProperties}><WorldStill slug={p.slug} sizes="(max-width: 760px) 45vw, 320px"/><span><small>{word}</small>{p.name}</span></Link>)}</nav>
    </div></article>;
}
