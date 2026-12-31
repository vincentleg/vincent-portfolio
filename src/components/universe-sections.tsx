import Image from 'next/image';
import Link from 'next/link';
import { recognition, strands } from '@/lib/profile';
import portrait from '../../public/media/vincent-portrait.png';

export function Introduction() {
  return <section className="intro band" aria-labelledby="intro-title"><Link className="intro-portrait" href="/about" aria-label="About Vincent Leguide" data-rise><Image src={portrait} alt="Portrait of Vincent Leguide" sizes="(max-width: 760px) 60vw, 380px" placeholder="blur"/></Link>
    <div className="intro-copy"><p className="lore">Captain’s Log</p><h2 id="intro-title" data-lines>From the machines to the market, then to my own vision.</h2><p data-rise>I am a French entrepreneur and technology professional. I learned computing from its physical side, then its market from San Francisco. Each step helps the next: knowing how a machine is cooled changes how you sell it, and how you design what runs on it.</p><dl className="strands">{strands.map(s => <div key={s.title} data-rise><dt>{s.title}</dt><dd>{s.text}</dd></div>)}</dl><Link className="quiet-link" href="/about">Read my biography</Link></div></section>;
}
export function RecognitionBrief() {
  return <section className="honours-brief band" aria-labelledby="honours-title"><h2 id="honours-title" data-lines>Judging innovation, and learning with others.</h2><ul>{recognition.map(r => <li key={r.name} data-rise><span>{r.year}</span><h3>{r.name}</h3><p>{r.role}</p></li>)}</ul><Link className="quiet-link" href="/about#recognition">Judging and industry contributions</Link></section>;
}
