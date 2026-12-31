export const notebookUrl = 'https://notebookfromthevalley.com';
export type Published = { title: string; date: string; href: string; excerpt: string };
const decode = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&apos;/g, '’').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '').replace(/\s+/g, ' ').trim();
/** Reads the publication's feed. Only titles, dates, links and a short extract are kept; author fields are never read. */
export function readFeed(xml: string, count = Infinity, length = 150): Published[] {
  return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const field = (tag: string) => decode(item.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? ''), title = field('title'), href = field('link'), when = new Date(field('pubDate')), description = field('description');
    if (!title || Number.isNaN(+when) || !href.startsWith(`${notebookUrl}/`) || /lorem ipsum|placeholder/i.test(description)) return [];
    return [{ title, href, date: when.toISOString().slice(0, 10), excerpt: description.length > length ? `${description.slice(0, length).replace(/\s+\S*$/, '')}…` : description }];
  }).sort((a, b) => b.date.localeCompare(a.date)).slice(0, count);
}
