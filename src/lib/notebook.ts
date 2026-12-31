import published from './notebook-articles.json';
import selection from './notebook-selection.json';
import { notebookUrl } from './feed';
export { notebookUrl };
/** Articles chosen by hand in notebook-selection.json. Their titles, dates and descriptions are copied from the publication by `npm run notebook`. */
export type Article = { slug: string; title: string; date: string; excerpt: string };
export const checked = published.checked, articles: Article[] = published.articles;
const find = (slug: string) => { const found = articles.find(a => a.slug === slug); if (!found) throw new Error(`Run "npm run notebook": ${slug} has been selected but not fetched.`); return found; };
export const selected = selection.home.map(find);
export const themes = Object.entries(selection.themes).map(([title, slugs]) => ({ title, articles: slugs.map(find) }));
export const themeOf = (slug: string) => themes.find(t => t.articles.some(a => a.slug === slug))?.title ?? 'Essay';
export const articleHref = (slug: string) => `${notebookUrl}/${slug}/`;
export const formatDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
