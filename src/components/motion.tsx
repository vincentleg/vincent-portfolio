'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
/** Scroll-driven motion for the pages. Scrolling itself is never altered, and nothing on screen is hidden after it was painted.
 *  data-lines: a heading unveiled line by line ("drift": words arriving from the side, "depth": letters coming forward).
 *  data-rise: a block settling into place. data-scrub: a statement that lights up as it is read. data-unveil: a picture opening like a shutter.
 *  data-tilt: the main image straightening up. data-art: a drawing that moves only while it can be seen. */
export function ScrollMotion() {
  const path = usePathname();
  useEffect(() => {
    const art = document.querySelectorAll<HTMLElement>('[data-art]'), eye = new IntersectionObserver(seen => seen.forEach(e => { (e.target as HTMLElement).dataset.art = e.isIntersecting ? 'on' : 'off'; }), { rootMargin: '80px' }); art.forEach(e => eye.observe(e));
    let cleanup: (() => void) | undefined, cancelled = false;
    Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('gsap/SplitText'), document.fonts?.ready]).then(([{ gsap }, { ScrollTrigger }, { SplitText }]) => {
      if (cancelled) return; gsap.registerPlugin(ScrollTrigger, SplitText); const mm = gsap.matchMedia(), all = (selector: string) => gsap.utils.toArray<HTMLElement>(selector);
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const below = (el: HTMLElement) => el.getBoundingClientRect().top > innerHeight * .96, wide = innerWidth >= 760, split = new Set<InstanceType<typeof SplitText>>(), eyes: IntersectionObserver[] = [];
        // What is really on screen decides, not positions measured earlier: a link that jumps down the page never lands on hidden text.
        const seen = (els: HTMLElement[], margin: string, show: (group: HTMLElement[]) => void) => { const eye = new IntersectionObserver(list => { const now = list.filter(e => e.isIntersecting || e.boundingClientRect.top < 0).map(e => e.target as HTMLElement); now.forEach(e => eye.unobserve(e)); if (now.length) show(now); }, { rootMargin: `0px 0px ${margin} 0px` }); els.forEach(e => eye.observe(e)); eyes.push(eye); };
        all('[data-lines]').filter(below).forEach(el => {
          // The heading is cut into pieces only as it appears, and made whole again right after.
          gsap.set(el, { opacity: 0 }); const style = el.dataset.lines, done = (cut: InstanceType<typeof SplitText>) => () => { cut.revert(); split.delete(cut); gsap.set(el, { clearProps: 'opacity' }); };
          seen([el], '-12%', () => {
            const cut = new SplitText(el, style === 'depth' ? { type: 'words,chars' } : style === 'drift' ? { type: 'words' } : { type: 'lines', mask: 'lines', linesClass: 'cut-line' }), onComplete = done(cut); split.add(cut); gsap.set(el, { opacity: 1 });
            if (style === 'depth') gsap.from(cut.chars, { opacity: 0, scale: 1.7, z: 120, transformPerspective: 700, duration: 1.1, ease: 'expo.out', stagger: { each: .018, from: 'center' }, onComplete });
            else if (style === 'drift') gsap.from(cut.words, { opacity: 0, x: 70, duration: 1.2, ease: 'power3.out', stagger: .09, onComplete });
            else gsap.from(cut.lines, { yPercent: 112, rotate: 2.5, transformOrigin: '0 100%', duration: 1.05, ease: 'expo.out', stagger: .1, onComplete });
          });
        });
        all('[data-scrub]').forEach(el => { const cut = new SplitText(el, { type: 'words', tag: 'span', aria: 'none' }); split.add(cut); gsap.fromTo(cut.words, { opacity: .24 }, { opacity: 1, ease: 'none', stagger: .1, scrollTrigger: { trigger: el, start: 'top 86%', end: 'bottom 58%', scrub: .5 } }); });
        all('[data-unveil]').filter(below).forEach(el => gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.35, ease: 'expo.inOut', clearProps: 'clipPath', scrollTrigger: { trigger: el, start: 'top 84%', once: true } }));
        const rising = all('[data-rise]').filter(below); gsap.set(rising, { opacity: 0, y: 26 });
        seen(rising, '-5%', group => gsap.to(group, { opacity: 1, y: 0, duration: .9, ease: 'power3.out', stagger: .08, clearProps: 'opacity,transform' }));
        all('.case-gallery .project-media').filter(below).forEach((el, i) => { gsap.fromTo(el.querySelector('.media-shell a'), { clipPath: 'inset(16% 9% 16% 9%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power3.out', clearProps: 'clipPath', scrollTrigger: { trigger: el, start: 'top 82%', once: true } }); if (wide) gsap.fromTo(el, { y: i % 3 ? 46 : 18 }, { y: i % 3 ? -34 : -10, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: .7 } }); });
        all('[data-tilt]').forEach(el => gsap.fromTo(el, { rotateX: 12, scale: .93, y: 50, transformPerspective: 1600 }, { rotateX: 0, scale: 1, y: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 35%', scrub: .6 } }));
        all('.case-title').forEach(el => gsap.fromTo(el, { y: 0, opacity: 1 }, { y: -50, opacity: .15, ease: 'none', scrollTrigger: { trigger: '.case-content', start: 'top 62%', end: 'top 8%', scrub: true } }));
        if (wide) all('.note-slot').forEach(el => { const depth = Number(el.dataset.depth || .5); gsap.fromTo(el, { y: 70 * depth }, { y: -40 * depth, ease: 'none', scrollTrigger: { trigger: '.notebook-stage', start: 'top bottom', end: 'bottom 25%', scrub: .8 } }); });
        return () => { eyes.forEach(e => e.disconnect()); split.forEach(cut => cut.revert()); };
      }); cleanup = () => mm.revert();
    });
    return () => { cancelled = true; eye.disconnect(); cleanup?.(); };
  }, [path]); return null;
}
