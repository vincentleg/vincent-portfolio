import { unstable_cache } from 'next/cache';
import { articles, articleHref, notebookUrl } from './notebook';
export type Latest = { title: string; date: string; href: string; excerpt: string };
const known = new Map(articles.map(a => [a.slug, a]));
const decode = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&apos;/g, '’').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '').replace(/\s+/g, ' ').trim();
/** Reads a feed. Only titles, dates, links and a short extract are kept; author fields are never read. */
export function readFeed(xml: string, count: number): Latest[] {
  return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const field = (tag: string) => decode(item.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? ''), title = field('title'), href = field('link'), when = new Date(field('pubDate')), description = field('description');
    if (!title || Number.isNaN(+when) || !href.startsWith(`${notebookUrl}/`) || /lorem ipsum|placeholder/i.test(description)) return [];
    const slug = href.slice(notebookUrl.length + 1).split(/[/?#]/)[0], cut = description.length > 150 ? `${description.slice(0, 150).replace(/\s+\S*$/, '')}…` : description;
    return [{ title, href, date: when.toISOString().slice(0, 10), excerpt: known.get(slug)?.lede ?? cut }];
  }).sort((a, b) => b.date.localeCompare(a.date)).slice(0, count);
}
/** Only the parsed result is stored. The raw feed names its author by email address, so it is never kept. */
const refreshed = unstable_cache(async (count: number): Promise<Latest[]> => {
  for (const path of ['/feed/', '/rss.xml']) try { const answer = await fetch(notebookUrl + path, { cache: 'no-store', signal: AbortSignal.timeout(4000) }); if (!answer.ok) continue; const found = readFeed(await answer.text(), count); if (found.length === count) return found; } catch { /* The reviewed list is always available. */ }
  throw new Error('The publication cannot be reached.'); // Not stored, so the next visit tries again.
}, ['notebook-latest'], { revalidate: 86400 });
/** The most recent publications, refreshed once a day. If the publication cannot be reached, the reviewed list is used. */
export async function latestArticles(count = 3): Promise<Latest[]> {
  const reviewed = articles.slice(0, count).map(a => ({ title: a.title, date: a.date, href: articleHref(a), excerpt: a.lede }));
  return await refreshed(count).catch(() => reviewed);
}
