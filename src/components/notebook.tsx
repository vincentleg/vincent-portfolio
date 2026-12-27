import { Out } from './out';
import Link from 'next/link';
import { articles, articleHref, featured, formatDate, notebookUrl } from '@/lib/notebook';

const first = articles[articles.length - 1].date, last = articles[0].date;
const monthYear = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }).toUpperCase();

export function NotebookSection({ caseStudy = false }: { caseStudy?: boolean }) {
  const cards = caseStudy ? featured : featured.slice(0, 4);
  return <section id="notebook" className={`notebook band ${caseStudy ? '' : 'notebook-compact'}`} aria-labelledby="notebook-title">
    <div className="notebook-nameplate" aria-hidden="true">
      <span>NO. {String(articles.length).padStart(2, '0')} ESSAYS</span><span>{monthYear(first)} — {monthYear(last)}</span><span>SILICON VALLEY, CALIFORNIA</span>
    </div>
    <div className="notebook-masthead" aria-hidden="true"><span>Notebook</span> <em>from the Valley</em></div>
    <div className="notebook-layout">
      <div className="notebook-copy" data-reveal>
        
        <h2 id="notebook-title">Notes from inside<br/><em>the ecosystem.</em></h2>
        <p>An independent technology publication documenting Silicon Valley from the ground: the companies, people, conferences and infrastructure shaping artificial intelligence, written first-hand.</p>
        <blockquote>“Some of the most interesting insights rarely come from keynote slides. They come from conversations after a panel.”<cite>— These are my notes from the Valley</cite></blockquote>
        <div className="notebook-actions">{!caseStudy && <Link className="quiet-link" href="/work/notebook-from-the-valley">Read the case study</Link>}<Out href={notebookUrl}>Visit the publication</Out></div>
      </div>
      <div className="notebook-stage">
        <ol className="notebook-plane" aria-label="Selected articles from Notebook from the Valley">
          {cards.map((a, i) => <li className="note-slot" key={a.slug} data-depth={[1.2, .5, .9, .3, 1, .6][i]}>
            <a className={`note-card ${i === 0 ? 'note-lead' : ''}`} href={articleHref(a)} target="_blank" rel="noopener noreferrer" style={{ animationDelay: `${i * -1.3}s` }}>
              <span className="note-meta"><time dateTime={a.date}>{formatDate(a.date)}</time><span>{a.topic}</span></span>
              <span className="note-title">{a.title}</span>
              <span className="note-lede">{a.lede}</span>
              <span className="note-read">READ ON THE NOTEBOOK <i aria-hidden="true">↗</i></span><span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>)}
        </ol>
      </div>
    </div>
    <div className="notebook-ticker" aria-hidden="true"><div>{[0, 1].map(k => <span key={k}>{articles.map(a => <span key={a.slug}>{a.title}<i>◆</i></span>)}</span>)}</div></div>
  </section>;
}

export function Archive() {
  return <section id="archive" className="notebook-archive band" aria-labelledby="archive-title">
    <div className="band-head"><h2 id="archive-title">{articles.length} essays</h2><p>Titles and dates as published on<br/>notebookfromthevalley.com.<br/>Retrieved October 8, 2026.</p></div>
    <ol className="archive-list">{articles.map(a => <li key={a.slug}><a href={articleHref(a)} target="_blank" rel="noopener noreferrer"><time dateTime={a.date}>{formatDate(a.date)}</time><span className="archive-topic">{a.topic}</span><span className="archive-title">{a.title}<span className="sr-only"> (opens in a new tab)</span></span><i aria-hidden="true">↗</i></a></li>)}</ol>
  </section>;
}
