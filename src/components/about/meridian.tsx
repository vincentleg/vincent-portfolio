'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { WorldStill } from '@/components/world-still';
import type { Moment } from '@/lib/profile';
/** The journey as a course: the dial follows the reader, and each mark on it leads to its moment. Every moment is always on the page. */
export function Meridian({ moments }: { moments: Moment[] }) {
  const [at, setAt] = useState(0), list = useRef<HTMLOListElement>(null), rail = useRef<HTMLOListElement>(null), n = moments.length, spot = (i: number) => { const a = (-62 + i / (n - 1) * 124) * Math.PI / 180; return [Math.cos(a) * 180 - 30, Math.sin(a) * 180 + 200]; };
  useEffect(() => { const items = [...list.current!.children], eye = new IntersectionObserver(seen => seen.forEach(e => { if (e.isIntersecting) setAt(items.indexOf(e.target)); }), { rootMargin: '-45% 0px -50%' }); items.forEach(i => eye.observe(i)); return () => eye.disconnect(); }, []);
  // On a phone the dial is a strip: it slides along with the reader, without moving the page.
  useEffect(() => { const strip = rail.current!, mark = strip.children[at] as HTMLElement; if (strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: mark.offsetLeft - strip.clientWidth / 2 + mark.offsetWidth / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, [at]);
  const go = (i: number) => list.current!.children[i].scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  return <div className="meridian">
    <nav className="dial" aria-label="Moments of the journey">
      <svg viewBox="0 0 200 400" aria-hidden="true"><path d={`M${spot(0)} A180 180 0 0 1 ${spot(n - 1)}`}/><path className="dial-flown" pathLength="1" style={{ strokeDashoffset: 1 - at / (n - 1) }} d={`M${spot(0)} A180 180 0 0 1 ${spot(n - 1)}`}/>{moments.map((m, i) => <circle key={m.title} cx={spot(i)[0]} cy={spot(i)[1]} r={i === at ? 6 : 3} data-on={i <= at}/>)}</svg>
      <ol ref={rail}>{moments.map((m, i) => <li key={m.title} style={{ left: `${spot(i)[0] / 2 + 5}%`, top: `${spot(i)[1] / 4}%` }}><button type="button" aria-current={i === at ? 'step' : undefined} onClick={() => go(i)}>{m.when}</button></li>)}</ol>
    </nav>
    <ol className="moments" ref={list}>{moments.map((m, i) => <li key={m.title} data-at={i === at}><p className="moment-date">{m.when}</p><h3>{m.title}</h3><p>{m.text}</p>{m.links && (m.links.some(l => l.href.startsWith('/work/')) ? <p className="moment-worlds">{m.links.map(l => <Link key={l.href} href={l.href}><WorldStill slug={l.href.slice(6)} sizes="110px"/><span>{l.label}</span></Link>)}</p> : <p className="moment-links">{m.links.map(l => <a key={l.href} className="quiet-link" href={l.href}>{l.label}</a>)}</p>)}</li>)}</ol>
  </div>;
}
