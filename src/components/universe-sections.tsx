import Image from 'next/image';
import Link from 'next/link';
import { recognition } from '@/lib/profile';
import portrait from '../../public/media/vincent-portrait.png';

const strands = [
  { title: 'Infrastructure', text: 'Nearly five years in sustainable data centers and immersion cooling, from tank concepts and 3D visualization to technology marketing.' },
  { title: 'Silicon Valley', text: 'US representative of a French technology integrator, developing partnerships in AI infrastructure, edge computing and enterprise hardware.' },
  { title: 'Entrepreneurship', text: 'CORE, my own venture in human-AI collective intelligence, along with AI prototypes and digital experiences.' },
];
export function Introduction() {
  return <section className="intro band" aria-labelledby="intro-title"><Link className="intro-portrait" href="/about" aria-label="About Vincent Leguide" data-rise><Image src={portrait} alt="Portrait of Vincent Leguide" sizes="(max-width: 760px) 60vw, 380px" placeholder="blur"/></Link>
    <div className="intro-copy"><h2 id="intro-title" data-lines>From the machines to the market, then to my own vision.</h2><p data-rise>I am a French entrepreneur and technology professional. I learned computing from its physical side, took it across the Atlantic, and now build projects that explore what people and artificial intelligence can achieve together.</p><dl className="strands">{strands.map(s => <div key={s.title} data-rise><dt>{s.title}</dt><dd>{s.text}</dd></div>)}</dl><Link className="quiet-link" href="/about">Read my biography</Link></div></section>;
}
export function RecognitionBrief() {
  return <section className="honours-brief band" aria-labelledby="honours-title"><h2 id="honours-title" data-lines>Trusted to evaluate, chosen to contribute.</h2><ul>{recognition.map(r => <li key={r.name} data-rise><span>{r.year}</span><h3>{r.name}</h3><p>{r.role}</p></li>)}</ul><Link className="quiet-link" href="/about#recognition">Judging and industry contributions</Link></section>;
}
