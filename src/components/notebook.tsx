import { articleHref, articles, checked, formatDate, notebookUrl, selected, themeOf, themes } from '@/lib/notebook';
import { Out } from './out';
const dates = articles.map(a => a.date).sort(), monthYear = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }).toUpperCase();
export function NotebookSection() {
  return <section id="notebook" className="notebook band" aria-labelledby="notebook-title">
    <div className="notebook-nameplate" aria-hidden="true"><span>ESSAYS &amp; FIELD NOTES</span><span>{monthYear(dates[0])} — {monthYear(dates[dates.length - 1])}</span><span>ON SILICON VALLEY</span></div>
    <div className="notebook-masthead" aria-hidden="true"><span>Notebook</span> <em>from the Valley</em></div>
    <div className="notebook-layout">
      <div className="notebook-copy"><h2 id="notebook-title">Notes from inside<br/><em>the ecosystem.</em></h2>
        <p>An independent technology publication documenting Silicon Valley from the ground: the companies, people, conferences and infrastructure shaping artificial intelligence, written first-hand.</p>
        <blockquote>“The articles were about products and valuations. The conversations were about why something did not work yet.”<cite>— These are my notes from the Valley</cite></blockquote>
        <div className="notebook-actions"><Out href={notebookUrl}>Visit the publication</Out></div>
      </div>
      <div className="notebook-stage"><ol className="notebook-plane" aria-label="Selected articles from Notebook from the Valley">
        {selected.map((a, i) => <li className="note-slot" key={a.slug}><a className={`note-card ${i === 0 ? 'note-lead' : ''}`} href={articleHref(a.slug)} target="_blank" rel="noopener noreferrer" style={{ animationDelay: `${i * -1.3}s` }}>
          <span className="note-meta"><time dateTime={a.date}>{formatDate(a.date)}</time><span>{themeOf(a.slug)}</span></span><span className="note-title">{a.title}</span><span className="note-lede">{a.excerpt}</span><span className="note-read">READ ON THE NOTEBOOK <i aria-hidden="true">↗</i></span><span className="sr-only"> (opens in a new tab)</span></a></li>)}
      </ol></div>
    </div>
  </section>;
}
/** The selection by theme. Each article appears once, under its first theme. */
export function Archive() {
  return <section id="archive" className="notebook-archive band" aria-labelledby="archive-title">
    <div className="band-head"><h2 id="archive-title">Selected articles, by theme</h2><p>A choice of the articles closest to my work. Titles and dates are those published on notebookfromthevalley.com, checked on {new Date(`${checked}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}.</p></div>
    <ol className="archive-list">{themes.flatMap(t => t.articles.filter(a => themeOf(a.slug) === t.title).map(a => <li key={a.slug}><a href={articleHref(a.slug)} target="_blank" rel="noopener noreferrer"><time dateTime={a.date}>{formatDate(a.date)}</time><span className="archive-topic">{t.title}</span><span className="archive-title">{a.title}<span className="sr-only"> (opens in a new tab)</span></span><i aria-hidden="true">↗</i></a></li>))}</ol>
  </section>;
}
