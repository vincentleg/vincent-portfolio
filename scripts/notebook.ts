// Refreshes the articles shown on the site, from the publication itself.
// 1. Edit src/lib/notebook-selection.json: "home" is shown on the home page, "themes" on the page of the Notebook. An article is named by the last part of its address.
// 2. Run: npm run notebook
// Titles, dates and descriptions are copied as published. An address that does not exist stops the script, and nothing is written.
import { readFileSync, writeFileSync } from 'node:fs';
import { notebookUrl, readFeed } from '../src/lib/feed';
async function main() {
  const { home, themes } = JSON.parse(readFileSync('src/lib/notebook-selection.json', 'utf8')) as { home: string[]; themes: Record<string, string[]> }, answer = await fetch(`${notebookUrl}/feed/`, { signal: AbortSignal.timeout(20000) });
  if (!answer.ok) throw new Error(`The publication answered ${answer.status}.`);
  const slugOf = (href: string) => href.slice(notebookUrl.length + 1).split(/[/?#]/)[0], published = new Map(readFeed(await answer.text(), Infinity, 400).map(a => [slugOf(a.href), a])), wanted = [...new Set([...home, ...Object.values(themes).flat()])];
  const missing = wanted.filter(slug => !published.has(slug)); if (missing.length) throw new Error(`Not in the publication: ${missing.join(', ')}`);
  writeFileSync('src/lib/notebook-articles.json', JSON.stringify({ checked: new Date().toISOString().slice(0, 10), articles: wanted.map(slug => { const { title, date, excerpt } = published.get(slug)!; return { slug, title, date, excerpt }; }) }, null, 1) + '\n'); console.log(`${wanted.length} articles, ${home.length} on the home page.`);
}
main().catch(error => { console.error(String(error.message ?? error)); process.exitCode = 1; });
