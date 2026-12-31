import { contributions, directory, fellowship, intake, judging } from '@/lib/profile';
import { Out } from './out';
/** Judging told as work: what was read, for whom, and with which experience. */
export function JudgingWork() {
  return <>{judging.map(j => <article key={j.id} id={`judging-${j.id}`} className={`verdict verdict-${j.id}`} aria-labelledby={`judging-${j.id}-title`}>
    <p className="verdict-figure">{j.before && <small data-rise>{j.before}</small>}<span data-lines="depth">{j.figure}</span><small data-rise>{j.counted}</small></p>
    <header><h3 id={`judging-${j.id}-title`} data-lines>{j.name}</h3><p data-rise>{j.role}</p></header>
    <div className="verdict-copy"><p data-rise>{j.text}</p><p data-rise>{j.more}</p><p className="verdict-links" data-rise>{j.href && <Out href={j.href}>{j.link}</Out>}{j.also && <Out href={j.also.href}>{j.also.label}</Out>}</p></div>
    <dl className="verdict-facts" data-rise>{j.facts.map(f => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
    <div className="verdict-method" data-rise><h4>{j.method.title}</h4><ul>{j.method.steps.map(m => <li key={m}>{m}</li>)}</ul><Out href={j.method.link.href}>{j.method.link.label}</Out></div>
    {j.brought.length > 0 && <div className="verdict-brought" data-rise><h4>The experience I brought</h4><ul>{j.brought.map(b => <li key={b}>{b}</li>)}</ul><p>My own fields of work, not official judging categories.</p></div>}
    {j.id === 'globee' && <figure className="intake" data-rise><div aria-hidden="true"><i style={{ width: `${intake.approved / intake.received * 100}%` }}/></div><figcaption><strong>{intake.approved}</strong> judge applications approved out of <strong>{intake.received}</strong> received across the program</figcaption></figure>}
  </article>)}</>;
}
/** Two commitments of another kind: a fellowship, and a listing presented as a listing. */
export function Affiliations() {
  return <div className="affiliations"><article data-rise><p className="affiliation-when">Since September 2026</p><h3>{fellowship.name}</h3><p className="affiliation-role">{fellowship.role}</p><p>{fellowship.text}</p>{fellowship.href && <Out href={fellowship.href}>{fellowship.link}</Out>}</article>
    <article data-rise><p className="affiliation-when">{directory.year}</p><h3>{directory.name}</h3><p className="affiliation-role">{directory.role}</p><p>{directory.text}</p><ul aria-label="Areas of expertise">{directory.areas.map(a => <li key={a}>{a}</li>)}</ul>{directory.href && <Out href={directory.href}>{directory.link}</Out>}</article></div>;
}
export function ContributionList() {
  return <ul className="also">{contributions.map(r => <li key={r.name} data-rise><h3>{r.name}</h3><p className="honour-role">{r.role} · {r.year}</p><p>{r.text}</p>{r.href && <Out href={r.href}>{r.link}</Out>}</li>)}</ul>;
}
