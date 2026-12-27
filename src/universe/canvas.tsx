'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { Destination, UniverseEngine } from './engine';
import { chooseView, useHelm } from './helm';
import { getUniverse, placeFromLocation, setUniverse, shipNames, steering, subscribeUniverse, useUniverse, type QualityChoice } from './store';

const STORAGE = 'universe-quality';
export function chooseQuality(choice: QualityChoice) { try { localStorage.setItem(STORAGE, choice); } catch {} setUniverse({ choice, settled: false, still: matchMedia('(prefers-reduced-motion: reduce)').matches }); }

/** One canvas for the whole site. It lives in the root layout, so a journey continues from page to page. */
export function UniverseCanvas({ destinations }: { destinations: Destination[] }) {
  const pathname = usePathname(), host = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), engine = useRef<UniverseEngine | null>(null);
  const [attempt, setAttempt] = useState(0), [begun, setBegun] = useState(false); const status = useUniverse(s => s.status), choice = useUniverse(s => s.choice), off = choice === 'off'; useHelm();

  useEffect(() => {
    const slugs = destinations.map(d => d.slug); destinations.forEach(d => { shipNames[d.slug] = d.name; }); const read = () => { const place = placeFromLocation(location.pathname, location.hash, slugs, getUniverse().place); document.documentElement.dataset.at = place.kind; document.documentElement.dataset.live = ''; if ('slug' in place) document.documentElement.style.setProperty('--world', `url(/universe/worlds/${place.slug}.webp)`); setUniverse({ place, located: true, last: 'slug' in place ? place.slug : getUniverse().last }); };
    read(); const settle = requestAnimationFrame(read); const events = ['popstate', 'hashchange', 'universe:travel']; events.forEach(e => addEventListener(e, read)); return () => { cancelAnimationFrame(settle); events.forEach(e => removeEventListener(e, read)); };
  }, [pathname, destinations]);
  useEffect(() => {
    let saved: string | null = null; try { saved = localStorage.getItem(STORAGE); } catch {}
    const motion = matchMedia('(prefers-reduced-motion: reduce)'), sync = () => setUniverse({ still: motion.matches || getUniverse().settled }); sync(); motion.addEventListener('change', sync);
    if (saved && ['auto', 'cinematic', 'balanced', 'lite', 'off'].includes(saved)) setUniverse({ choice: saved as QualityChoice });
    // Text paints first; the engine starts once the page is idle.
    const start = () => setBegun(true), idle = 'requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 900 }) : 0, timer = idle ? 0 : window.setTimeout(start, 250);
    return () => { motion.removeEventListener('change', sync); if (idle) cancelIdleCallback(idle); clearTimeout(timer); };
  }, []);
  useEffect(() => {
    if (!begun) return; if (off) { setUniverse({ status: 'off', flying: false }); return; }
    let cancelled = false, running: UniverseEngine | null = null, unsubscribe = () => {}; const cleanups: (() => void)[] = []; setUniverse({ status: 'loading' });
    Promise.all([import('./engine'), import('./quality')]).then(([{ UniverseEngine: Engine }, { guessTier }]) => {
      if (cancelled || !canvas.current) return; const gpu = Engine.gpuName(); if (!gpu) { setUniverse({ status: 'failed' }); return; }
      const state = getUniverse(), automatic = state.choice === 'auto', tier = automatic ? guessTier(gpu) : state.choice as 'lite';
      const lost = () => { if (cancelled) return; setUniverse({ status: 'failed', flying: false }); running?.dispose(); running = null; engine.current = null; if (attempt < 2) window.setTimeout(() => { if (!cancelled) setAttempt(a => a + 1); }, 900); };
      running = engine.current = new Engine(canvas.current, destinations, tier, automatic, lost); setUniverse({ tier });
      const apply = () => { const s = getUniverse(); if (!running) return; running.setStill(s.still); running.hover = s.hover; running.go(s.place); running.invalidate(); if (s.still) running.invalidate(); }; let before = ''; unsubscribe = subscribeUniverse(() => { const s = getUniverse(), key = `${s.still}|${s.hover}|${s.view}|${JSON.stringify(s.place)}`; if (key !== before) { before = key; apply(); } }); apply();
      const visible = () => running?.setActive(!document.hidden && scrollY < innerHeight * 1.08); const pointer = (e: PointerEvent) => { if (e.pointerType === 'mouse') { steering.pointerX = e.clientX / innerWidth * 2 - 1; steering.pointerY = e.clientY / innerHeight * 2 - 1; } }; visible();
      addEventListener('scroll', visible, { passive: true }); document.addEventListener('visibilitychange', visible); addEventListener('pointermove', pointer, { passive: true }); Object.assign(window, { __universe: running, __view: chooseView });
      cleanups.push(() => { removeEventListener('scroll', visible); document.removeEventListener('visibilitychange', visible); removeEventListener('pointermove', pointer); });
    }).catch(() => { if (!cancelled) setUniverse({ status: 'failed', flying: false }); });
    return () => { cancelled = true; unsubscribe(); cleanups.forEach(f => f()); running?.dispose(); engine.current = null; };
  }, [begun, off, attempt, destinations]);
  useEffect(() => { if (engine.current && choice !== 'auto' && choice !== 'off') engine.current.setTier(choice, false); }, [choice]);
  useEffect(() => { document.documentElement.dataset.universe = status; }, [status]);
  // The world hands over to the page as the visitor reads on.
  return <div ref={host} className="universe" data-status={status} aria-hidden="true">{!off && <canvas key={attempt} ref={canvas}/>}</div>;
}
