import Link from 'next/link';
import { articleHref, formatDate, notebookUrl, selected, themeOf } from '@/lib/notebook';
import { Out } from './out';
/** A few articles chosen for what they say about the work, not for being the latest. See notebook-selection.json. */
export function SelectedWriting() {
  return <section className="writing band" aria-labelledby="writing-title"><div className="writing-head"><p className="lore">Field Notes</p><h2 id="writing-title" data-lines>Articles on the machines behind AI</h2><p data-rise>I write Notebook from the Valley, an independent publication. These articles are the closest to my work: computing, cooling, energy and the sites that hold them.</p><p className="writing-ways"><Out href={notebookUrl}>Visit the publication</Out><Link className="quiet-link" href="/work/notebook-from-the-valley">More articles, by theme</Link></p></div>
    <ol className="writing-list">{selected.map(a => <li key={a.slug} data-rise><a href={articleHref(a.slug)} target="_blank" rel="noopener noreferrer"><span className="writing-meta">{themeOf(a.slug)} · <time dateTime={a.date}>{formatDate(a.date)}</time></span><span className="writing-title">{a.title}</span><span className="writing-excerpt">{a.excerpt}</span><span className="sr-only"> (opens in a new tab)</span></a></li>)}</ol></section>;
}
