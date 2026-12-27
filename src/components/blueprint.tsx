'use client';
import { useRef, useState, type KeyboardEvent } from 'react';
import { actors, type Actor, type Blueprint } from '@/lib/blueprints';

const glyph: Record<Actor, React.ReactNode> = {
  person: <><circle cx="12" cy="8" r="4"/><path d="M4.5 21c.6-4.6 3.6-7 7.5-7s6.9 2.4 7.5 7"/></>,
  model: <><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/><circle cx="12" cy="12" r="3.2"/></>,
  code: <path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>,
  data: <><ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/></>,
};
/** Who performs each step: a person, a model, code or data. Every explanation is in the page; selecting a step only brings it forward. */
export function BlueprintDiagram({ blueprint, name }: { blueprint: Blueprint; name: string }) {
  const [at, setAt] = useState(0), list = useRef<HTMLOListElement>(null), used = [...new Set(blueprint.parts.map(p => p.by))];
  const key = (e: KeyboardEvent) => { const last = blueprint.parts.length - 1, next = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? Math.min(last, at + 1) : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? Math.max(0, at - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1; if (next < 0) return; e.preventDefault(); setAt(next); list.current?.querySelectorAll('button')[next]?.focus(); };
  return <div className="blueprint">
    <ul className="blueprint-key" aria-label="Who does what">{used.map(by => <li key={by} data-by={by}><svg viewBox="0 0 24 24" aria-hidden="true">{glyph[by]}</svg><span>{actors[by].label}<small>{actors[by].note}</small></span></li>)}</ul>
    <ol ref={list} className="blueprint-parts" aria-label={`How ${name} works, step by step`} onKeyDown={key}>{blueprint.parts.map((p, i) => <li key={p.name} data-by={p.by} data-at={i === at} data-past={i < at}>
      <button type="button" aria-pressed={i === at} onClick={() => setAt(i)}><i aria-hidden="true"><svg viewBox="0 0 24 24">{glyph[p.by]}</svg></i><span><small>{actors[p.by].label}</small>{p.name}</span></button><p>{p.text}</p></li>)}</ol>
  </div>;
}
