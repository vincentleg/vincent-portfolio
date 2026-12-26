'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
/** Scroll-driven motion for the pages. The camera has its own clock in src/universe. */
export function ScrollMotion() {
  const path = usePathname();
  useEffect(() => {
    let cleanup: (() => void) | undefined, cancelled = false;
    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (cancelled) return; gsap.registerPlugin(ScrollTrigger); const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (document.querySelector('.trajectory')) gsap.fromTo('.trajectory', { '--flown': 0 }, { '--flown': 1, ease: 'none', scrollTrigger: { trigger: '.trajectory', start: 'top 80%', end: 'bottom 60%', scrub: .5 } });
        gsap.utils.toArray<HTMLElement>('[data-tilt]').forEach(el => gsap.fromTo(el, { rotateX: 12, scale: .93, y: 50, transformPerspective: 1600 }, { rotateX: 0, scale: 1, y: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 35%', scrub: .6 } }));
        if (innerWidth >= 760) gsap.utils.toArray<HTMLElement>('.note-slot').forEach(el => { const depth = Number(el.dataset.depth || .5); gsap.fromTo(el, { y: 70 * depth }, { y: -40 * depth, ease: 'none', scrollTrigger: { trigger: '.notebook-stage', start: 'top bottom', end: 'bottom 25%', scrub: .8 } }); });
      }); cleanup = () => mm.revert();
    });
    return () => { cancelled = true; cleanup?.(); };
  }, [path]); return null;
}
