'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { Out } from '@/components/out';
import { ChartButton } from '@/components/star-chart';
import { Helm } from './helm';
import { destinationAt, flightControl, labelElements, setUniverse, steering, travel, useUniverse } from './store';

export type StageProject = { slug: string; number: string; name: string; pitch: string; brief: string; role: string; distinctive: string; category: string; status: string; year: string; stack: string[]; image: string | null; accent: string; world: string; still: string | null; destination: { href: string; label: string } | null };

/** The first screen of the homepage: threshold, galaxy and arrival are three readings of one URL. */
export function Stage({ projects, children }: { projects: StageProject[]; children: ReactNode }) {
  const place = useUniverse(s => s.place), flying = useUniverse(s => s.flying), status = useUniverse(s => s.status), hover = useUniverse(s => s.hover), last = useUniverse(s => s.last), view = useUniverse(s => s.view), [told, setTold] = useState<string | null>(null);
  const kind = place.kind === 'galaxy' || place.kind === 'focus' ? place.kind : 'threshold', index = place.kind === 'focus' ? projects.findIndex(p => p.slug === place.slug) : -1, project = projects[index];
  const flat = status === 'failed' || status === 'off', drag = useRef<{ x: number; y: number; azimuth: number; tilt: number; moved: boolean } | null>(null), panel = useRef<HTMLElement>(null), keyboard = useRef(false);
  const visit = useCallback((slug: string) => travel(`#project-${slug}`), []), step = useCallback((by: number) => { const next = projects[(index + by + projects.length) % projects.length]; if (next) visit(next.slug); }, [index, projects, visit]);

  useEffect(() => { if (scrollY > innerHeight * .4 && (kind === 'focus' || location.hash === '#galaxy')) scrollTo({ top: 0, behavior: 'instant' }); }, [kind, index]);
  useEffect(() => {
    if (kind === 'focus') { if (keyboard.current) panel.current?.focus({ preventScroll: true }); }
    else if (kind === 'galaxy' && keyboard.current && last) labelElements.get(last)?.focus({ preventScroll: true });
  }, [kind, index, last]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      keyboard.current = true; if (scrollY > innerHeight * .6 || (e.target as HTMLElement).closest?.('input,select,textarea,[role=tab]')) return;
      if (document.querySelector('dialog[open]')) return; if (e.key === 'Escape') { if (kind === 'focus') travel('#galaxy'); else flightControl.skip(); } else if (kind === 'focus' && e.key === 'ArrowRight') step(1); else if (kind === 'focus' && e.key === 'ArrowLeft') step(-1);
    }, mouse = () => { keyboard.current = false; };
    addEventListener('keydown', key); addEventListener('pointerdown', mouse); return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', mouse); };
  }, [kind, step]);

  const down = (e: PointerEvent) => { if (kind === 'threshold') { flightControl.skip(); return; } drag.current = { x: e.clientX, y: e.clientY, azimuth: steering.azimuth, tilt: steering.tilt, moved: false }; };
  const move = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current; if (d) { const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.moved && Math.hypot(dx, dy) > 6) { d.moved = true; if (e.pointerType === 'mouse') e.currentTarget.setPointerCapture(e.pointerId); } if (d.moved) { const limit = kind === 'focus' ? 1.4 : .7; steering.azimuth = Math.max(-limit, Math.min(limit, d.azimuth - dx * .0042)); if (e.pointerType === 'mouse') steering.tilt = Math.max(-.32, Math.min(.42, d.tilt + dy * .003)); } }
    else if (kind === 'galaxy' && e.pointerType === 'mouse') { const over = (e.target as HTMLElement).closest('a,button') ? null : destinationAt(e.clientX, e.clientY); if (over || !(e.target as HTMLElement).closest('.orbit-name')) setUniverse({ hover: over }); }
  };
  const up = (e: PointerEvent) => { const d = drag.current; drag.current = null; if (!d || d.moved || kind !== 'galaxy' || (e.target as HTMLElement).closest('a,button')) return; const hit = destinationAt(e.clientX, e.clientY); if (hit) visit(hit); };
  const follow = (hash: string) => (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); setUniverse({ hover: null }); travel(hash); };

  return <section id="galaxy" className="stage" data-kind={kind} data-flying={flying} data-flat={flat} data-view={view} aria-label="Portfolio galaxy" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} style={{ cursor: hover && kind === 'galaxy' ? 'pointer' : undefined }}>
    <div className="threshold" inert={kind !== 'threshold'}>{children}
      <div className="threshold-actions"><a className="enter" href="#galaxy" onClick={follow('#galaxy')}><span>Explore the galaxy</span></a><Link className="enter second" href="/about"><span>About me</span></Link><Link className="quiet-link threshold-brief" href="/profile">Two-minute profile</Link></div>
    </div>
    <nav className="orbit-names" aria-label="Destinations" inert={kind !== 'galaxy'}>
      {projects.map(p => <a key={p.slug} href={`#project-${p.slug}`} className="orbit-name" data-lit={hover === p.slug} data-last={last === p.slug} style={{ '--project-accent': p.accent } as CSSProperties} ref={element => { if (element) labelElements.set(p.slug, element); else labelElements.delete(p.slug); }} onClick={follow(`#project-${p.slug}`)} onPointerEnter={() => setUniverse({ hover: p.slug })} onPointerLeave={() => setUniverse({ hover: null })} onFocus={() => setUniverse({ hover: p.slug })} onBlur={() => setUniverse({ hover: null })}>{flat && p.still && <Image src={p.still} alt="" width={160} height={160}/>}<span>{p.name}</span>{last === p.slug && <span className="sr-only"> (last visited)</span>}</a>)}
    </nav>
    <div className="galaxy-foot" inert={kind !== 'galaxy'}><p>{hover ? projects.find(p => p.slug === hover)?.world : flat ? 'Choose a world.' : status !== 'ready' ? 'The galaxy is coming into view. Every world is already in Mission Control.' : <><span className="for-mouse">Choose a world to travel there. Drag to look around.</span><span className="for-touch">Tap a world to travel there.</span></>}</p><div><ChartButton/><a href="/" className="quiet-link" onClick={follow('')}>Back to home</a></div></div>
    {project && <article key={project.slug} ref={panel} tabIndex={-1} className="arrival" aria-label={project.name} style={{ '--project-accent': project.accent } as CSSProperties}>
      {flat && project.still && <Image className="arrival-still" src={project.still} alt="" width={900} height={900} priority/>}
      <p className="arrival-world">{project.category} · {project.year}</p><h2>{project.name}</h2><p className="arrival-hook">{project.pitch}</p>
      <div className="arrival-story" id="arrival-story" data-open={told === project.slug}><p>{project.brief}</p><dl><div><dt>My role</dt><dd>{project.role}</dd></div><div><dt>Status</dt><dd>{project.status}</dd></div><div><dt>Built with</dt><dd>{project.stack.slice(0, 4).join(', ')}</dd></div><div><dt>What sets it apart</dt><dd>{project.distinctive}</dd></div></dl>{project.image && <Image className="arrival-shot" src={project.image} alt={`Interface of ${project.name}`} width={640} height={400} sizes="90vw"/>}</div>
      <button type="button" className="quiet-link arrival-more" aria-expanded={told === project.slug} aria-controls="arrival-story" onClick={() => setTold(told === project.slug ? null : project.slug)}>{told === project.slug ? 'Show the planet' : 'Read the summary'}</button>
      <div className="arrival-actions"><Link className="enter" href={`/work/${project.slug}`}><span>Discover the project</span></Link>{project.destination && <Out href={project.destination.href} label={`of ${project.name}`}>{project.destination.label === 'View project' ? 'Live site' : 'GitHub'}</Out>}</div>
      <div className="arrival-nav"><button type="button" onClick={() => step(-1)} aria-label="Previous destination">←</button><span>{index + 1} of {projects.length}</span><button type="button" onClick={() => step(1)} aria-label="Next destination">→</button><ChartButton/><a href="#galaxy" className="quiet-link" onClick={follow('#galaxy')}>Back to galaxy</a></div>
    </article>}
    {project && <aside key={`file-${project.slug}`} className="arrival-file" data-flying={flying} aria-label={`${project.name}, in pictures`} style={{ '--project-accent': project.accent } as CSSProperties}>
      {project.image && <Link href={`/work/${project.slug}`} aria-label={`See ${project.name} in the case study`}><Image src={project.image} alt="" width={640} height={400} sizes="280px"/><span>See the interface</span></Link>}
      {!flat && <button type="button" className="quiet-link" aria-pressed={view === 'deck'} onClick={() => setUniverse({ view: view === 'deck' ? 'cinematic' : 'deck' })}>{view === 'deck' ? 'Return to the bridge' : 'Watch the star rise'}</button>}
    </aside>}
    {!flat && kind !== 'threshold' ? <Helm/> : flying && <button type="button" className="skip-flight" onClick={() => flightControl.skip()}>Skip</button>}
    <p className="sr-only" aria-live="polite">{flying ? '' : project ? `In orbit of ${project.name}` : kind === 'galaxy' ? `Galaxy: ${projects.length} destinations` : ''}</p>
  </section>;
}
