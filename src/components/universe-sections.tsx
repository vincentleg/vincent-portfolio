import Image from 'next/image';
import Link from 'next/link';
import portrait from '../../public/media/vincent-portrait.png';

export function Introduction() {
  return <section className="intro band" aria-label="Introduction"><a className="intro-portrait" href="https://www.linkedin.com/in/vincent-leguide-640b29194/" target="_blank" rel="noopener noreferrer" aria-label="View Vincent Leguide on LinkedIn (opens in a new tab)"><Image src={portrait} alt="Vincent Leguide" sizes="(max-width: 760px) 60vw, 380px" placeholder="blur"/></a>
    <div className="intro-copy" data-reveal><h2>A French perspective.<br/>A Silicon Valley chapter.</h2><p>After five years in sustainable AI infrastructure, I moved to California in August 2025. Today, I represent INFODIP in the US, develop technology partnerships, and build my own experiments in what’s next.</p><dl className="facts"><div><dt>Roles</dt><dd>AI Builder · Business Developer · Writer</dd></div><div><dt>Vincent</dt><dd>26 · French</dd></div><div><dt>Position</dt><dd>San Francisco Bay Area<br/><span title="Golden Gate Bridge · San Francisco">37°49′12″ N · 122°28′42″ W</span></dd></div></dl><Link className="quiet-link" href="/about">More about my background</Link></div></section>;
}
const stops = [
  { when: 'The foundation', title: 'Making AI more sustainable.', text: 'Before California, I spent roughly five years working around sustainable AI infrastructure in France: immersion cooling, heat recovery, and energy-efficient computing. It taught me to think about what technology needs in the real world.' },
  { when: 'August 2025', title: 'A one-way move. A wider world.', text: 'I moved to the San Francisco Bay Area to get closer to the founders, builders, and ideas shaping what comes next. Today I represent INFODIP in the US and develop technology partnerships across the ecosystem.' },
  { when: 'The chapter I’m writing', title: 'Build. Meet people. Take notes.', text: 'I’m building my own AI products and learning through experiments. I also founded Notebook from the Valley to document the people, companies, ideas, and technologies I encounter along the way.' },
];
/** A trajectory: the line is drawn as the visitor advances. */
export function Journey() {
  return <section id="journey" className="journey band" aria-labelledby="journey-title"><div className="band-head"><h2 id="journey-title">Different horizons.<br/>The same curiosity.</h2><p>I’ve always been drawn to technology, entrepreneurship, and the people imagining the future. Silicon Valley is where those interests meet — and where I’m turning curiosity into things I can build and share.</p></div>
    <div className="trajectory"><svg viewBox="0 0 1200 190" preserveAspectRatio="none" aria-hidden="true"><path d="M0 176C190 170 250 120 400 112S640 150 800 74 1060 14 1200 8" pathLength="1"/><path className="trajectory-flown" d="M0 176C190 170 250 120 400 112S640 150 800 74 1060 14 1200 8" pathLength="1"/></svg><ol>{stops.map(stop => <li key={stop.when}><p className="stop-when">{stop.when}</p><h3>{stop.title}</h3><p>{stop.text}</p></li>)}</ol><p className="trajectory-ends" aria-hidden="true"><span>France</span><span>California</span></p></div></section>;
}
