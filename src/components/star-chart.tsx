'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { destinationPosition, galaxyExtent } from '@/universe/layout';
import { travel, useUniverse } from '@/universe/store';

export type ChartEntry = { slug: string; name: string; category: string; accent: string; still: string | null };
export function ChartButton({ children = 'Star chart', className = 'quiet-link' }: { children?: React.ReactNode; className?: string }) { return <button type="button" className={className} aria-haspopup="dialog" onClick={() => dispatchEvent(new Event('universe:chart'))}>{children}</button>; }

/** Every destination in one panel: where you are, and a direct course to anywhere else. */
export function StarChart({ entries }: { entries: ChartEntry[] }) {
  const dialog = useRef<HTMLDialogElement>(null), place = useUniverse(s => s.place), pathname = usePathname(), here = 'slug' in place ? place.slug : null, [over, setOver] = useState<string | null>(null), count = entries.length;
  useEffect(() => { const open = () => { if (!dialog.current?.open) dialog.current?.showModal(); }; addEventListener('universe:chart', open); return () => removeEventListener('universe:chart', open); }, []);
  const go = (slug: string) => (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; dialog.current?.close(); if (pathname === '/') { e.preventDefault(); scrollTo({ top: 0, behavior: 'instant' }); travel(`#project-${slug}`); } };
  const reach = galaxyExtent(count) * 1.24, spots = entries.map((entry, i) => { const [x, , z] = destinationPosition(i, count, false); return { ...entry, x, z }; }), from = spots.find(s => s.slug === here), to = spots.find(s => s.slug === over && s.slug !== here);
  return <dialog ref={dialog} className="chart" aria-labelledby="chart-title" onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }} onClose={() => setOver(null)}>
    <div className="chart-body"><header><h2 id="chart-title">Star chart</h2><button type="button" className="quiet-link" onClick={() => dialog.current?.close()}>Close</button></header>
      <svg className="chart-map" viewBox={`${-reach} ${-reach * .8} ${reach * 2} ${reach * 1.6}`} aria-hidden="true">
        {[.36, .62, .88].map(r => <ellipse key={r} rx={reach * r * 1.06} ry={reach * r * .84}/>)}<circle className="chart-core" r=".5"/>
        {from && to && <path className="chart-course" d={`M${from.x} ${from.z}Q${(from.x + to.x) / 2} ${(from.z + to.z) / 2 - 6} ${to.x} ${to.z}`}/>}
        {spots.map(s => <g key={s.slug} data-here={s.slug === here} data-over={s.slug === over} style={{ '--project-accent': s.accent } as CSSProperties}><circle className="chart-ring" cx={s.x} cy={s.z} r="1.9"/><circle className="chart-dot" cx={s.x} cy={s.z} r=".75"/></g>)}
      </svg>
      <ul>{entries.map(entry => <li key={entry.slug}><Link href={`/#project-${entry.slug}`} aria-current={entry.slug === here ? 'location' : undefined} onClick={go(entry.slug)} onPointerEnter={() => setOver(entry.slug)} onFocus={() => setOver(entry.slug)} style={{ '--project-accent': entry.accent } as CSSProperties}>{entry.still ? <Image src={entry.still} alt="" width={96} height={96}/> : <i aria-hidden="true"/>}<span>{entry.name}<small>{entry.slug === here ? 'You are here' : entry.category}</small></span></Link></li>)}</ul>
    </div></dialog>;
}
