import Link from 'next/link';
import { fieldNotes } from '@/lib/field-notes';
import { Out } from './out';
export function FieldNotes() {
  return <section id="field-notes" className="band solid field-notes" aria-labelledby="field-notes-title"><div className="band-head"><h2 id="field-notes-title" data-lines>Silicon Valley field notes</h2><p data-rise>The places where I listened, and the ones where I had a weekend to build. My role is stated each time.</p></div>
    <div className="field-columns">{fieldNotes.map(g => <section key={g.title} aria-label={g.title}><header data-rise><h3>{g.title}</h3><p>{g.note}</p></header><ul>{g.items.map(n => <li key={n.event} data-rise><div><h4>{n.event}</h4><p className="field-where">{n.where}<span>{n.role}</span></p></div><div><p>{n.text}</p>{n.link && (n.link.href.startsWith('/') ? <Link className="quiet-link" href={n.link.href}>{n.link.label}</Link> : <Out href={n.link.href}>{n.link.label}</Out>)}</div></li>)}</ul></section>)}</div></section>;
}
