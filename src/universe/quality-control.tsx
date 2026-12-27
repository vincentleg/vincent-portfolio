'use client';
import { useEffect, useRef } from 'react';
import { chooseQuality } from './canvas';
import { chooseView, toggleSound, views } from './helm';
import { setUniverse, useUniverse, type QualityChoice } from './store';

const options: { value: QualityChoice; label: string; note: string }[] = [
  { value: 'auto', label: 'Automatic', note: 'Adapts to this device' }, { value: 'cinematic', label: 'Cinematic', note: 'Full light and detail' }, { value: 'balanced', label: 'Balanced', note: 'Lighter effects' }, { value: 'lite', label: 'Lite', note: 'Simplest 3D scene' }, { value: 'off', label: 'No 3D', note: 'Still images only' },
];
/** Rendering and motion settings, tucked in the header. */
export function QualityControl() {
  const choice = useUniverse(s => s.choice), tier = useUniverse(s => s.tier), still = useUniverse(s => s.still), status = useUniverse(s => s.status), view = useUniverse(s => s.view), sound = useUniverse(s => s.sound), box = useRef<HTMLDetailsElement>(null);
  useEffect(() => { const close = (e: Event) => { const el = box.current; if (!el?.open) return; if (e instanceof KeyboardEvent ? e.key === 'Escape' : !el.contains(e.target as Node)) { el.open = false; if (e instanceof KeyboardEvent) el.querySelector('summary')?.focus(); } }; document.addEventListener('pointerdown', close); document.addEventListener('keydown', close); return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); }; }, []);
  return <details className="quality" ref={box}><summary>View</summary><div className="quality-menu"><fieldset><legend>Rendering</legend>{options.map(o => <label key={o.value}><input type="radio" name="quality" checked={choice === o.value} onChange={() => chooseQuality(o.value)}/><span>{o.label}<small>{o.value === 'auto' && choice === 'auto' && status === 'ready' ? `Now ${tier}` : o.note}</small></span></label>)}</fieldset><fieldset className="quality-camera" disabled={choice === 'off'}><legend>Camera</legend>{views.map(v => <label key={v.value}><input type="radio" name="camera" checked={view === v.value} onChange={() => chooseView(v.value)}/><span>{v.label}</span></label>)}</fieldset><label className="quality-motion"><input type="checkbox" checked={sound} disabled={choice === 'off'} onChange={() => void toggleSound()}/><span>Sound and voice</span></label><label className="quality-motion"><input type="checkbox" checked={!still} disabled={choice === 'off'} onChange={e => setUniverse({ still: !e.target.checked, settled: false })}/><span>Motion</span></label></div></details>;
}
