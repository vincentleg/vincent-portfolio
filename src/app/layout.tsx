import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './globals.css';
import './mission.css';
import { Header, Footer } from '@/components/chrome';
import { StarChart } from '@/components/star-chart';
import { ScrollMotion } from '@/components/motion';
import { projects, siteOrigin } from '@/lib/projects';
import { Signals } from '@/components/signals';
import { blueprintOf, courseOf } from '@/lib/blueprints';
import { UniverseCanvas } from '@/universe/canvas';
import { locateScript, missionScript } from '@/universe/locate';
import { stillOf } from '@/universe/stills';
const archivo = localFont({ src: '../fonts/archivo-latin-standard-normal.woff2', weight: '100 900', declarations: [{ prop: 'font-stretch', value: '62% 125%' }], variable: '--font-archivo', display: 'swap' });
export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin), title: { default: 'Vincent Leguide — AI Infrastructure, Business & Products', template: '%s — Vincent Leguide' },
  description: 'Official website of Vincent Leguide, French entrepreneur in AI infrastructure, sustainable computing and business development. Founder of CORE, CES judge.',
  icons: { icon: [{ url: '/favicon.ico', sizes: '16x16 32x32 48x48' }, { url: '/icon.svg', type: 'image/svg+xml', sizes: 'any' }, { url: '/icon-96.png', type: 'image/png', sizes: '96x96' }, { url: '/icon-192.png', type: 'image/png', sizes: '192x192' }], apple: { url: '/apple-touch-icon.png', sizes: '180x180' } }, openGraph: { type: 'website', locale: 'en_US', siteName: 'Vincent Leguide', title: 'Vincent Leguide — AI Infrastructure, Business & Products', description: 'From sustainable data centers to Silicon Valley, and now CORE. Explore the projects as worlds, or read the profile in two minutes.' }, twitter: { card: 'summary_large_image' }
};
export const viewport: Viewport = { themeColor: '#03050a', viewportFit: 'cover' };
const destinations = projects.map(({ slug, name, accent, category }) => ({ slug, name, accent, category }));
const chart = projects.map(p => ({ slug: p.slug, name: p.name, accent: p.accent, category: p.category, still: stillOf(p.slug), goal: blueprintOf(p.slug)?.goal ?? p.hook, status: p.status, year: p.date.slice(0, 4), stack: p.stack, course: courseOf(p) }));
const locate = locateScript(projects.map(p => p.slug));
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={archivo.variable} suppressHydrationWarning><body id="top"><script dangerouslySetInnerHTML={{ __html: locate + ';' + missionScript }}/><a className="skip-link" href="#main">Skip to content</a><UniverseCanvas destinations={destinations}/><Header/><main id="main">{children}</main><Footer/><StarChart entries={chart}/><ScrollMotion/>{process.env.NEXT_PUBLIC_SIGNALS_URL && <Signals/>}</body></html>;
}
