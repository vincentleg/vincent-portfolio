'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
/** Scroll-driven motion for the pages. Scrolling itself is never altered, and nothing on screen is hidden after it was painted.
 *  data-lines: a heading unveiled from below. data-rise: a block settling into place. data-tilt: the main image straightening up. */
export function ScrollMotion() {
  const path = usePathname();
  useEffect(() => {
    let cleanup: (() => void) | undefined, cancelled = false;
    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (cancelled) return; gsap.registerPlugin(ScrollTrigger); const mm = gsap.matchMedia(), all = (selector: string) => gsap.utils.toArray<HTMLElement>(selector);
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const below = (el: HTMLElement) => el.getBoundingClientRect().top > innerHeight * .96, wide = innerWidth >= 760;
        all('[data-lines]').filter(below).forEach(el => gsap.fromTo(el, { clipPath: 'inset(0% -4% 100% -4%)', y: 44 }, { clipPath: 'inset(-12% -4% -22% -4%)', y: 0, duration: 1.15, ease: 'expo.out', clearProps: 'clipPath,transform', scrollTrigger: { trigger: el, start: 'top 90%', once: true } }));
        const rising = all('[data-rise]').filter(below); gsap.set(rising, { opacity: 0, y: 30 });
        ScrollTrigger.batch(rising, { start: 'top 93%', once: true, onEnter: group => gsap.to(group, { opacity: 1, y: 0, duration: .95, ease: 'power3.out', stagger: .08, clearProps: 'opacity,transform' }) });
        all('.case-gallery .project-media').filter(below).forEach((el, i) => { gsap.fromTo(el.querySelector('.media-shell a'), { clipPath: 'inset(16% 9% 16% 9%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power3.out', clearProps: 'clipPath', scrollTrigger: { trigger: el, start: 'top 82%', once: true } }); if (wide) gsap.fromTo(el, { y: i % 3 ? 46 : 18 }, { y: i % 3 ? -34 : -10, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: .7 } }); });
        all('[data-tilt]').forEach(el => gsap.fromTo(el, { rotateX: 12, scale: .93, y: 50, transformPerspective: 1600 }, { rotateX: 0, scale: 1, y: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 35%', scrub: .6 } }));
        all('.case-title').forEach(el => gsap.fromTo(el, { y: 0, opacity: 1 }, { y: -50, opacity: .15, ease: 'none', scrollTrigger: { trigger: '.case-content', start: 'top 62%', end: 'top 8%', scrub: true } }));
        all('.timeline').forEach(el => { gsap.fromTo(el, { '--flown': 0 }, { '--flown': 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 62%', end: 'bottom 62%', scrub: .4 } }); el.querySelectorAll('li').forEach(li => { li.dataset.lit = 'false'; ScrollTrigger.create({ trigger: li, start: 'top 64%', onToggle: self => { li.dataset.lit = String(self.isActive || self.progress === 1); }, end: 'max' }); }); });
        if (wide) all('.note-slot').forEach(el => { const depth = Number(el.dataset.depth || .5); gsap.fromTo(el, { y: 70 * depth }, { y: -40 * depth, ease: 'none', scrollTrigger: { trigger: '.notebook-stage', start: 'top bottom', end: 'bottom 25%', scrub: .8 } }); });
        return () => all('.timeline li').forEach(li => { delete li.dataset.lit; });
      }); cleanup = () => mm.revert();
    });
    return () => { cancelled = true; cleanup?.(); };
  }, [path]); return null;
}
