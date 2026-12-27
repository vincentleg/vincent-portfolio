'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, type MouseEvent } from 'react';
import { QualityControl } from '@/universe/quality-control';
import { travel, useUniverse } from '@/universe/store';

export function Mark() { return <svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><ellipse cx="20" cy="20" rx="18" ry="7" transform="rotate(-35 20 20)"/><ellipse cx="20" cy="20" rx="18" ry="7" transform="rotate(35 20 20)"/><circle cx="20" cy="20" r="3" fill="currentColor" stroke="none"/></svg>; }
/** Five plain destinations, always in the same place. On phones the less urgent ones fold into a menu. */
export function Header() {
  const pathname = usePathname(), ref = useRef<HTMLElement>(null), menu = useRef<HTMLDetailsElement>(null), place = useUniverse(s => s.place), home = pathname === '/', exploring = home && place.kind !== 'threshold';
  useEffect(() => { const update = () => ref.current?.classList.toggle('scrolled', scrollY > innerHeight * .8); update(); addEventListener('scroll', update, { passive: true }); return () => removeEventListener('scroll', update); }, [pathname]);
  useEffect(() => { const close = (e: Event) => { const el = menu.current; if (!el?.open) return; if (e instanceof KeyboardEvent ? e.key === 'Escape' : !el.contains(e.target as Node)) { el.open = false; if (e instanceof KeyboardEvent) el.querySelector('summary')?.focus(); } }; document.addEventListener('pointerdown', close); document.addEventListener('keydown', close); return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); }; }, []);
  // On the homepage these are places in the same scene, so they travel instead of reloading.
  const within = (hash: string) => (e: MouseEvent) => { if (menu.current) menu.current.open = false; if (!home || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); scrollTo({ top: 0, behavior: 'instant' }); travel(hash); }, shut = () => { if (menu.current) menu.current.open = false; };
  const homeLink = <Link href="/" onClick={within('')} aria-current={home && !exploring ? 'page' : undefined}>Home</Link>, about = <Link href="/about" onClick={shut} aria-current={pathname === '/about' ? 'page' : undefined}>About</Link>, contact = <a href="#contact" onClick={shut}>Contact</a>;
  return <header className="site-header" ref={ref}><Link className="brand" href="/" onClick={within('')} aria-label="Vincent Leguide — The Builder’s Universe, homepage"><Mark/><span>Vincent Leguide</span></Link><nav aria-label="Main navigation"><span className="nav-wide">{homeLink}</span><Link href="/#galaxy" onClick={within('#galaxy')} aria-current={exploring ? 'page' : undefined}>Explore</Link><Link href="/work" aria-current={pathname.startsWith('/work') ? 'page' : undefined}>Projects</Link><span className="nav-wide">{about}</span><span className="nav-wide">{contact}</span><QualityControl/><details className="menu" ref={menu}><summary>Menu</summary><div>{homeLink}{about}<Link href="/about#journey" onClick={shut}>My journey</Link>{contact}</div></details></nav></header>;
}
const contacts = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/vincent-leguide-640b29194/', note: 'Partnerships & conversations' },
  { label: 'GitHub', href: 'https://github.com/vincentleg', note: 'Code & prototypes' },
  { label: 'Notebook from the Valley', href: 'https://notebookfromthevalley.com', note: 'Writing' }
];
export function Footer() {
  return <footer id="contact" className="contact"><div className="contact-horizon" aria-hidden="true"/><div className="contact-main"><div><h2 data-lines>Let’s connect.</h2><p>For a partnership, a project or a good conversation about what comes next.</p></div><ul className="contact-links">{contacts.map(c => <li key={c.href}><a href={c.href} target="_blank" rel="noopener noreferrer"><span>{c.label}<svg className="out-mark" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8"/></svg></span><small>{c.note}</small><span className="sr-only"> (opens in a new tab)</span></a></li>)}</ul></div><div className="footer-bottom"><span>Vincent Leguide · The Builder’s Universe</span><span>AI infrastructure, entrepreneurship, innovation</span><a href="#top">Back to top</a><span>© {new Date().getFullYear()}</span></div></footer>;
}
