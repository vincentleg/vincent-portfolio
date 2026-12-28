'use client';
import { useEffect, useRef, useState } from 'react';
import { subtitle } from './comms';
import { flightControl, shipNames, useUniverse } from './store';

/** While travelling: a line of text at each movement of the voyage, and a way to skip it. */
export function Helm() {
  const flying = useUniverse(s => s.flying), phase = useUniverse(s => s.phase), bound = useUniverse(s => s.bound), [line, setLine] = useState<string | null>(null), before = useRef(phase);
  useEffect(() => { const from = before.current; before.current = phase; const text = bound && !(phase === 'arrived' && from !== 'approach') ? subtitle(phase, shipNames[bound] ?? bound) : null; if (phase === 'idle' || (phase === 'arrived' && !text)) { setLine(null); return; } if (!text) return; setLine(text); const timer = setTimeout(() => setLine(null), phase === 'arrived' ? 3000 : 2000); return () => clearTimeout(timer); }, [phase, bound]);
  return <>
    {line && <p className="comms" data-phase={phase} key={line} aria-hidden="true">{line}</p>}
    {flying && <button type="button" className="skip-flight" onClick={() => flightControl.skip()}>Skip</button>}
  </>;
}
