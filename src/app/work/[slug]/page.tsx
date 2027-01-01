import { Words } from '@/components/type';
import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { projects, projectBySlug } from '@/lib/projects';
import { blueprintOf } from '@/lib/blueprints';
import { creditsOf } from '@/lib/credits';
import { graph, projectSchema } from '@/lib/schema';
import { storyOf } from '@/lib/stories';
import { ChartButton } from '@/components/star-chart';
import { Out } from '@/components/out';
import { ProjectMedia } from '@/components/media';
import { BlueprintDiagram } from '@/components/blueprint';
import { Flow } from '@/components/flow';
import { Archive, NotebookSection } from '@/components/notebook';
import { Signature } from '@/components/signature';
import { WorldStill } from '@/components/world-still';
export const dynamicParams = false;
export function generateStaticParams() { return projects.map(p => ({ slug: p.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = projectBySlug((await params).slug); if (!p) return {}; const { title, description } = storyOf(p).seo;
  return { alternates: { canonical: `/work/${p.slug}` }, title, description, openGraph: { url: `/work/${p.slug}`, title: `${title} — Vincent Leguide`, description }, twitter: { card: 'summary_large_image', title, description } };
}
export default async function CaseStudy({ params }: { params: Promise<{ slug: string }> }) {
  const project = projectBySlug((await params).slug); if (!project) notFound(); const story = storyOf(project), plan = blueprintOf(project.slug), credits = creditsOf(project.slug);
  const at = projects.indexOf(project), next = projects[(at + 1) % projects.length], previous = projects[(at - 1 + projects.length) % projects.length], media = project.kind === 'media', label = media ? 'PUBLICATION CAPTURE / 2026' : project.captured ? `PRODUCT CAPTURE / ${project.captured}` : undefined;
  const chapters = [['overview', 'Project overview'], ['challenge', 'The challenge'], ['role', 'My contribution'], ['solution', media ? 'What it covers' : 'The solution'], ...(project.gallery.length ? [['demonstration', media ? 'Inside the publication' : 'Demonstration']] as const : []), ['process', media ? 'Editorial approach' : 'Design & architecture'], ['results', 'Results & current status'], ['explore', media ? 'Read it' : 'Explore the project']] as const, name = Object.fromEntries(chapters);
  const links = project.links.map((l, i) => <Out key={l.href} className={i ? 'quiet-link' : 'enter second'} href={l.href}>{l.label}</Out>);
  return <article className={`case case-${project.kind ?? 'build'}`} style={{ '--project-accent': project.accent } as CSSProperties}><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: graph(projectSchema(project, story.seo.description, story.role)) }}/>
    <header className="case-hero"><WorldStill slug={project.slug} sizes="(max-width: 860px) 90vw, 55vw" className="case-still"/>
      <nav className="case-ways" aria-label="Back to the universe"><Link className="quiet-link case-orbit" href={`/#project-${project.slug}`}>Return to orbit</Link><Link className="quiet-link case-back" href="/#galaxy">Back to galaxy</Link><Link className="quiet-link case-home" href="/">Home</Link></nav>
      <div className="case-title"><p className="case-world">Mission report · {project.category}</p><h1><Words>{project.name}</Words></h1>{project.fullName && <p className="case-full">{project.fullName} · {project.year}</p>}<p className="case-hook">{project.hook}</p><div className="case-links">{links}</div></div></header>
    <div className="case-content">
      <section id="overview" className="case-lede band" aria-label="Overview"><div>{story.overview.map(text => <p key={text} data-rise>{text}</p>)}</div><dl className="facts" aria-label="Project facts" data-rise><div><dt>Role</dt><dd>{story.role}</dd></div><div><dt>Field</dt><dd>{project.category}</dd></div><div><dt>Status</dt><dd>{project.status}</dd></div><div><dt>Year</dt><dd>{project.date.slice(0, 4)}</dd></div><div><dt>In one line</dt><dd>{story.distinctive}</dd></div></dl></section>
      {project.image && <div className="case-stage" data-tilt><ProjectMedia src={project.image} alt={project.imageAlt ?? ''} caption={project.caption} label={label}/></div>}
      <div className="case-body band"><nav className="case-chapters" aria-label="Case study sections">{chapters.map(([id, text]) => <a key={id} href={`#${id}`}>{text}</a>)}</nav><div className="case-narrative">
        <section id="challenge"><h2 data-lines>{name.challenge}</h2><p data-rise>{project.problem}</p></section>
        <section id="role"><h2 data-lines>{name.role}</h2><p className="case-decision" data-rise>{story.contribution}</p>{credits && <dl className="credits">{([['Done personally', credits.mine], ['With AI tools', credits.assisted], ['By others', credits.others], ['Works today', credits.works], ['Still experimental', credits.experimental]] as const).filter(([, text]) => text).map(([k, text]) => <div key={k} data-rise><dt>{k}</dt><dd>{text}</dd></div>)}</dl>}</section>
        <section id="solution"><h2 data-lines>{name.solution}</h2><p data-rise>{project.decision}</p>{story.solution.length > 0 && <ul className="features">{story.solution.map(f => <li key={f.title} data-rise><h3>{f.title}</h3><p>{f.text}</p></li>)}</ul>}</section>
      </div></div>
      {project.gallery.length > 0 && <section id="demonstration" className="case-gallery band" aria-labelledby="demonstration-title"><h2 id="demonstration-title" data-lines>{name.demonstration}</h2>{project.gallery.map(m => <ProjectMedia key={m.src} src={m.src} alt={m.alt} caption={m.caption} label={label}/>)}</section>}
      <section id="process" className="case-workflow band"><div className="workflow-head"><div><h2 data-lines>{name.process}</h2><p data-rise>{project.approach}</p><h3 className="stack-title">{media ? 'Format' : 'Technology stack'}</h3><ul className="stack" aria-label={media ? 'Format' : 'Technologies'}>{project.stack.map(s => <li key={s}>{s}</li>)}</ul></div><Signature slug={project.slug} fallbackLabel={project.group}/></div>{plan ? <BlueprintDiagram blueprint={plan} name={project.name}/> : <Flow steps={project.flow}/>}{plan && <div className="choices"><h3 data-rise>{media ? 'Editorial choices' : 'Key decisions'}</h3><dl>{plan.choices.map(c => <div key={c.problem} data-rise><dt>{c.problem}</dt><dd>{c.choice}</dd></div>)}</dl></div>}{project.layers && <div className="wider"><h3>The wider architecture: a long-term vision</h3><ul className="layers">{project.layers.map(l => <li key={l.title} data-rise><h4>{l.title}</h4><p>{l.text}</p></li>)}</ul></div>}</section>
      {media && <><NotebookSection/><Archive/></>}
      <section id="results" className="ledger band"><div className="results-head"><h2 data-lines>{name.results}</h2><div><p className="case-decision" data-rise>{story.results}</p>{plan && <div className="limits" data-rise><h3>Known limits</h3><ul>{plan.limits.map(l => <li key={l}>{l}</li>)}</ul></div>}<div className="limits" data-rise><h3>Next steps</h3><p>{project.next}</p></div></div></div>
        <details className="evidence" id="verification"><summary>See the evidence behind these statements <span>{project.ledger.length} points</span></summary><p>Sources reviewed on {project.sourceReview ?? 'October 8, 2026'}. This is a record of what could be checked, not a certification.</p><ul className="ledger-list">{project.ledger.map(row => <li key={row.capability}><h3>{row.capability}</h3><p className="ledger-status">{row.status}</p><div><p>{row.evidence}</p>{row.href && <Out href={row.href} label={`for ${row.capability}`}>View source</Out>}</div></li>)}</ul></details></section>
      <section id="explore" className="case-explore band"><h2 data-lines>{name.explore}</h2><div className="case-links">{links}</div><nav className="case-ways" aria-label="Continue your journey"><Link className="quiet-link" href={`/#project-${project.slug}`}>Return to orbit</Link><Link className="quiet-link" href="/#galaxy">Back to galaxy</Link><Link className="quiet-link" href="/">Home</Link><ChartButton/></nav></section>
      <nav className="case-neighbours" aria-label="More projects">{([['Previous project', previous], ['Next project', next]] as const).map(([word, p]) => <Link key={word} href={`/work/${p.slug}`} rel={p === next ? 'next' : 'prev'} style={{ '--project-accent': p.accent } as CSSProperties}><WorldStill slug={p.slug} sizes="(max-width: 760px) 45vw, 320px"/><span><small>{word}</small>{p.name}</span></Link>)}</nav>
    </div></article>;
}
