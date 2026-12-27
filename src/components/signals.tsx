'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { getUniverse, subscribeUniverse } from '@/universe/store';
/** Audience measurement, prepared but switched off: nothing is sent unless NEXT_PUBLIC_SIGNALS_URL is set at build time.
 *  No cookie, identifier or address part after "?" is ever read, and visitors asking not to be tracked are left out. See docs/V14-MISSION-CONTROL.md. */
const url = process.env.NEXT_PUBLIC_SIGNALS_URL;
const send = (name: string, detail: Record<string, string | number> = {}) => { navigator.sendBeacon(url!, JSON.stringify({ name, page: location.pathname, width: Math.round(innerWidth / 100) * 100, ...detail })); };
export function Signals() {
  const pathname = usePathname(), allowed = () => !!url && navigator.doNotTrack !== '1' && !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl;
  useEffect(() => { if (allowed()) send('page'); }, [pathname]);
  useEffect(() => { if (!allowed()) return; let { phase, status, view, tier } = getUniverse(), departed = false;
    const stop = subscribeUniverse(() => { const now = getUniverse(), world = 'slug' in now.place ? now.place.slug : ''; if (now.status !== status) { status = now.status; if (status === 'ready' || status === 'failed') send('universe', { status, tier: now.tier ?? '', seconds: Math.round(performance.now() / 1000) }); } if (now.view !== view || now.tier !== tier) { view = now.view; tier = now.tier; send('view', { view, tier: tier ?? '' }); } if (now.phase !== phase) { if (now.phase === 'plot') { departed = true; send('voyage', { world }); } else if (now.phase === 'arrived' && departed) { send(phase === 'approach' ? 'arrival' : 'skip', { world }); departed = false; } phase = now.phase; } });
    const out = (e: MouseEvent) => { const a = (e.target as Element).closest?.('a[target=_blank]') as HTMLAnchorElement | null; if (a) send('outbound', { host: a.host }); }; addEventListener('click', out); return () => { stop(); removeEventListener('click', out); }; }, []);
  return null;
}
