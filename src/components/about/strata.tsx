'use client';
import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import type { Skill } from '@/lib/expertise';
/** Expertise as a section through the ground: the physical layer at the bottom, people at the top. Pointing at one lifts it out. */
export function Strata({ skills }: { skills: Skill[] }) {
  const [at, setAt] = useState<number | null>(null), layers = [...skills].reverse();
  return <div className="strata" onPointerLeave={() => setAt(null)}>
    <div className="strata-core" data-rise aria-hidden="true"><div>{layers.map((s, i) => <i key={s.name} data-on={at === i} style={{ '--k': layers.length - 1 - i, '--tone': `color-mix(in oklab,#cfe3f2 ${100 - i * 20}%,#e0935a)` } as CSSProperties}/>)}</div></div>
    <ol>{layers.map((s, i) => <li key={s.name} data-on={at === i} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} style={{ '--tone': `color-mix(in oklab,#cfe3f2 ${100 - i * 20}%,#e0935a)` } as CSSProperties}><h3>{s.name}</h3><p>{s.proof} <Link href={s.href}>{s.label}<span className="sr-only"> for {s.name}</span></Link></p></li>)}</ol>
  </div>;
}
