'use client';
import { useEffect, useRef, useState } from 'react';
import { announcement } from './comms';
import { flightControl, getUniverse, setUniverse, shipNames, useUniverse, type View } from './store';

const STORAGE = 'universe-view';
export const views: { value: View; label: string; note: string }[] = [
  { value: 'cinematic', label: 'Cinematic', note: 'The best angle at each moment' }, { value: 'bridge', label: 'Bridge', note: 'Behind the pilot' }, { value: 'deck', label: 'Observation deck', note: 'At the panoramic window' }, { value: 'chase', label: 'Chase', note: 'Following the ship' }, { value: 'exterior', label: 'Exterior', note: 'Around the hull' },
];
export function chooseView(view: View) { try { localStorage.setItem(STORAGE, view); } catch {} setUniverse({ view }); }
/** Sound starts from a click and never otherwise; the synthesiser is only downloaded then. */
export async function toggleSound() {
  const on = !getUniverse().sound; setUniverse({ sound: on }); const asked = getUniverse(); try { const audio = await import('./audio'); if (on) await audio.soundOn(shipNames, asked); else audio.soundOff(); } catch { setUniverse({ sound: false }); }
}
/** Restores the chosen camera, and silences a hidden tab. */
export function useHelm() {
  const sound = useUniverse(s => s.sound);
  useEffect(() => { try { const saved = localStorage.getItem(STORAGE); if (views.some(v => v.value === saved)) setUniverse({ view: saved as View }); } catch {} }, []);
  useEffect(() => { if (!sound) return; const change = () => { void import('./audio').then(a => a.soundPause(document.hidden)); }; document.addEventListener('visibilitychange', change); return () => document.removeEventListener('visibilitychange', change); }, [sound]);
}
/** Camera, sound and subtitles, within reach while travelling. */
export function Helm() {
  const flying = useUniverse(s => s.flying), view = useUniverse(s => s.view), sound = useUniverse(s => s.sound), phase = useUniverse(s => s.phase), bound = useUniverse(s => s.bound), box = useRef<HTMLDetailsElement>(null), [line, setLine] = useState<string | null>(null), before = useRef(phase);
  useEffect(() => { const from = before.current; before.current = phase; const text = bound && !(phase === 'arrived' && from !== 'approach' && !sound) ? announcement(phase, shipNames[bound] ?? bound) : null; if (phase === 'idle' || (phase === 'arrived' && !text)) { setLine(null); return; } if (!text) return; setLine(text); const timer = setTimeout(() => setLine(null), phase === 'arrived' ? 3000 : 2000); return () => clearTimeout(timer); }, [phase, bound]);
  useEffect(() => { const close = (e: Event) => { const el = box.current; if (el?.open && (e instanceof KeyboardEvent ? e.key === 'Escape' : !el.contains(e.target as Node))) { el.open = false; if (e instanceof KeyboardEvent) { e.stopPropagation(); el.querySelector('summary')?.focus(); } } }; document.addEventListener('pointerdown', close); document.addEventListener('keydown', close, true); return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close, true); }; }, []);
  return <>
    <div className="helm" onPointerDown={e => e.stopPropagation()}>
      <details className="helm-camera" ref={box}><summary><span className="sr-only">Camera: </span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 6.5h4l1.5-2h5l1.5 2h4v9.5H2z"/><circle cx="10" cy="11" r="3"/></svg><span className="helm-label">{views.find(v => v.value === view)!.label}</span></summary><div role="group" aria-label="Camera">{views.map(v => <button key={v.value} type="button" aria-pressed={view === v.value} onClick={() => { chooseView(v.value); if (box.current) { box.current.open = false; box.current.querySelector('summary')?.focus({ preventScroll: true }); } }}>{v.label}<small>{v.note}</small></button>)}</div></details>
      <button type="button" className="helm-sound" aria-pressed={sound} onClick={() => void toggleSound()}><i aria-hidden="true"><b/><b/><b/></i><span className="helm-label">Sound {sound ? 'on' : 'off'}</span></button>
    </div>
    {line && <p className="comms" data-phase={phase} key={line} aria-hidden="true">{line}</p>}
    {flying && <button type="button" className="skip-flight" onClick={() => flightControl.skip()}>Skip</button>}
  </>;
}
