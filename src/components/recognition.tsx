import { recognition, contributions } from '@/lib/profile';
import { Out } from './out';
/** The judging and fellowship work, told as contributions rather than trophies. */
export function RecognitionRows() {
  return <ul className="honours">{recognition.map(r => <li key={r.name} data-rise><p className="honour-year">{r.year}</p><div><h3>{r.name}</h3><p className="honour-role">{r.role}</p></div><div><p>{r.text}</p>{r.href && <Out href={r.href}>{r.link}</Out>}</div></li>)}</ul>;
}
export function ContributionList() {
  return <ul className="also">{contributions.map(r => <li key={r.name} data-rise><h3>{r.name}</h3><p className="honour-role">{r.role} · {r.year}</p><p>{r.text}</p>{r.href && <Out href={r.href}>{r.link}</Out>}</li>)}</ul>;
}
