import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './globals.css';
import { Header, Footer } from '@/components/chrome';
import { StarChart } from '@/components/star-chart';
import { ScrollMotion } from '@/components/motion';
import { projects, siteOrigin } from '@/lib/projects';
import { UniverseCanvas } from '@/universe/canvas';
import { stillOf } from '@/universe/stills';
const archivo = localFont({ src: '../fonts/archivo-latin-standard-normal.woff2', weight: '100 900', declarations: [{ prop: 'font-stretch', value: '62% 125%' }], variable: '--font-archivo', display: 'swap' });
export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin), title: { default: 'Vincent Leguide — The Builder’s Universe', template: '%s — Vincent Leguide' },
  description: 'From sustainable AI infrastructure to autonomous agents. Explore the projects and perspective of Vincent Leguide, a builder in the San Francisco Bay Area.',
  icons: { icon: '/icon.svg' }, openGraph: { type: 'website', locale: 'en_US', siteName: 'Vincent Leguide', title: 'Building what comes next.', description: 'The Builder’s Universe — AI infrastructure, agents, and technology products by Vincent Leguide.', images: ['/opengraph-image'] }, twitter: { card: 'summary_large_image', images: ['/opengraph-image'] }
};
export const viewport: Viewport = { themeColor: '#03050a', viewportFit: 'cover' };
const destinations = projects.map(({ slug, accent, category }) => ({ slug, accent, category }));
const chart = projects.map(({ slug, name, accent, category }) => ({ slug, name, accent, category, still: stillOf(slug) }));
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={archivo.variable}><body id="top"><a className="skip-link" href="#main">Skip to content</a><UniverseCanvas destinations={destinations}/><Header/><main id="main">{children}</main><Footer/><StarChart entries={chart}/><ScrollMotion/></body></html>;
}
