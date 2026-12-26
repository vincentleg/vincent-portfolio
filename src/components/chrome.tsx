'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { QualityControl } from '@/universe/quality-control';

export function Mark() { return <svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><ellipse cx="20" cy="20" rx="18" ry="7" transform="rotate(-35 20 20)"/><ellipse cx="20" cy="20" rx="18" ry="7" transform="rotate(35 20 20)"/><circle cx="20" cy="20" r="3" fill="currentColor" stroke="none"/></svg>; }
export function Header() {
  const pathname = usePathname(), ref = useRef<HTMLElement>(null);
  useEffect(() => { const update = () => ref.current?.classList.toggle('scrolled', scrollY > innerHeight * .8); update(); addEventListener('scroll', update, { passive: true }); return () => removeEventListener('scroll', update); }, [pathname]);
  return <header className="site-header" ref={ref}><Link className="brand" href="/" aria-label="Vincent Leguide — The Builder’s Universe, homepage"><Mark/><span>Vincent Leguide</span></Link><nav aria-label="Main navigation"><Link href="/work" aria-current={pathname.startsWith('/work') ? 'page' : undefined}>Work</Link><Link href="/about" aria-current={pathname === '/about' ? 'page' : undefined}>About</Link><Link href="/#journey" className="nav-wide">Journey</Link><a href="#contact">Contact</a><QualityControl/></nav></header>;
}
const contacts = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/vincent-leguide-640b29194/', note: 'Partnerships & conversations' },
  { label: 'GitHub', href: 'https://github.com/vincentleg', note: 'Code & prototypes' },
  { label: 'Notebook from the Valley', href: 'https://notebookfromthevalley.com', note: 'Writing' }
];
export function Footer() {
  return <footer id="contact" className="contact"><div className="contact-horizon" aria-hidden="true"/><div className="contact-main"><h2>What can we build together?</h2><ul className="contact-links">{contacts.map(c => <li key={c.href}><a href={c.href} target="_blank" rel="noopener noreferrer"><span>{c.label}</span><small>{c.note}</small></a></li>)}</ul></div><div className="footer-bottom"><span>Vincent Leguide · The Builder’s Universe</span><span>San Francisco Bay Area</span><a href="#top">Back to top</a><span>© {new Date().getFullYear()}</span></div></footer>;
}
